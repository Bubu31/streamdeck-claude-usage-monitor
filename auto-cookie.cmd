@echo off
echo.
echo IMPORTANT: Close Chrome completely before running this!
echo.
pause
cd /d "%~dp0"
node scripts/auto-cookie.mjs
pause
