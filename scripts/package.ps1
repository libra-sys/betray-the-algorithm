$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
$projectPath = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$outputPath = [IO.Path]::GetFullPath((Join-Path $projectPath '..'))
$releaseVersion = (Get-Content -LiteralPath (Join-Path $projectPath 'package.json') -Raw | ConvertFrom-Json).version
$htmlPath = Join-Path $outputPath "背叛算法-完整主线-v$releaseVersion.html"
$zipPath = Join-Path $outputPath "背叛算法-源码与网页-v$releaseVersion.zip"
if (Test-Path -LiteralPath $htmlPath) { throw "Release already exists: $htmlPath" }
if (Test-Path -LiteralPath $zipPath) { throw "Release already exists: $zipPath" }
$stagingId = [Guid]::NewGuid().ToString('N')
$stagedHtml = Join-Path $outputPath ".release-$stagingId.html.tmp"
$stagedZip = Join-Path $outputPath ".release-$stagingId.zip.tmp"
try {
  Copy-Item -LiteralPath (Join-Path $projectPath 'dist/背叛算法.html') -Destination $stagedHtml
  $stream = [IO.File]::Open($stagedZip, [IO.FileMode]::CreateNew)
  $archive = $null
  try {
  $archive = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create)
  # Prune bulky/private roots before recursion; do not traverse directory links.
  $files = @(Get-ChildItem -LiteralPath $projectPath | Where-Object {
    $_.Name -notin @('node_modules', 'work', '.git', '.playwright-mcp')
  } | ForEach-Object {
    if ($_.PSIsContainer) {
      if (-not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        Get-ChildItem -LiteralPath $_.FullName -File -Recurse
      }
    } else { $_ }
  } | Where-Object {
    $_.Name -notmatch '^\.env($|\.)' -and
    $_.Extension -notin @('.log', '.gguf', '.safetensors', '.mp4', '.webm', '.mov', '.pem', '.key') -and
    $_.Name -ne 'style-reference-user.png'
  })
  # Include the public configuration template, never a private .env.
  $files += Get-Item -LiteralPath (Join-Path $projectPath '.env.example')
  foreach ($file in $files) {
    $entryName = 'betray-the-algorithm/' + [IO.Path]::GetRelativePath($projectPath, $file.FullName).Replace([char]92, [char]47)
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $entryName, [IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
  } finally { if ($null -ne $archive) { $archive.Dispose() }; $stream.Dispose() }
  # Publish only complete files. File.Move refuses a concurrent existing release.
  [IO.File]::Move($stagedZip, $zipPath)
  try { [IO.File]::Move($stagedHtml, $htmlPath) }
  catch { [IO.File]::Delete($zipPath); throw }
} finally {
  foreach ($stagedFile in @($stagedHtml, $stagedZip)) {
    if (Test-Path -LiteralPath $stagedFile) { Remove-Item -LiteralPath $stagedFile }
  }
}
Get-Item -LiteralPath $zipPath,$htmlPath | Select-Object Name, Length
