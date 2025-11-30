# Comprehensive Diagnostic and Fix Script

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Login Issue Diagnostic Tool" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$envFile = "backend\.env"

# Step 1: Check .env file
Write-Host "[1/5] Checking .env configuration..." -ForegroundColor Yellow
if (-not (Test-Path $envFile)) {
    Write-Host "❌ .env file not found!" -ForegroundColor Red
    exit 1
}

$envContent = Get-Content $envFile -Raw
$dbPassword = ($envContent | Select-String -Pattern "DB_PASSWORD=(.+)" | ForEach-Object { $_.Matches.Groups[1].Value }).Trim()

if ([string]::IsNullOrWhiteSpace($dbPassword)) {
    Write-Host "❌ DB_PASSWORD is empty!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please enter your MySQL root password:" -ForegroundColor Yellow
    $password = Read-Host "MySQL Password" -AsSecureString
    $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
    $passwordPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
    
    $newContent = $envContent -replace 'DB_PASSWORD=.*', "DB_PASSWORD=$passwordPlain"
    $newContent | Set-Content $envFile -NoNewline
    Write-Host "✓ Password updated in .env" -ForegroundColor Green
    $dbPassword = $passwordPlain
} else {
    Write-Host "✓ DB_PASSWORD is set" -ForegroundColor Green
}

# Step 2: Test database connection
Write-Host ""
Write-Host "[2/5] Testing database connection..." -ForegroundColor Yellow

$testScript = @"
require('dotenv').config();
const mysql = require('mysql2/promise');

async function test() {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'expense_workflow',
      port: process.env.DB_PORT || 3306
    });
    
    await pool.execute('SELECT 1');
    console.log('✓ Database connection successful');
    
    // Check if database exists
    try {
      const [users] = await pool.execute('SELECT COUNT(*) as count FROM users');
      console.log('✓ Database exists and has', users[0].count, 'users');
      
      if (users[0].count === 0) {
        console.log('⚠ No users found - will create them');
        return { needsUsers: true, connected: true };
      }
      return { needsUsers: false, connected: true };
    } catch (dbErr) {
      if (dbErr.message.includes('Unknown database')) {
        console.log('❌ Database expense_workflow does not exist');
        console.log('  → Run: CREATE DATABASE expense_workflow;');
        return { needsDatabase: true, connected: false };
      }
      throw dbErr;
    }
  } catch (err) {
    console.error('❌ Connection failed:', err.message);
    if (err.message.includes('password')) {
      console.error('  → Check your MySQL password');
    } else if (err.message.includes('ECONNREFUSED')) {
      console.error('  → MySQL server is not running');
    }
    return { connected: false, error: err.message };
  } finally {
    process.exit(0);
  }
}

test().then(result => {
  if (result && result.connected) {
    if (result.needsUsers) {
      process.exit(2); // Needs users
    } else {
      process.exit(0); // All good
    }
  } else {
    process.exit(1); // Connection failed
  }
});
"@

$testScript | Out-File -FilePath "backend\test-connection.js" -Encoding utf8
cd backend
$output = node test-connection.js 2>&1 | Out-String
Write-Host $output
$exitCode = $LASTEXITCODE
cd ..

Remove-Item "backend\test-connection.js" -ErrorAction SilentlyContinue

if ($exitCode -eq 1) {
    Write-Host ""
    Write-Host "❌ Database connection failed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please:" -ForegroundColor Yellow
    Write-Host "1. Make sure MySQL is running" -ForegroundColor White
    Write-Host "2. Verify your password is correct" -ForegroundColor White
    Write-Host "3. Check if MySQL allows connections from localhost" -ForegroundColor White
    exit 1
}

if ($exitCode -eq 2) {
    Write-Host ""
    Write-Host "[3/5] Database needs users - creating them..." -ForegroundColor Yellow
    cd backend
    node scripts/setup-users.js
    cd ..
} else {
    Write-Host ""
    Write-Host "[3/5] Users exist in database ✓" -ForegroundColor Green
}

# Step 4: Test login API
Write-Host ""
Write-Host "[4/5] Testing login API..." -ForegroundColor Yellow

try {
    $body = @{
        email = "employee@expense.com"
        password = "password"
    } | ConvertTo-Json
    
    $response = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/login" -Method Post -Body $body -ContentType "application/json" -ErrorAction Stop
    
    Write-Host "✓ Login API is working!" -ForegroundColor Green
    Write-Host "  Token received: $($response.token.Substring(0, 20))..." -ForegroundColor Gray
    Write-Host "  User: $($response.user.name) ($($response.user.role))" -ForegroundColor Gray
} catch {
    Write-Host "❌ Login API failed!" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "  Error: $responseBody" -ForegroundColor Red
    } else {
        Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Red
    }
    Write-Host ""
    Write-Host "Make sure backend server is running on port 5000" -ForegroundColor Yellow
}

# Step 5: Summary
Write-Host ""
Write-Host "[5/5] Summary" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "If login still doesn't work:" -ForegroundColor Yellow
Write-Host "1. Restart backend server (Ctrl+C then: npm run dev)" -ForegroundColor White
Write-Host "2. Clear browser cache/localStorage" -ForegroundColor White
Write-Host "3. Try logging in again" -ForegroundColor White
Write-Host ""
Write-Host "Login credentials:" -ForegroundColor Cyan
Write-Host "  Email: employee@expense.com" -ForegroundColor White
Write-Host "  Password: password" -ForegroundColor White
Write-Host ""




