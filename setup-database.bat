@echo off
echo ========================================
echo Database Setup Script
echo ========================================
echo.

echo This script will:
echo 1. Create the expense_workflow database
echo 2. Run the schema.sql file
echo 3. Set up default users
echo.

set /p DB_USER="Enter MySQL username (default: root): "
if "%DB_USER%"=="" set DB_USER=root

set /p DB_PASS="Enter MySQL password (press Enter if no password): "

echo.
echo Creating database and tables...
if "%DB_PASS%"=="" (
    mysql -u %DB_USER% < database\schema.sql
) else (
    mysql -u %DB_USER% -p%DB_PASS% < database\schema.sql
)

if %ERRORLEVEL% EQU 0 (
    echo.
    echo Database created successfully!
    echo.
    echo Setting up default users...
    cd backend
    node scripts\setup-users.js
    cd ..
    echo.
    echo ========================================
    echo Setup Complete!
    echo ========================================
    echo.
    echo Default login credentials:
    echo Email: employee@expense.com
    echo Password: password
    echo.
) else (
    echo.
    echo Error: Could not connect to MySQL
    echo Please make sure MySQL is running and credentials are correct
    echo.
)

pause




