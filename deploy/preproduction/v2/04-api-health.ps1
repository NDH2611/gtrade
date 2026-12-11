param([int]$Port = 43181)
. (Join-Path $PSScriptRoot 'common.ps1')
Assert-Sandbox
$targetRaw = @(& docker exec $script:container psql -v ON_ERROR_STOP=1 -U mila_sandbox -d mila_global_test -tAc 'SELECT current_database()' 2>$null)
$targetExit = $LASTEXITCODE
$target = (($targetRaw | Out-String).Trim())
if ($targetExit -ne 0 -or $target -ne 'mila_global_test') { throw 'Test DB not ready.' }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "Port $Port is in use; refusing to interfere with existing server." }
$prior = @{}
foreach ($n in @('DATABASE_URL','JWT_SECRET','FRONTEND_URLS','PORT','NODE_ENV')) { $prior[$n] = [Environment]::GetEnvironmentVariable($n, 'Process') }
$proc = $null
try {
    $env:DATABASE_URL = $script:testUrl
    $env:JWT_SECRET = 'preproduction-sandbox-only-do-not-use-for-real-users-43181'
    $env:FRONTEND_URLS = 'http://localhost:3000'
    $env:PORT = [string]$Port
    $env:NODE_ENV = 'test'
    Push-Location $script:backend
    try {
        Invoke-Native 'Backend production build' { & npm run build }
        $stdout = Join-Path $env:TEMP ('mila-v2-api-' + [guid]::NewGuid().ToString('N') + '.out.log')
        $stderr = $stdout + '.err'
        $proc = Start-Process -FilePath (Get-Command node).Source -ArgumentList @('dist/main.js') -WorkingDirectory $script:backend -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    } finally { Pop-Location }
    $success = $false
    foreach ($i in 1..30) {
        if ($proc.HasExited) { break }
        Start-Sleep -Milliseconds 500
        try {
            $response = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/v1/health" -TimeoutSec 2
            if ($response.status -eq 'ok' -and $response.database -eq 'connected') { $success = $true; break }
        } catch { }
    }
    if (-not $success) {
        Write-Host '[FAIL] Health endpoint unavailable. Backend process logs:' -ForegroundColor Red
        if (Test-Path $stderr) { Get-Content $stderr -Tail 30 | ForEach-Object { Write-Host $_ } }
        throw 'API health check failed.'
    }
    Write-Host "[PASS] http://127.0.0.1:$Port/api/v1/health: status=ok, database=connected" -ForegroundColor Green
} finally {
    if ($proc -and -not $proc.HasExited) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
    foreach ($n in $prior.Keys) {
        if ($null -eq $prior[$n]) { [Environment]::SetEnvironmentVariable($n, $null, 'Process') }
        else { [Environment]::SetEnvironmentVariable($n, $prior[$n], 'Process') }
    }
}
