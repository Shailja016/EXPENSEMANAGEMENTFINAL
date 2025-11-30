# Quick Database Setup Script

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Database Setup - Fix Login Issue" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$envFile = "backend\.env"

if (-not (Test-Path $envFile)) {
    Write-Host "Error: backend/.env not found!" -ForegroundColor Red
    exit 1
}

Write-Host "Step 1: Configure MySQL Password" -ForegroundColor Yellow
Write-Host ""
$hasPassword = Read-Host "Does your MySQL root user have a password? (y/n)"

if ($hasPassword -eq "y" -or $hasPassword -eq "Y") {
    $password = Read-Host "Enter MySQL root password" -AsSecureString
    $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
    $passwordPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
    
    # Update .env
    $content = Get-Content $envFile -Raw
    $content = $content -replace 'DB_PASSWORD=.*', "DB_PASSWORD=$passwordPlain"
    $content | Set-Content $envFile -NoNewline
    
    Write-Host "✓ Password updated in .env" -ForegroundColor Green
} else {
    Write-Host "⚠ Warning: MySQL usually requires a password" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Step 2: Testing Database Connection..." -ForegroundColor Yellow

# Test connection
$testScript = @"
require('dotenv').config();
const pool = require('./config/database');
pool.execute('SELECT 1')
  .then(() => {
    console.log('✓ Database connected!');
    return pool.execute('SELECT COUNT(*) as count FROM users');
  })
  .then(([rows]) => {
    console.log('Users in database:', rows[0].count);
    if (rows[0].count === 0) {
      console.log('⚠ No users found - will create them next');
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('✗ Error:', err.message);
    if (err.message.includes('password')) {
      console.error('  → Check your MySQL password in .env');
    } else if (err.message.includes('Unknown database')) {
      console.error('  → Create database: CREATE DATABASE expense_workflow;');
    }
    process.exit(1);
  });
"@

$testScript | Out-File -FilePath "backend\test-db.js" -Encoding utf8
cd backend
node test-db.js
$dbOk = $LASTEXITCODE -eq 0
cd ..

if (-not $dbOk) {
    Write-Host ""
    Write-Host "❌ Database connection failed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please:" -ForegroundColor Yellow
    Write-Host "1. Make sure MySQL is running" -ForegroundColor White
    Write-Host "2. Create database: CREATE DATABASE expense_workflow;" -ForegroundColor White
    Write-Host "3. Run schema: Execute database/schema.sql in MySQL" -ForegroundColor White
    Write-Host ""
    exit 1
}

Write-Host ""
Write-Host "Step 3: Setting up users..." -ForegroundColor Yellow
cd backend
node scripts/setup-users.js
cd ..

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Now restart your backend server:" -ForegroundColor Yellow
Write-Host "  1. Stop the current backend (Ctrl+C)" -ForegroundColor White
Write-Host "  2. Run: cd backend && npm run dev" -ForegroundColor Cyan
Write-Host ""
Write-Host "Then try logging in again!" -ForegroundColor Green
Write-Host ""

# Cleanup
Remove-Item "backend\test-db.js" -ErrorAction SilentlyContinue




