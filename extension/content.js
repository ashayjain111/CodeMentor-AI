// CodeMentor AI v2 — Content Script
// Extracts LeetCode problem data with multiple fallback selectors

(function () {
  function extractProblemData() {
    // ── Title ──────────────────────────────────────────────
    const titleSelectors = [
      '[data-cy="question-title"]',
      'a[href*="/problems/"] .text-title-large',
      '.text-title-large',
      'h4.mr-2',
      '.question-title h3',
      '.question-title',
    ];
    let title = "";
    for (const sel of titleSelectors) {
      const el = document.querySelector(sel);
      if (el?.innerText?.trim()) { title = el.innerText.trim(); break; }
    }
    // Fallback: parse page <title>
    if (!title) {
      const m = document.title.match(/^\d+\.\s*(.+?)\s*-\s*LeetCode/);
      title = m ? m[1].trim() : document.title.replace(" - LeetCode","").trim();
    }

    // ── Description ───────────────────────────────────────
    const descSelectors = [
      '[data-track-load="description_content"]',
      '.question-content__JfgR',
      '.content__u3I1',
      '[class*="question-content"]',
      '#question-detail-main-tabs ~ div [class*="content"]',
    ];
    let description = "";
    for (const sel of descSelectors) {
      const el = document.querySelector(sel);
      if (el?.innerText?.trim()) {
        description = el.innerText.trim().slice(0, 3500);
        break;
      }
    }

    // ── Difficulty ─────────────────────────────────────────
    const difficultySelectors = [
      '[diff]',
      '.difficulty-label',
      '[class*="t-easy"]',
      '[class*="t-medium"]',
      '[class*="t-hard"]',
      '[class*="difficulty"]',
    ];
    let difficulty = "Unknown";
    for (const sel of difficultySelectors) {
      const el = document.querySelector(sel);
      if (el?.innerText?.trim()) { difficulty = el.innerText.trim(); break; }
    }
    // Try to infer from class names
    if (difficulty === "Unknown") {
      const allEls = document.querySelectorAll("*");
      for (const el of allEls) {
        const cls = el.className || "";
        if (typeof cls === "string") {
          if (cls.includes("easy")) { difficulty = "Easy"; break; }
          if (cls.includes("medium")) { difficulty = "Medium"; break; }
          if (cls.includes("hard")) { difficulty = "Hard"; break; }
        }
      }
    }

    return { title, description, difficulty, url: window.location.href };
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "extractProblem") {
      try {
        const data = extractProblemData();
        sendResponse({ success: true, data });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    }
    if (request.action === "ping") {
      sendResponse({ success: true, onLeetCode: true });
    }
    return true;
  });
})();
