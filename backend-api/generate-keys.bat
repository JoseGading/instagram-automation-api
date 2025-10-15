@echo off
echo ========================================
echo Generate Random Security Keys
echo ========================================
echo.
echo Generating 3 random keys for:
echo 1. API_SECRET_KEY
echo 2. JWT_SECRET
echo 3. ENCRYPTION_KEY
echo.
echo Copy these keys to your .env file or hosting dashboard
echo ========================================
echo.

echo API_SECRET_KEY:
powershell -Command "[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))"
echo.

echo JWT_SECRET:
powershell -Command "[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))"
echo.

echo ENCRYPTION_KEY:
powershell -Command "[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))"
echo.

echo ========================================
echo Keys generated successfully!
echo.
echo IMPORTANT: Save these keys securely!
echo Use them in your .env file or hosting dashboard
echo ========================================
echo.
pause
