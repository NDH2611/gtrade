param([string]$Repo = 'C:\gtrade')
$ErrorActionPreference='Stop'
$pass=0; $fail=0
function Check([bool]$Condition,[string]$Name){
 if($Condition){$script:pass++;Write-Host "[PASS] $Name" -ForegroundColor Green}
 else{$script:fail++;Write-Host "[FAIL] $Name" -ForegroundColor Red}
}
Push-Location $Repo
try {
  $branch = (& git branch --show-current | Out-String).Trim()
  Check ($LASTEXITCODE -eq 0 -and $branch -eq 'main') 'Main branch'
  $required=@('README.md','frontend/package-lock.json','backend/package-lock.json',
    'deploy/nginx/mila.conf.template','deploy/systemd/mila-backend.service','deploy/systemd/mila-frontend.service',
    'deploy/scripts/backup.sh','deploy/scripts/install-services.sh','deploy/scripts/verify.sh',
    'deploy/examples/backend.env.example','deploy/examples/frontend.env.example',
    'deploy/preproduction/v4/ubuntu-preflight.sh','deploy/preproduction/v4/render-nginx.sh',
    'deploy/preproduction/v4/build-release.sh','deploy/preproduction/v4/check-backup.sh',
    'deploy/preproduction/v4/VPS_RUNBOOK.md')
  foreach($f in $required){Check (Test-Path -LiteralPath $f) "Exists: $f"}
  $template=Get-Content -Raw 'deploy/nginx/mila.conf.template'
  foreach($needle in @('__DOMAIN__','127.0.0.1:3000','127.0.0.1:3001','/api/v1/','/uploads/')){
    Check ($template.Contains($needle)) "Nginx template: $needle"
  }
  $be=Get-Content -Raw 'deploy/systemd/mila-backend.service'
  $fe=Get-Content -Raw 'deploy/systemd/mila-frontend.service'
  Check ($be.Contains('/etc/mila/backend.env') -and $be.Contains('/opt/mila/backend')) 'Backend systemd env / cwd'
  Check ($fe.Contains('/etc/mila/frontend.env') -and $fe.Contains('/opt/mila/frontend')) 'Frontend systemd env / cwd'
  $candidate=(Get-Content -Raw 'deploy/preproduction/v4/build-release.sh')
  Check ($candidate.Contains('npm ci') -and $candidate.Contains('npm run build')) 'Linux build stages contain npm ci + npm build'
  Check (-not $candidate.Contains('migration:run')) 'Build does not auto-migrate'
  & git diff --check
  Check ($LASTEXITCODE -eq 0) 'Git whitespace check'
  $bash=Get-Command bash -ErrorAction SilentlyContinue
  if($bash -and $bash.Source -notmatch 'System32\\bash.exe$'){
    foreach($f in @('ubuntu-preflight.sh','render-nginx.sh','build-release.sh','check-backup.sh')){
      & $bash.Source -n (Join-Path 'deploy/preproduction/v4' $f) 2>&1 | Out-Null
      Check ($LASTEXITCODE -eq 0) "Bash syntax: $f"
    }
  } else {
    Write-Host '[INFO] Native bash unavailable; syntax check must be completed on Ubuntu/WSL before production.' -ForegroundColor Yellow
  }
  Write-Host "TOTAL: $pass PASS / $fail FAIL"
  if($fail -ne 0){exit 1}
  exit 0
} finally {Pop-Location}
