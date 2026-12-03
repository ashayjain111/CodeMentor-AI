// CodeMentor AI v2 — Popup Script
// Features: language select, complexity display, tags, copy button, progress bar, caching indicator

const extensionMode = Boolean(globalThis.chrome?.tabs?.query);
const BACKEND_URL = "http://localhost:3000";

const STAGE_META = {
  stage1: { name: "Stage 1", label: "Understand",    cls: "stage-1" },
  stage2: { name: "Stage 2", label: "Brute Force",   cls: "stage-2" },
  stage3: { name: "Stage 3", label: "Optimize",      cls: "stage-3" },
  stage4: { name: "Stage 4", label: "Pseudocode",    cls: "stage-4" },
  stage5: { name: "Stage 5", label: "Full Solution", cls: "stage-5" },
};
const STAGE_KEYS = ["stage1","stage2","stage3","stage4","stage5"];

let state = {
  problemData: null,
  hints: null,
  currentStage: 0,
};

const $ = id => document.getElementById(id);

// ── UI helpers ───────────────────────────────────────────────
const PANELS = ["notLeetCode","loadingState","mainControls","hintsSection","errorState"];

function showOnly(...ids) {
  PANELS.forEach(id => $(id).classList.add("hidden"));
  ids.forEach(id => $(id).classList.remove("hidden"));
}

function setStatus(text, cls) {
  const b = $("statusBadge");
  b.textContent = text;
  b.className = "status-badge " + cls;
}

function showProblemCard(data) {
  $("problemCard").classList.remove("hidden");
  $("problemTitle").textContent = data.title || "Unknown Problem";
  const d = (data.difficulty || "").toLowerCase();
  const diffEl = $("problemDifficulty");
  diffEl.textContent = data.difficulty || "?";
  diffEl.className = "difficulty-tag difficulty-" +
    (d.includes("easy") ? "easy" : d.includes("medium") ? "medium" : d.includes("hard") ? "hard" : "unknown");
}

function showMeta(hints) {
  const row = $("complexityRow");
  $("timePill").textContent  = "Time: " + (hints.timeComplexity || "—");
  $("spacePill").textContent = "Space: " + (hints.spaceComplexity || "—");
  $("langPill").textContent  = hints.language || "—";
  row.classList.remove("hidden");

  const tagsRow = $("tagsRow");
  tagsRow.innerHTML = "";
  if (hints.tags && hints.tags.length) {
    hints.tags.forEach(tag => {
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      chip.textContent = tag;
      tagsRow.appendChild(chip);
    });
    tagsRow.classList.remove("hidden");
  }

  if (hints.cached) {
    $("cachedBadge").classList.remove("hidden");
  }
}

function updateProgress() {
  const pct = (state.currentStage / 5) * 100;
  $("progressFill").style.width = pct + "%";
  $("stageCounter").textContent = `${state.currentStage} / 5`;
}

// ── Copy to clipboard ────────────────────────────────────────
function copyText(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = "✓ copied";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = "copy";
      btn.classList.remove("copied");
    }, 1500);
  });
}

// ── Render one hint card ─────────────────────────────────────
function renderHint(stageKey, text) {
  const meta = STAGE_META[stageKey];
  const isLast = stageKey === "stage5";

  const card = document.createElement("div");
  card.className = "hint-card" + (isLast ? " stage-5-card" : "");

  const header = document.createElement("div");
  header.className = "hint-card-header";

  const left = document.createElement("div");
  left.className = "hint-card-left";
  left.innerHTML = `<span class="hint-stage-badge ${meta.cls}">${meta.name}</span><span class="hint-label">${meta.label}</span>`;

  const copyBtn = document.createElement("button");
  copyBtn.className = "copy-btn";
  copyBtn.textContent = "copy";
  copyBtn.addEventListener("click", () => copyText(text, copyBtn));

  header.appendChild(left);
  header.appendChild(copyBtn);

  const content = document.createElement("div");
  content.className = "hint-content";
  content.textContent = text; // safe text assignment

  card.appendChild(header);
  card.appendChild(content);
  $("hintsList").appendChild(card);

  // Smooth scroll to new card
  setTimeout(() => card.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "nearest" }), 50);
}

// ── Show next hint ───────────────────────────────────────────
function showNextHint() {
  if (!state.hints || state.currentStage >= 5) return;
  state.currentStage++;
  renderHint(STAGE_KEYS[state.currentStage - 1], state.hints[STAGE_KEYS[state.currentStage - 1]] || "Hint unavailable.");
  updateProgress();

  if (state.currentStage >= 5) {
    $("nextHintBtn").disabled = true;
    $("completedMsg").classList.remove("hidden");
    setStatus("● Done", "status-done");
  }
}

// ── Reset ────────────────────────────────────────────────────
function resetHints() {
  state = { problemData: null, hints: null, currentStage: 0 };
  $("hintsList").innerHTML = "";
  $("completedMsg").classList.add("hidden");
  $("nextHintBtn").disabled = false;
  $("problemCard").classList.add("hidden");
  $("complexityRow").classList.add("hidden");
  $("tagsRow").classList.add("hidden");
  $("cachedBadge").classList.add("hidden");
  updateProgress();
  setStatus("● Idle", "status-idle");
  checkLeetCode();
}

