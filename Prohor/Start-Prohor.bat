@echo off
title Prohor News & Markets Portal
where node >nul 2>nul
if %errorlevel%==0 (
  echo Starting Prohor with Node.js backend on http://localhost:8090 ...
  start "" http://localhost:8090
  node "%~dp0server.js"
) else (
  echo Node.js not found in PATH, starting with PowerShell backend on http://localhost:8090 ...
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-prohor.ps1"
)
pause
