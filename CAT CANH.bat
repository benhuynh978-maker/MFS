@echo off
chcp 65001 >nul
title CAT CANH
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Can cai Node.js ban 20 tro len: https://nodejs.org
  pause
  exit /b 1
)
node server.mjs --open
if errorlevel 1 pause
