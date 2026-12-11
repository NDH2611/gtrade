param([switch]$Stop, [switch]$Status)
$ErrorActionPreference='Stop'
$dir = Join-Path $PSScriptRoot 'docker'
$compose = Join-Path $dir 'compose.postgres.yml'
$envFile = Join-Path $dir '.env'
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker Desktop / Docker CLI not found. Docker DB is OPTIONAL.' }
& docker info *> $null
if ($LASTEXITCODE -ne 0) { throw 'Docker engine not available. Start Docker Desktop first.' }
if ($Stop) { & docker compose --env-file $envFile -f $compose down; exit $LASTEXITCODE }
if ($Status) { & docker compose --env-file $envFile -f $compose ps; exit $LASTEXITCODE }
if (-not (Test-Path $envFile)) {
  $bytes = New-Object byte[] 32
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  $secret = ([System.BitConverter]::ToString($bytes)).Replace("-", "")
  [System.IO.File]::WriteAllText($envFile, "MILA_DB_PASSWORD=$secret`n", [System.Text.UTF8Encoding]::new($false))
  Write-Host 'Generated private local sandbox password in docker/.env (do not commit).' -ForegroundColor Yellow
}
& docker compose --env-file $envFile -f $compose up -d --wait
if ($LASTEXITCODE -ne 0) { throw 'Sandbox PostgreSQL start failed.' }
Write-Host 'PASS: local sandbox PostgreSQL listening only on 127.0.0.1:55432' -ForegroundColor Green
Write-Host 'Password is stored in deploy/preproduction/docker/.env; do not paste it into chat.'
Write-Host 'CAUTION: DataSource and migration must be reviewed before connecting backend.'
