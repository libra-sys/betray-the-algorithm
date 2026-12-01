param(
  [ValidateRange(1,65535)][int]$Port = 8787,
  [string]$BindAddress = '127.0.0.1',
  [string]$EnvFile = '.env.development.local',
  [switch]$Build
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $projectRoot
try {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw '需要 Node.js 22.12 或更新版本。' }
  $version = (& node -p 'process.versions.node').Split('.')
  if ([int]$version[0] -lt 22 -or ([int]$version[0] -eq 22 -and [int]$version[1] -lt 12)) { throw '需要 Node.js 22.12 或更新版本。' }
  if ($Build) {
    if (-not (Test-Path -LiteralPath 'node_modules')) { & npm.cmd ci; if ($LASTEXITCODE) { throw '依赖安装失败。' } }
    & npm.cmd run build
    if ($LASTEXITCODE) { throw '构建失败。' }
  }
  if (-not (Test-Path -LiteralPath 'dist/index.html')) { throw '缺少正式页面。请加 -Build 重新运行。' }
  $oldPort = $env:PORT; $oldHost = $env:HOST
  try {
    $env:PORT = [string]$Port; $env:HOST = $BindAddress
    if (Test-Path -LiteralPath $EnvFile) { & node "--env-file=$EnvFile" server/index.mjs }
    else { & node server/index.mjs }
    if ($LASTEXITCODE) { throw '服务退出异常。' }
  } finally { $env:PORT = $oldPort; $env:HOST = $oldHost }
} finally { Pop-Location }
