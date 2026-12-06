@echo off
setlocal
cd /d "%~dp0"
echo ============================================================
echo       LATTICE AI - ONE TIME SETUP
echo ============================================================
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup.ps1"
if errorlevel 1 (
  echo.
  echo SETUP DID NOT COMPLETE. Read the error above.
  pause
  exit /b 1
)
echo.
echo Setup completed. Double-click START.bat whenever you want to run Lattice AI.
pause
