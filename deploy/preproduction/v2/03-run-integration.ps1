. (Join-Path $PSScriptRoot 'common.ps1')
Assert-Sandbox
$targetRaw = @(& docker exec $script:container psql -v ON_ERROR_STOP=1 -U mila_sandbox -d mila_global_test -tAc 'SELECT current_database()' 2>$null)
$targetExit = $LASTEXITCODE
$target = (($targetRaw | Out-String).Trim())
if ($targetExit -ne 0 -or $target -ne 'mila_global_test') { throw 'Missing isolated test database.' }
$tablesRaw = @(& docker exec $script:container psql -v ON_ERROR_STOP=1 -U mila_sandbox -d mila_global_test -tAc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('users','products','product_translations','news','leads','site_contents')")
$tablesExit = $LASTEXITCODE
$tables = (($tablesRaw | Out-String).Trim())
if ($tablesExit -ne 0 -or $tables -notmatch '^\d+$' -or [int]$tables -ne 6) { throw 'Core migrations not verified. Run 02-migrate-test-db.ps1.' }
$oldTest = $env:TEST_DATABASE_URL
$oldRun = $env:RUN_DB_INTEGRATION
$oldDb = $env:DATABASE_URL
try {
    $env:TEST_DATABASE_URL = $script:testUrl
    $env:RUN_DB_INTEGRATION = '1'
    $env:DATABASE_URL = $script:testUrl
    Push-Location $script:backend
    try {
        Invoke-Native 'All backend tests including 8 DB integration cases' { & npm run test }
    } finally { Pop-Location }
} finally {
    if ($null -eq $oldTest) { Remove-Item Env:TEST_DATABASE_URL -ErrorAction SilentlyContinue } else { $env:TEST_DATABASE_URL = $oldTest }
    if ($null -eq $oldRun) { Remove-Item Env:RUN_DB_INTEGRATION -ErrorAction SilentlyContinue } else { $env:RUN_DB_INTEGRATION = $oldRun }
    if ($null -eq $oldDb) { Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue } else { $env:DATABASE_URL = $oldDb }
}
Write-Host '[PASS] DB integration run finished. Verify output says 122 passed and 0 skipped.' -ForegroundColor Green
