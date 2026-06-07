#!/bin/bash
echo ""
echo " ========================================"
echo "  CodeMentor AI Backend — Starting..."
echo " ========================================"
echo ""

if [ ! -f .env ]; then
  echo " [ERROR] .env not found!"
  echo " Run: cp .env.example .env"
  echo " Then add your ANTHROPIC_API_KEY"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo " [INFO] Installing dependencies..."
  npm install
fi

echo " Server starting at http://localhost:3000"
echo " Press Ctrl+C to stop."
echo ""
node server.js
