# VVN Studio: download, prepare, build, and launch on Windows.
# Run: powershell -ExecutionPolicy Bypass -File .\Install-and-Run-VVN.ps1

$ErrorActionPreference = "Stop"
$RepoZip = "https://codeload.github.com/vengrathdm/vengrathdm.github.io/zip/refs/heads/main"
$InstallRoot = Join-Path $env:LOCALAPPDATA "VVNStudio"
$AppDir = Join-Path $InstallRoot "app"
$TempDir = Join-Path $env:TEMP ("VVNStudio-" + [guid]::NewGuid().ToString("N"))
$ZipPath = Join-Path $TempDir "repository.zip"
$PushedLocation = $false

function Step([string]$Message) {
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}
function Refresh-Path {
    $machinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = "$machinePath;$userPath;$env:LOCALAPPDATA\Programs\nodejs;$env:APPDATA\npm;$env:USERPROFILE\.cargo\bin"
}
function Has-Command([string]$Name) {
    return [bool](Get-Command $Name -ErrorAction SilentlyContinue)
}

try {
    if ($env:OS -ne "Windows_NT") { throw "This setup script is for Windows 10 or 11." }

    Write-Host "VVN Studio setup" -ForegroundColor Magenta
    Write-Host "This script downloads the app, checks/installs build tools, builds the desktop editor, and opens it."
    Write-Host "Note: exporting authored visual novels as standalone game EXEs is not implemented yet."

    Step "Checking Windows Package Manager"
    if (-not (Has-Command "winget")) {
        throw "winget is required for automatic setup. Install 'App Installer' from the Microsoft Store, then run this script again."
    }

    Step "Checking required tools"
    Refresh-Path
    $missing = @()
    if (-not (Has-Command "node")) {
        $missing += "Node.js 22+"
    } else {
        $nodeMajor = [int](node -p "process.versions.node.split('.')[0]")
        if ($nodeMajor -lt 22) { $missing += "Node.js 22+" }
    }
    if (-not (Has-Command "npm")) { $missing += "npm" }
    if (-not (Has-Command "cargo")) { $missing += "Rust" }
    if (-not (Has-Command "cl.exe")) { $missing += "Microsoft C++ Build Tools" }

    if ($missing.Count -gt 0) {
        Write-Host "Missing: $($missing -join ', ')" -ForegroundColor Yellow
        Write-Host "Installing C++ Build Tools can require several GB of downloads."
        $answer = Read-Host "Install missing tools automatically using winget? (Y/N)"
        if ($answer -notmatch '^(Y|YES)$') {
            throw "Install the missing tools manually, then run this script again."
        }

        if ($missing -contains "Node.js 22+") {
            winget install --id OpenJS.NodeJS.LTS --exact --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { throw "Node.js installation failed." }
        }
        if ($missing -contains "Rust") {
            winget install --id Rustlang.Rustup --exact --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { throw "Rust installation failed." }
        }
        if ($missing -contains "Microsoft C++ Build Tools") {
            winget install --id Microsoft.VisualStudio.2022.BuildTools --exact --override "--wait --passive --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended" --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { throw "Microsoft C++ Build Tools installation failed." }
        }

        Refresh-Path
    }

    if (-not (Has-Command "node")) { throw "Node.js is not available. Close PowerShell, open it again, and rerun this script." }
    if (-not (Has-Command "npm")) { throw "npm is not available. Reinstall Node.js or reopen PowerShell." }
    if (-not (Has-Command "cargo")) { throw "Rust is not available. Close PowerShell, open it again, and rerun this script." }
    $nodeMajor = [int](node -p "process.versions.node.split('.')[0]")
    if ($nodeMajor -lt 22) { throw "Node.js 22 or newer is required. Detected $(node --version)." }

    if (Has-Command "rustup") {
        rustup default stable
        if ($LASTEXITCODE -ne 0) { throw "Could not configure the Rust stable toolchain." }
    }

    if (-not (Has-Command "cl.exe")) {
        throw "C++ tools were installed or detected, but cl.exe is not on this shell's PATH. Open 'Developer PowerShell for VS 2022' from the Start menu and run this script again."
    }

    Step "Downloading VVN Studio source"
    New-Item -ItemType Directory -Force -Path $TempDir | Out-Null
    Invoke-WebRequest -Uri $RepoZip -OutFile $ZipPath
    $ExtractDir = Join-Path $TempDir "extract"
    Expand-Archive -LiteralPath $ZipPath -DestinationPath $ExtractDir -Force
    $RepoDir = Get-ChildItem -LiteralPath $ExtractDir -Directory | Select-Object -First 1
    $SourceApp = Join-Path $RepoDir.FullName "VVN\app"
    if (-not (Test-Path (Join-Path $SourceApp "package.json"))) {
        throw "The downloaded repository did not contain VVN\app\package.json."
    }

    if (Test-Path $AppDir) { Remove-Item -LiteralPath $AppDir -Recurse -Force }
    New-Item -ItemType Directory -Force -Path $InstallRoot | Out-Null
    Copy-Item -LiteralPath $SourceApp -Destination $AppDir -Recurse
    Write-Host "Application source copied to $AppDir"

    Step "Installing JavaScript dependencies"
    Push-Location $AppDir
    $PushedLocation = $true
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed." }

    Step "Building the Windows desktop application"
    npm run tauri -- build --no-bundle
    if ($LASTEXITCODE -ne 0) { throw "The Tauri build failed. Read the error output above." }

    $ExePath = Join-Path $AppDir "src-tauri\target\release\vvn-studio.exe"
    if (-not (Test-Path $ExePath)) {
        throw "Build finished, but the expected executable was not found: $ExePath"
    }

    Step "Launching VVN Studio"
    Start-Process -FilePath $ExePath -WorkingDirectory (Split-Path $ExePath)
    Write-Host ""
    Write-Host "VVN Studio was built and launched." -ForegroundColor Green
    Write-Host "Executable: $ExePath"
    Write-Host "Application folder: $AppDir"
    Write-Host "Run this script again later to download and rebuild the latest version."
}
catch {
    Write-Host ""
    Write-Host "SETUP FAILED: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Correct the issue above and run the script again."
    exit 1
}
finally {
    if ($PushedLocation) { Pop-Location }
    if (Test-Path $TempDir) {
        Remove-Item -LiteralPath $TempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
