@echo off
setlocal
where node >nul 2>nul || (echo Node.js 20+ is required. Install from https://nodejs.org/ & pause & exit /b 1)
echo Installing NEXUS AI dependencies...
call npm install
if errorlevel 1 goto failed
echo Setup complete. Run start-windows.bat to launch NEXUS AI.
pause
exit /b 0
:failed
echo Installation failed. Check the error above.
pause
exit /b 1
