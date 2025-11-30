# Database Setup Helper Script

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Database Setup Helper" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$envPath = "backend\.env"

# Check if .env exists
if (-not (Test-Path $envPath)) {
    Write-Host "Error: backend/.env file not found!" -ForegroundColor Red
    exit 1
}

Write-Host "Current database configuration:" -ForegroundColor Yellow
Get-Content $envPath | Select-String -Pattern "DB_" | ForEach-Object {
    if ($_ -match "DB_PASSWORD") {
        Write-Host "  DB_PASSWORD=(empty)" -ForegroundColor Red
    } else {
        Write-Host "  $_" -ForegroundColor White
    }
}

Write-Host ""
$hasPassword = Read-Host "Does your MySQL root user have a password? (y/n)"

if ($hasPassword -eq "y" -or $hasPassword -eq "Y") {
    $password = Read-Host "Enter MySQL root password" -AsSecureString
    $passwordPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
        [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
    )
    
    # Update .env file
    $content = Get-Content $envPath
    $newContent = $content | ForEach-Object {
        if ($_ -match "^DB_PASSWORD=") {
            "DB_PASSWORD=$passwordPlain"
        } else {
            $_
        }
    }
    $newContent | Set-Content $envPath
    
    Write-Host ""
    Write-Host "✓ Updated .env file with password" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "Note: If login still fails, you may need to set a password in .env" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Make sure MySQL is running" -ForegroundColor White
Write-Host "2. Create database: CREATE DATABASE expense_workflow;" -ForegroundColor Cyan
Write-Host "3. Run schema: Execute database/schema.sql in MySQL" -ForegroundColor Cyan
Write-Host "4. Setup users: cd backend && node scripts/setup-users.js" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press any key to continue..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")




