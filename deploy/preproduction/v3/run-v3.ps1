param([int]$Port = 43182)
$ErrorActionPreference = 'Stop'
try {
  $repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
  if ((git -C $repo branch --show-current | Out-String).Trim() -ne 'main') { throw 'Must be on main.' }
  $envPath = Join-Path $repo 'deploy\preproduction\docker\.env'
  if (-not (Test-Path -LiteralPath $envPath)) { throw 'V1 sandbox .env missing.' }
  $entries = @(Get-Content -LiteralPath $envPath | Where-Object { $_ -cmatch '^MILA_DB_PASSWORD=[A-F0-9]{64}$' })
  if ($entries.Count -ne 1) { throw 'Invalid sandbox credentials format.' }
  $pass = ($entries[0] -split '=',2)[1]
  $compose = Join-Path $repo 'deploy\preproduction\docker\compose.postgres.yml'
  $containerIds = @(& docker compose --env-file $envPath -f $compose ps -q postgres)
  if ($LASTEXITCODE -ne 0 -or $containerIds.Count -ne 1 -or -not $containerIds[0]) { throw 'Expected one V1 sandbox postgres container.' }
  $containerId = ($containerIds[0] | Out-String).Trim()
  $portLines = @(& docker port $containerId '5432/tcp')
  if ($LASTEXITCODE -ne 0 -or $portLines.Count -ne 1 -or $portLines[0].Trim() -ne '127.0.0.1:55432') { throw 'Sandbox not bound exclusively to 127.0.0.1:55432.' }
  $db = @(& docker exec $containerId psql -v ON_ERROR_STOP=1 -U mila_sandbox -d mila_global_test -tAc 'SELECT current_database()')
  if ($LASTEXITCODE -ne 0 -or ($db | Out-String).Trim() -ne 'mila_global_test') { throw 'Isolated test database not ready. Run V2 first.' }
  if ($Port -lt 1024 -or $Port -gt 65535) { throw 'Invalid local port.' }
  $inUse = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
  if ($inUse.Count -gt 0) { throw "Port $Port already in use. No process stopped." }
  if (-not (Test-Path (Join-Path $repo 'backend\node_modules\pg'))) { throw 'Run npm ci in backend first.' }
  Write-Host '[PASS] main, sandbox DB identity, credentials, localhost port, dependencies verified.' -ForegroundColor Green
  $env:DATABASE_URL = "postgresql://mila_sandbox:$pass@127.0.0.1:55432/mila_global_test"
  $env:JWT_SECRET = ([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N'))
  $env:FRONTEND_URLS = 'http://localhost:3000'
  $env:NODE_ENV = 'test'
  $env:PORT = [string]$Port
  $env:MILA_V3_REPO = $repo
  $env:MILA_V3_SANDBOX_ONLY = 'mila_global_test@127.0.0.1:55432'
  Push-Location (Join-Path $repo 'backend')
  try {
    & npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Backend build failed.' }
    & node (Join-Path $PSScriptRoot 'workflow.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'V3 workflow failed; see output for cleanup result.' }
  } finally { Pop-Location }
  Write-Host '[PASS] V3 LIVE HTTP BUSINESS WORKFLOWS COMPLETE' -ForegroundColor Green
  exit 0
} catch {
  Write-Host "[FAIL] $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
