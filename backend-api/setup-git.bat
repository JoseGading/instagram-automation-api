@echo off
echo ========================================
echo Instagram Automation API - Git Setup
echo ========================================
echo.

REM Check if git is installed
git --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Git is not installed!
    echo Please install Git from: https://git-scm.com/download/win
    pause
    exit /b 1
)

echo [1/5] Initializing Git repository...
git init
if errorlevel 1 (
    echo ERROR: Failed to initialize git
    pause
    exit /b 1
)

echo.
echo [2/5] Adding files to git...
git add .
if errorlevel 1 (
    echo ERROR: Failed to add files
    pause
    exit /b 1
)

echo.
echo [3/5] Creating initial commit...
git commit -m "Initial commit: Instagram Automation API Server"
if errorlevel 1 (
    echo WARNING: Commit failed or no changes to commit
)

echo.
echo [4/5] Setting up remote repository...
echo.
echo Please enter your GitHub repository URL:
echo Example: https://github.com/username/instagram-automation-api.git
echo.
set /p REPO_URL="GitHub URL: "

if "%REPO_URL%"=="" (
    echo ERROR: No URL provided!
    pause
    exit /b 1
)

REM Remove existing remote if any
git remote remove origin >nul 2>&1

echo Adding remote origin...
git remote add origin %REPO_URL%
if errorlevel 1 (
    echo ERROR: Failed to add remote
    pause
    exit /b 1
)

echo.
echo [5/5] Pushing to GitHub...
git branch -M main
git push -u origin main
if errorlevel 1 (
    echo.
    echo ERROR: Push failed!
    echo.
    echo Possible solutions:
    echo 1. Make sure the repository exists on GitHub
    echo 2. Check your GitHub credentials
    echo 3. Try: git pull origin main --allow-unrelated-histories
    echo    Then: git push -u origin main
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo SUCCESS! Code pushed to GitHub
echo ========================================
echo.
echo Next steps:
echo 1. Go to your GitHub repository
echo 2. Deploy to Railway.app or Render.com
echo 3. Set environment variables
echo 4. Get API URL and update extension
echo.
echo See SETUP-GITHUB.md for detailed instructions
echo.
pause
