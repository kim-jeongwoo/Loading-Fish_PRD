# dev 서버를 stdout/stderr 로그 파일과 함께 실행 (장시간 구동 크래시 조사용, 버그 1-4)
# 사용: powershell -File scripts\dev-logged.ps1   → 로그는 프로젝트 루트 dev-server.log (gitignore됨)
$root = Split-Path $PSScriptRoot -Parent
$log = Join-Path $root "dev-server.log"
"=== dev start $(Get-Date -Format o) ===" | Out-File $log -Append -Encoding utf8
Set-Location $root
npm run dev 2>&1 | Tee-Object -FilePath $log -Append
