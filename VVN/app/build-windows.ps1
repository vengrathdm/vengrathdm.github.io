$ErrorActionPreference = "Stop"

Write-Host "VVN Studio - Windows build" -ForegroundColor Cyan
Write-Host "This builds the desktop editor executable. It does not yet build exported visual novel games."

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js 22 or newer is required. Install it from https://nodejs.org/"
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "npm is required. Reinstall Node.js with npm included."
}
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    throw "Rust is required. Install it from https://rustup.rs/"
}

Set-Location $PSScriptRoot
npm install
if ($LASTEXITCODE -ne 0) { throw "npm install failed." }

npm run tauri -- build --no-bundle
if ($LASTEXITCODE -ne 0) { throw "Tauri build failed. Check the error output above." }

$exe = Join-Path $PSScriptRoot "src-tauri\target\release\vvn-studio.exe"
if (-not (Test-Path $exe)) {
    throw "Build finished but the expected executable was not found at $exe"
}

Write-Host ""
Write-Host "Build complete:" -ForegroundColor Green
Write-Host $exe -ForegroundColor Green
