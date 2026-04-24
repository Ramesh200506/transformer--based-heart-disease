@echo off
title Heart Disease Predictor - Master Launcher
echo ===================================================
echo   Heart Disease Predictor - Full Stack Launcher
echo ===================================================
echo.

echo [1/2] Starting Backend in a new window...
start "Heart Predictor - Backend" cmd /c "start_backend.bat"

echo [2/2] Starting Frontend in a new window...
cd frontend
start "Heart Predictor - Frontend" cmd /c "npm run dev"

echo.
echo ===================================================
echo   SUCCESS: Both servers are starting!
echo.
echo   Frontend: http://localhost:5173
echo   Backend API: http://localhost:8000
echo ===================================================
echo.
echo Press any key to close this launcher (servers will keep running).
pause > nul
