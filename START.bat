@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or newer is required. Install the LTS version from https://nodejs.org/ and reopen this file.
  pause
  exit /b 1
)
where claude >nul 2>nul
if errorlevel 1 (
  echo Claude Code was not found on PATH. Open a new PowerShell window and confirm claude --version works.
  pause
  exit /b 1
)
node server.js
echo.
echo Local Agent Desk has stopped.
pause
