@echo off
echo ========================================
echo Expense Workflow Automation System
echo ========================================
echo.

echo [1/4] Starting Backend Server...
start "Backend Server" cmd /k "cd backend && npm run dev"

timeout /t 3 /nobreak >nul

echo [2/4] Starting Frontend Server...
start "Frontend Server" cmd /k "cd frontend && npm run dev"

timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo Servers are starting...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo ========================================
echo.
echo Note: Make sure MySQL is running and database is set up!
echo Run: mysql -u root -p < database/schema.sql
echo Then: cd backend && node scripts/setup-users.js
echo.
pause




