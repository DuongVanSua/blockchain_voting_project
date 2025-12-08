# PowerShell script to run MySQL migration
# Usage: .\backend\scripts\run_migration.ps1

param(
    [string]$Username = "root",
    [string]$Password = "",
    [string]$Database = "voting_system",
    [string]$Host = "localhost"
)

Write-Host "Running migration for system_wallets table..." -ForegroundColor Cyan

# Try to find MySQL executable
$mysqlPaths = @(
    "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
    "C:\Program Files\MySQL\MySQL Server 8.1\bin\mysql.exe",
    "C:\xampp\mysql\bin\mysql.exe",
    "mysql.exe"  # If in PATH
)

$mysqlExe = $null
foreach ($path in $mysqlPaths) {
    if (Test-Path $path) {
        $mysqlExe = $path
        break
    }
    # Try if it's in PATH
    $which = Get-Command $path -ErrorAction SilentlyContinue
    if ($which) {
        $mysqlExe = $which.Source
        break
    }
}

if (-not $mysqlExe) {
    Write-Host "ERROR: MySQL executable not found!" -ForegroundColor Red
    Write-Host "Please install MySQL or add it to PATH" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Alternative: Run the SQL manually in MySQL Workbench or phpMyAdmin" -ForegroundColor Yellow
    Write-Host "File location: backend\database\migrations\add_system_wallets.sql" -ForegroundColor Yellow
    exit 1
}

Write-Host "Found MySQL at: $mysqlExe" -ForegroundColor Green

# Read SQL file
$sqlFile = Join-Path $PSScriptRoot "..\database\migrations\add_system_wallets.sql"
if (-not (Test-Path $sqlFile)) {
    Write-Host "ERROR: SQL file not found at: $sqlFile" -ForegroundColor Red
    exit 1
}

Write-Host "Reading SQL file: $sqlFile" -ForegroundColor Green
$sqlContent = Get-Content $sqlFile -Raw

# Prompt for password if not provided
if (-not $Password) {
    $securePassword = Read-Host "Enter MySQL password for user '$Username'" -AsSecureString
    $BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $Password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
}

# Run migration
Write-Host "Executing migration..." -ForegroundColor Cyan
try {
    $sqlContent | & $mysqlExe -h $Host -u $Username -p$Password $Database
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✓ Migration completed successfully!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Cyan
        Write-Host "  1. Set WALLET_ENCRYPTION_KEY in .env file" -ForegroundColor White
        Write-Host "  2. Restart backend server" -ForegroundColor White
        Write-Host "  3. Login as SUPER_ADMIN and go to /admin/wallet" -ForegroundColor White
    } else {
        Write-Host ""
        Write-Host "✗ Migration failed!" -ForegroundColor Red
        Write-Host "Please check the error message above" -ForegroundColor Yellow
    }
} catch {
    Write-Host ""
    Write-Host "ERROR: Failed to run migration" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host ""
    Write-Host "Alternative: Run the SQL manually:" -ForegroundColor Yellow
    Write-Host "  1. Open MySQL Workbench or phpMyAdmin" -ForegroundColor White
    Write-Host "  2. Select database: $Database" -ForegroundColor White
    Write-Host "  3. Open file: $sqlFile" -ForegroundColor White
    Write-Host "  4. Execute the SQL" -ForegroundColor White
}

