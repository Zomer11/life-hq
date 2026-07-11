@echo off
title Money Tracker — http://localhost:5174
cd /d "%~dp0"
echo.
echo   Money Tracker — http://localhost:5174
echo   Keep this window open while you use the app. Close it to stop the server.
echo.
npm run dev
pause
