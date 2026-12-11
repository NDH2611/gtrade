. (Join-Path $PSScriptRoot 'common.ps1')
Assert-Sandbox
$targetRaw = @(& docker exec $script:container psql -v ON_ERROR_STOP=1 -U mila_sandbox -d mila_global_test -tAc 'SELECT current_database()' 2>$null)
$targetExit = $LASTEXITCODE
$target = (($targetRaw | Out-String).Trim())
if ($targetExit -ne 0 -or $target -ne 'mila_global_test') { throw 'Dedicated test database not found. Run 01-prepare-test-db.ps1.' }
$previous = $env:DATABASE_URL
try {
    $env:DATABASE_URL = $script:testUrl
    Push-Location $script:backend
    try {
        Invoke-Native 'TypeORM migrations on isolated test DB only' { & npm run migration:run }
    } finally { Pop-Location }
} finally {
    if ($null -eq $previous) { Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue } else { $env:DATABASE_URL = $previous }
}
$tablesRaw = @(& docker exec $script:container psql -v ON_ERROR_STOP=1 -U mila_sandbox -d mila_global_test -tAc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('users','products','product_translations','news','leads','site_contents')")
$tablesExit = $LASTEXITCODE
$tables = (($tablesRaw | Out-String).Trim())
if ($tablesExit -ne 0 -or $tables -notmatch '^\d+$' -or [int]$tables -ne 6) { throw "FAIL: Expected 6 core tables; found $tables" }
Write-Host '[PASS] 6 core database tables verified.' -ForegroundColor Green
