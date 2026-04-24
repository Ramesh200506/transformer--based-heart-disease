@echo off
echo ===================================================
echo   Heart Disease Predictor - Backend Starter
echo ===================================================
echo.

REM --- Try to find Python ---
set PYTHON=
for %%p in (python python3 py) do (
    where %%p >nul 2>&1
    if not errorlevel 1 (
        set PYTHON=%%p
        goto :found
    )
)

echo [ERROR] Python not found in PATH.
echo.
echo Please install Python from: https://www.python.org/downloads/
echo Make sure to CHECK "Add Python to PATH" during installation!
echo.
pause
exit /b 1

:found
echo [OK] Found Python: %PYTHON%
%PYTHON% --version

echo.
echo [STEP 1] Installing required packages...
%PYTHON% -m pip install fastapi uvicorn torch scikit-learn pandas numpy joblib --quiet
if errorlevel 1 (
    echo [ERROR] Failed to install packages.
    pause
    exit /b 1
)

echo.
echo [STEP 2] Training the model (first time only)...
cd /d "%~dp0backend"
if not exist "model.pth" (
    echo   Training model... this may take a few minutes.
    %PYTHON% train.py
    if errorlevel 1 (
        echo [ERROR] Training failed!
        pause
        exit /b 1
    )
    echo   [OK] Model trained and saved!
) else (
    echo   [OK] Model already exists, skipping training.
)

echo.
echo [STEP 3] Starting FastAPI server...
echo   Backend will be at: http://localhost:8000
echo   Press Ctrl+C to stop.
echo.
%PYTHON% -m uvicorn main:app --reload --host 0.0.0.0 --port 8000

pause
