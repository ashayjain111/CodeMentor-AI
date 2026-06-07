@echo off
title CodeMentor AI Backend
echo.
echo  ==========================================
echo   CodeMentor AI Backend - Starting...
echo  ==========================================
echo.

REM Check if .env exists
if not exist .env (
  echo  [ERROR] .env file not found!
  echo  Please copy .env.example to .env and add your ANTHROPIC_API_KEY
  echo.
  pause
  exit /b 1
)

REM Check if node_modules exists
if not exist node_modules (
  echo  [INFO] Installing dependencies...
  npm install
  echo.
)

echo  Starting server on http://localhost:3000
echo  Press Ctrl+C to stop.
echo.
node server.js
pause
