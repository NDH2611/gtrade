param(
  [string]$Repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [switch]$Build,
  [switch]$Tests
)

$ErrorActionPreference = 'Stop'
$results = [System.Collections.Generic.List[object]]::new()
function Record([string]$name, [bool]$passed, [string]$detail = '') {
  $results.Add([pscustomobject]@{ Name=$name; Passed=$passed; Detail=$detail })
  $color = if ($passed) { 'Green' } else { 'Red' }
  $status = if ($passed) { 'PASS' } else { 'FAIL' }
  Write-Host "[$status] $name $detail" -ForegroundColor $color
}
function CheckFile([string]$path) { Record "Exists: $path" (Test-Path -LiteralPath (Join-Path $Repo $path)) }
function RunCommand([string]$label, [string]$folder, [string]$command, [string[]]$arguments) {
  try {
    Push-Location (Join-Path $Repo $folder)
    try {
      & $command @arguments
      Record $label ($LASTEXITCODE -eq 0) "exit=$LASTEXITCODE"
    } finally { Pop-Location }
  } catch { Record $label $false $_.Exception.Message }
}
try {
  Write-Host "MILA production-prep checks | repo=$Repo | build=$Build | tests=$Tests"
  CheckFile 'frontend/package-lock.json'
  CheckFile 'backend/package-lock.json'
  CheckFile 'backend/src/main.ts'
  CheckFile 'backend/data-source.ts'
  CheckFile 'backend/src/site-content/site-content.module.ts'
  CheckFile 'frontend/src/app/admin/page.tsx'
  CheckFile 'frontend/src/app/sitemap.ts'
  CheckFile 'frontend/src/app/robots.ts'
  CheckFile 'deploy/nginx/mila.conf.template'
  CheckFile 'deploy/systemd/mila-backend.service'
  CheckFile 'deploy/systemd/mila-frontend.service'
  CheckFile 'deploy/preproduction/docker/compose.postgres.yml'
  if (Get-Command git -ErrorAction SilentlyContinue) {
    RunCommand 'Git whitespace check' '.' 'git' @('diff', '--check')
    RunCommand 'Git branch' '.' 'git' @('branch', '--show-current')
  } else { Record 'Git installed' $false }
  if (Get-Command node -ErrorAction SilentlyContinue) {
    try {
      $version = & node --version
      $major = [int]($version -replace '^v(\d+).*$', '$1')
      Record 'Node.js >= 22' ($major -ge 22) $version
    } catch { Record 'Node.js >= 22' $false }
  } else { Record 'Node.js installed' $false }
  if ($Build -or $Tests) {
    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
      Record 'npm installed' $false 'Install Node.js first'
    } elseif (-not ((Test-Path (Join-Path $Repo 'frontend/node_modules')) -and (Test-Path (Join-Path $Repo 'backend/node_modules')))) {
      Record 'node_modules available' $false 'Run npm ci in frontend and backend first'
    } else {
      if ($Build) {
        RunCommand 'Backend typecheck' 'backend' 'npx.cmd' @('--no-install','tsc','--noEmit')
        RunCommand 'Backend build' 'backend' 'npm.cmd' @('run','build')
        RunCommand 'Frontend typecheck' 'frontend' 'npx.cmd' @('--no-install','tsc','--noEmit')
        RunCommand 'Frontend build' 'frontend' 'npm.cmd' @('run','build')
        RunCommand 'Frontend lint' 'frontend' 'npm.cmd' @('run','lint')
      }
      if ($Tests) {
        RunCommand 'Backend unit tests' 'backend' 'npm.cmd' @('run','test')
      }
    }
  }
} catch { Record 'Unexpected preflight error' $false $_.Exception.Message }
$passed = @($results | Where-Object Passed).Count
$failed = @($results | Where-Object { -not $_.Passed }).Count
Write-Host "`nTOTAL: $passed PASS / $failed FAIL"
if ($failed -gt 0) { exit 1 } else { exit 0 }
