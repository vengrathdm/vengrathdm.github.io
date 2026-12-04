$ErrorActionPreference = "Stop"
$iconDir = Join-Path $PSScriptRoot "icons"
$encodedPath = Join-Path $iconDir "icon.ico.base64"
$iconPath = Join-Path $iconDir "icon.ico"

if (-not (Test-Path $encodedPath)) {
    throw "The encoded VVN Studio icon is missing: $encodedPath"
}

$encoded = (Get-Content -LiteralPath $encodedPath -Raw).Trim()
$bytes = [Convert]::FromBase64String($encoded)
[System.IO.Directory]::CreateDirectory($iconDir) | Out-Null
[System.IO.File]::WriteAllBytes($iconPath, $bytes)

Write-Host "Generated Windows application icon: $iconPath"
