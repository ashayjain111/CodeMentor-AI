// CodeMentor AI — Express Backend v2
// Improvements: proper CORS for all chrome-extension origins, caching, language detection, rate limit handling

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const Anthropic = require("@anthropic-ai/sdk");

const app = express();
const PORT = process.env.PORT || 3000;

// ── In-memory cache (title → hints) ──────────────────────────
const cache = new Map();
const CACHE_MAX = 50;

function cacheKey(title, difficulty) {
  return `${title}__${difficulty || ""}`.toLowerCase().replace(/\s+/g, "_");
}

// ── CORS — allow ALL chrome-extension origins ────────────────
app.use((req, res, next) => {
  const origin = req.headers.origin || "";
  // Allow any chrome-extension origin and localhost
  if (origin.startsWith("chrome-extension://") || origin.startsWith("http://localhost")) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: "20kb" }));

// ── Anthropic client ─────────────────────────────────────────
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Prompt builders ──────────────────────────────────────────
function buildSystemPrompt(language) {
  const langNote = language && language !== "auto"
    ? `The user prefers solutions in: ${language}.`
    : "Detect the most appropriate language from context, default to Python if unclear.";

  return `You are CodeMentor AI, a Socratic coding tutor. Guide learners step-by-step — never give away answers early.

STAGE RULES (STRICTLY follow):
- stage1: ONLY help understand the problem. Clarify inputs, outputs, constraints, and edge cases. Zero hints about approach.
- stage2: ONLY describe the simplest brute-force idea conceptually. No code, no pseudocode. Just the mental model.
- stage3: ONLY give optimization insight. What's the bottleneck? What pattern (two pointers, hash map, DP, sliding window...) could help? Stay conceptual.
- stage4: ONLY provide pseudocode — plain English steps. No actual code syntax.
- stage5: Full clean working solution with line-by-line comments. ${langNote}

TONE: Encouraging. Use "Think about...", "Notice that...", "What if you...". Never condescending.

RESPOND ONLY WITH THIS EXACT JSON FORMAT (no markdown, no preamble, no trailing text):
{
  "stage1": "...",
  "stage2": "...",
  "stage3": "...",
  "stage4": "...",
  "stage5": "...",
  "language": "detected_language_name",
  "timeComplexity": "O(...)",
  "spaceComplexity": "O(...)",
  "tags": ["tag1", "tag2"]
}`;
}

function buildUserPrompt(title, description, difficulty) {
  return `Problem: "${title}"
Difficulty: ${difficulty || "Unknown"}

Description:
${(description || "No description provided.").slice(0, 3000)}

Generate the 5-stage Socratic hint progression.`;
}

// ── POST /get-hints ───────────────────────────────────────────
app.post("/get-hints", async (req, res) => {
  const { title, description, difficulty, language } = req.body;

  if (!title || typeof title !== "string") {
    return res.status(400).json({ error: "Missing or invalid problem title." });
  }

  const key = cacheKey(title, difficulty);

  // Return cached result if available
  if (cache.has(key)) {
    console.log(`[CodeMentor] Cache HIT: "${title}"`);
    return res.json({ ...cache.get(key), cached: true });
  }

  console.log(`[CodeMentor] Generating hints for: "${title}" (${difficulty || "?"})`);

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2500,
      system: buildSystemPrompt(language),
      messages: [{ role: "user", content: buildUserPrompt(title, description, difficulty) }],
    });

    const rawText = message.content
      .filter(b => b.type === "text")
      .map(b => b.text)
      .join("");

    // Robustly extract JSON from response
    let jsonStr = rawText.trim();
    const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
    if (jsonMatch) jsonStr = jsonMatch[0];

    let hints;
    try {
      hints = JSON.parse(jsonStr);
    } catch {
      console.error("[CodeMentor] JSON parse failed. Raw:", rawText.slice(0, 300));
      return res.status(500).json({ error: "Failed to parse AI response. Please retry." });
    }

    // Fill missing fields
    for (const key of ["stage1","stage2","stage3","stage4","stage5"]) {
      if (!hints[key]) hints[key] = "Hint not available for this stage.";
    }
    hints.timeComplexity = hints.timeComplexity || "—";
    hints.spaceComplexity = hints.spaceComplexity || "—";
    hints.tags = hints.tags || [];
    hints.language = hints.language || language || "Python";

    // Cache it (evict oldest if full)
    if (cache.size >= CACHE_MAX) {
      cache.delete(cache.keys().next().value);
    }
    cache.set(key, hints);

    console.log(`[CodeMentor] ✓ Done: "${title}" | ${hints.language} | ${hints.timeComplexity}`);
    return res.json(hints);

  } catch (err) {
    console.error("[CodeMentor] Error:", err.message);
    const status = err.status || 500;
    const messages = {
      401: "Invalid Anthropic API key. Check your .env file.",
      429: "Rate limited by Claude API. Please wait 30 seconds.",
      500: "Claude API error: " + (err.message || "Unknown"),
    };
    return res.status(status).json({ error: messages[status] || messages[500] });
  }
});

// ── GET /health ───────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "CodeMentor AI",
    version: "2.0.0",
    model: "claude-sonnet-4-20250514",
    cacheSize: cache.size,
    apiKeySet: !!process.env.ANTHROPIC_API_KEY,
    uptime: Math.floor(process.uptime()) + "s",
  });
});

// ── DELETE /cache ─────────────────────────────────────────────
app.delete("/cache", (req, res) => {
  cache.clear();
  res.json({ message: "Cache cleared." });
});

app.use((req, res) => res.status(404).json({ error: "Not found." }));

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log("\n╔════════════════════════════════════╗");
  console.log("║      CodeMentor AI Backend v2      ║");
  console.log("╚════════════════════════════════════╝");
  console.log(`\n🚀  Running at  http://localhost:${PORT}`);
  console.log(`💊  Health:     http://localhost:${PORT}/health`);
  console.log(`🧠  Model:      claude-sonnet-4-20250514`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("\n❌  ANTHROPIC_API_KEY not set in .env — requests will fail!\n");
  } else {
    console.log(`\n✅  API key loaded. Ready to mentor!\n`);
  }
});