// ── Fetch hints from backend ─────────────────────────────────
async function fetchHints() {
  if (!state.problemData) return;

  const language = $("langSelect").value;
  setStatus("● Loading", "status-loading");
  showOnly("loadingState");

  // Animated loading messages
  const msgs = [
    "Claude is reading the problem...",
    "Crafting your learning path...",
    "Building hint progression...",
    "Almost ready..."
  ];
  let mi = 0;
  const msgInterval = setInterval(() => {
    $("loadingStage").textContent = msgs[Math.min(mi++, msgs.length - 1)];
  }, 1800);

  try {
    const res = await fetch(`${BACKEND_URL}/get-hints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...state.problemData, language }),
    });

    clearInterval(msgInterval);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }

    const data = await res.json();
    if (!data.stage1) throw new Error("Invalid response from backend.");

    startHints(data);

  } catch (err) {
    clearInterval(msgInterval);
    console.error("CodeMentor fetch error:", err);

    let detail = "Make sure your backend server is running on port 3000.";
    if (err.message.includes("fetch") || err.message.includes("Failed")) {
      detail = "Cannot reach localhost:3000. Start the backend server first.";
    } else if (err.message.includes("API key")) {
      detail = "Check your ANTHROPIC_API_KEY in the backend .env file.";
    } else if (err.message.includes("Rate")) {
      detail = "Rate limited. Please wait 30 seconds and retry.";
    }

    $("errorText").textContent = err.message || "Failed to get hints.";
    $("errorDetail").textContent = detail;
    setStatus("● Error", "status-error");
    showOnly("errorState");
  }
}

// ── Detect LeetCode problem ──────────────────────────────────
async function checkLeetCode() {
  if (!extensionMode) {
    showOnly("notLeetCode");
    return;
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url?.includes("leetcode.com/problems/")) {
      setStatus("● Idle", "status-idle");
      showOnly("notLeetCode");
      return;
    }

    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, { action: "extractProblem" });
    } catch {
      // content script not yet injected — inject it
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
      await new Promise(r => setTimeout(r, 300));
      response = await chrome.tabs.sendMessage(tab.id, { action: "extractProblem" });
    }

    if (response?.success && response.data?.title) {
      state.problemData = response.data;
      showProblemCard(response.data);
      setStatus("● Detected", "status-ready");
      showOnly("mainControls");
    } else {
      showOnly("notLeetCode");
    }
  } catch (err) {
    console.error("checkLeetCode:", err);
    showOnly("notLeetCode");
    setStatus("● Idle", "status-idle");
  }
}

// ── Event listeners ──────────────────────────────────────────
$("fetchBtn").addEventListener("click", fetchHints);
$("nextHintBtn").addEventListener("click", showNextHint);
$("resetBtn").addEventListener("click", resetHints);
$("retryBtn").addEventListener("click", fetchHints);
$("openHealthBtn").addEventListener("click", () => {
  chrome.tabs.create({ url: "http://localhost:3000/health" });
});
$("healthLink").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: "http://localhost:3000/health" });
});

function startHints(data) {
  state.hints = data;
  state.currentStage = 0;
  $("hintsList").replaceChildren();
  $("completedMsg").classList.add("hidden");
  $("nextHintBtn").disabled = false;
  updateProgress();
  showMeta(data);
  setStatus("● Ready", "status-ready");
  showOnly("hintsSection");
  showNextHint();
}

$("demoBtn").addEventListener("click", () => {
  showProblemCard({ title: "Two Sum · Offline practice", difficulty: "Easy" });
  startHints({
    language: "Pseudocode",
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    tags: ["Arrays", "Hash map"],
    stage1: "Given an array and a target, return the indices of two distinct entries that add up to the target. Try [2, 7, 11, 15] with target 9.",
    stage2: "Try each pair once. How often do you scan the same values?",
    stage3: "For a value x, the partner must be target - x. Use a map to answer whether that partner appeared earlier.",
    stage4: "Scan from left to right. Check the map for the partner, then record the current number and index.",
    stage5: "Initialize an empty map. For each index i, compute target - nums[i]. If that key exists, return [map[key], i]. Otherwise store nums[i] → i and continue.",
  });
});

if (!extensionMode) {
  document.body.classList.add("web-demo");
  $("langSelect").hidden = true;
  $("welcomeTitle").textContent = "Practice with progressive hints";
  $("welcomeDescription").textContent = "Try a sample problem, reveal one hint at a time, and compare your approach.";
  const footer = document.querySelector(".footer");
  const source = document.createElement("a");
  source.href = "https://github.com/ashayjain111/CodeMentor-AI";
  source.className = "footer-link";
  source.textContent = "Chrome extension and server setup";
  footer.replaceChildren(source);
}

// ── Init ─────────────────────────────────────────────────────
checkLeetCode();
