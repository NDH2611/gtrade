$ErrorActionPreference = 'Stop'
$script:repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$script:backend = Join-Path $script:repo 'backend'
$script:compose = Join-Path $script:repo 'deploy\preproduction\docker\compose.postgres.yml'
$script:envFile = Join-Path $script:repo 'deploy\preproduction\docker\.env'
function Assert-Sandbox {
    if (-not (Test-Path $script:envFile)) { throw 'V1 sandbox .env missing. Run start-sandbox-db.ps1 first.' }
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker unavailable.' }
    $lines = Get-Content -LiteralPath $script:envFile
    $entry = @($lines | Where-Object { $_ -match '^MILA_DB_PASSWORD=[A-F0-9]{64}$' })
    if ($entry.Count -ne 1) { throw 'Sandbox password format unexpected. Refusing connection.' }
    $script:dbPassword = ($entry[0] -split '=', 2)[1]
    $script:testUrl = "postgresql://mila_sandbox:$($script:dbPassword)@127.0.0.1:55432/mila_global_test"
    $script:container = (& docker compose --env-file $script:envFile -f $script:compose ps -q postgres).Trim()
    if ($LASTEXITCODE -ne 0 -or -not $script:container) { throw 'V1 PostgreSQL container is not running.' }
    $published = @(& docker port $script:container '5432/tcp')
    if ($LASTEXITCODE -ne 0 -or $published.Count -ne 1 -or $published[0].Trim() -ne '127.0.0.1:55432') { throw 'Sandbox port binding is unexpected. Refusing to proceed.' }
    $name = (& docker exec $script:container psql -U mila_sandbox -d mila_sandbox -tAc 'SELECT current_database()').Trim()
    if ($LASTEXITCODE -ne 0 -or $name -ne 'mila_sandbox') { throw 'Unexpected container/database.' }
}
function Invoke-Native([string]$Description, [scriptblock]$Action) {
    Write-Host "`n=== $Description ===" -ForegroundColor Cyan
    & $Action
    if ($LASTEXITCODE -ne 0) { throw "FAIL: $Description (exit $LASTEXITCODE)" }
    Write-Host "[PASS] $Description" -ForegroundColor Green
}
