# Script to set MySQL password in .env

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Set MySQL Password" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$envFile = "backend\.env"

if (-not (Test-Path $envFile)) {
    Write-Host "❌ backend/.env file not found!" -ForegroundColor Red
    exit 1
}

Write-Host "Current .env DB_PASSWORD setting:" -ForegroundColor Yellow
$current = Get-Content $envFile | Select-String -Pattern "DB_PASSWORD"
Write-Host "  $current" -ForegroundColor Gray

Write-Host ""
Write-Host "Enter your MySQL root password:" -ForegroundColor Yellow
Write-Host "(This will be saved to backend/.env)" -ForegroundColor Gray
$password = Read-Host "Password" -AsSecureString

$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
$passwordPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

# Update .env file
$content = Get-Content $envFile -Raw
$content = $content -replace 'DB_PASSWORD=.*', "DB_PASSWORD=$passwordPlain"
$content | Set-Content $envFile -NoNewline

Write-Host ""
Write-Host "✓ Password saved to backend/.env" -ForegroundColor Green
Write-Host ""
Write-Host "IMPORTANT: Restart your backend server now!" -ForegroundColor Yellow
Write-Host "  1. Stop backend (Ctrl+C)" -ForegroundColor White
Write-Host "  2. Start again: cd backend && npm run dev" -ForegroundColor Cyan
Write-Host ""




