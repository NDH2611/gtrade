param([switch]$AllowExistingTestDb)
. (Join-Path $PSScriptRoot 'common.ps1')
Assert-Sandbox
Write-Host '[PASS] V1 local-only postgres sandbox verified.' -ForegroundColor Green
# psql returns NO stdout when the test DB does not exist. Never call .Trim() on $null.
$rawExisting = @(& docker exec $script:container psql -v ON_ERROR_STOP=1 -U mila_sandbox -d mila_sandbox -tAc "SELECT 1 FROM pg_database WHERE datname = 'mila_global_test'")
$exitCode = $LASTEXITCODE
if ($exitCode -ne 0) { throw "Cannot inspect PostgreSQL databases (docker exit $exitCode)." }
$existing = (($rawExisting | Out-String).Trim())
if ($existing -eq '1') {
    if (-not $AllowExistingTestDb) { throw 'Test database already exists. Refusing to reuse without -AllowExistingTestDb. No changes made.' }
    Write-Host '[INFO] Reusing existing mila_global_test; no database reset or drop.' -ForegroundColor Yellow
} elseif ($existing -eq '') {
    Invoke-Native 'Create isolated mila_global_test' { & docker exec $script:container psql -v ON_ERROR_STOP=1 -U mila_sandbox -d mila_sandbox -c 'CREATE DATABASE mila_global_test' }
} else { throw 'Unexpected database query result.' }
$rawVerified = @(& docker exec $script:container psql -v ON_ERROR_STOP=1 -U mila_sandbox -d mila_global_test -tAc 'SELECT current_database()')
$exitCode = $LASTEXITCODE
$verified = (($rawVerified | Out-String).Trim())
if ($exitCode -ne 0 -or $verified -ne 'mila_global_test') { throw 'Target database verification failed.' }
Write-Host '[PASS] Isolated database name verified: mila_global_test.' -ForegroundColor Green
Write-Host '[INFO] No migrations have run yet. Next: 02-migrate-test-db.ps1'
