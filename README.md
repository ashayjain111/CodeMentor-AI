# CodeMentor AI 🧠

A Chrome extension for learning algorithm problems through progressively revealed hints.

**[Open the Vercel site](https://codementor-ai-ashy.vercel.app)**

## Deployment and demo

The hosted walkthrough covers all five Two Sum hint stages without an API key. Live LeetCode hints require the Chrome extension, its Node backend, and an Anthropic key.

A Chrome extension that helps you **learn** to solve LeetCode problems — not just get the answer. It uses AI to deliver progressive, Socratic hints that guide your thinking step by step.

## Features

- 💡 **Progressive Hints** — multi-stage hints that nudge you without spoiling the solution
- 🧩 **Socratic Guidance** — AI asks the right questions to help you think
- 🌐 **Language Preferences** — tailored hints for your preferred coding language
- ⚡ **Complexity Display** — time & space complexity shown alongside hints
- 🗃️ **Caching** — avoids redundant API calls for repeated problems
- 🛡️ **Error Handling** — graceful fallbacks and clear error messages

## Tech Stack

- **Frontend:** Chrome Extension (Manifest V3), HTML/CSS/JS
- **Backend:** Node.js + Express
- **AI:** Claude API (Anthropic)

## Project Structure

```
codementor-ai/
├── extension/          # Chrome Extension (MV3)
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   ├── popup.css
│   ├── content.js
│   └── icons/
└── backend/            # Node.js/Express server
    ├── server.js
    ├── package.json
    ├── start.sh
    └── start.bat
```

## Setup

### Backend

```bash
cd backend
npm install
```

Create a `.env` file:
```
ANTHROPIC_API_KEY=your_api_key_here
```

Start the server:
```bash
# Linux/Mac
./start.sh

# Windows
start.bat
```

### Chrome Extension

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer Mode** (top right)
3. Click **Load unpacked**
4. Select the `extension/` folder

## Usage

1. Navigate to any LeetCode problem (e.g. `leetcode.com/problems/two-sum`)
2. Click the **CodeMentor AI** extension icon
3. Request hints progressively — from subtle nudges to deeper guidance
4. Never get the full solution handed to you!

## License

MIT
