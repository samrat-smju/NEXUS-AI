@echo off
setlocal
where node >nul 2>nul || (echo Node.js 22.13+ is required. Install from https://nodejs.org/ & pause & exit /b 1)
node -e "const [major,minor]=process.versions.node.split('.').map(Number);if(major<22||(major===22&&minor<13)){console.error('Node.js 22.13 or later is required.');process.exit(1)}"
if errorlevel 1 goto failed
echo Installing NEXUS AI dependencies...
call npm install
if errorlevel 1 goto failed
echo Setup complete. Run start-windows.bat to launch NEXUS AI.
pause
exit /b 0
:failed
echo Setup failed. Check the error above.
pause
exit /b 1
