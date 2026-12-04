# VVN Studio: download, prepare, build, and launch on Windows.
# Run from PowerShell: .\Install-and-Run-VVN.ps1

$ErrorActionPreference = "Stop"
$RepoZip = "https://codeload.github.com/vengrathdm/vengrathdm.github.io/zip/refs/heads/main"
$InstallRoot = Join-Path $env:LOCALAPPDATA "VVNStudio"
$AppDir = Join-Path $InstallRoot "app"
$TempDir = Join-Path $env:TEMP ("VVNStudio-" + [guid]::NewGuid().ToString("N"))
$ZipPath = Join-Path $TempDir "repository.zip"

function Write-Step([string]$Message) {
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}
function Refresh-Path {
    $machine = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $user = [Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = "$machine;$user"
    $env:Path += ";$env:LOCALAPPDATA\Programs\nodejs;$env:APPDATA\npm"
    $env:Path += ";$env:USERPROFILE\.cargo\bin"
}
function Require-Command([string]$Name, [string]$Help) {
    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "$Name is not available in this PowerShell session. $Help Close and reopen PowerShell after installing it, then run this script again."
    }
}
function Import-VsDevEnvironment([string]$VsDevCmd) {
    $lines = & cmd.exe /s /c "`"$VsDevCmd`" -no_logo -arch=amd64 -host_arch=amd64 && set"
    if ($LASTEXITCODE -ne 0) { throw "Could not initialize the Visual Studio C++ build environment." }
    foreach ($line in $lines) {
        if ($line -match '^([^=]+)=(.*)
try {
    Write-Host "VVN Studio setup" -ForegroundColor Magenta
    Write-Host "This script downloads the app source, checks build tools, builds the desktop editor, and opens it."
    Write-Host "The editor's separate visual-novel-to-EXE export feature is not implemented yet."

    Write-Step "Checking Windows and package manager"
    if (-not $IsWindows -and $env:OS -ne "Windows_NT") { throw "This installer is for Windows 10/11." }
    $winget = Get-Command winget -ErrorAction SilentlyContinue
    if (-not $winget) {
        throw "Windows Package Manager (winget) is required for automatic tool installation. Install 'App Installer' from Microsoft Store, then run this script again."
    }

    Write-Step "Checking required build tools"
    Refresh-Path
    $missing = @()
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $missing += "Node.js" }
    else {
        $nodeMajor = [int]((node -p "process.versions.node.split('.')[0]") -join "")
        if ($nodeMajor -lt 22) { $missing += "Node.js 22+" }
    }
    if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) { $missing += "Rust" }
    if (-not (Get-Command cl.exe -ErrorAction SilentlyContinue)) { $missing += "Microsoft C++ Build Tools" }

    if ($missing.Count -gt 0) {
        Write-Host "The following tools are missing: $($missing -join ', ')" -ForegroundColor Yellow
        Write-Host "The C++ build tools download is several GB and may take some time."
        $answer = Read-Host "Install missing tools automatically with winget? (Y/N)"
        if ($answer -notmatch '^(Y|YES)$') {
            throw "Install the missing tools and run this script again."
        }
        if ($missing -contains "Node.js" -or $missing -contains "Node.js 22+") {
            winget install --id OpenJS.NodeJS.LTS --exact --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { throw "Node.js installation failed." }
        }
        if ($missing -contains "Rust") {
            winget install --id Rustlang.Rustup --exact --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { throw "Rust installation failed." }
        }
        if ($missing -contains "Microsoft C++ Build Tools") {
            winget install --id Microsoft.VisualStudio.2022.BuildTools --exact --override "--wait --passive --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended" --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { throw "Microsoft C++ Build Tools installation failed. You can install Visual Studio Build Tools manually with the 'Desktop development with C++' workload." }
        }
        Refresh-Path
    }

    Require-Command "node" "Install Node.js 22 or newer from https://nodejs.org/."
    Require-Command "npm" "Install Node.js with npm included."
    Require-Command "cargo" "Install Rust using https://rustup.rs/."
    $nodeMajor = [int](node -p "process.versions.node.split('.')[0]")
    if ($nodeMajor -lt 22) { throw "Node.js 22 or newer is required. Detected: $(node --version)" }

    if (-not (Get-Command cl.exe -ErrorAction SilentlyContinue)) {
        $vswhere = Join-Path ${env:ProgramFiles(x86)} "Microsoft Visual Studio\Installer\vswhere.exe"
        if (Test-Path $vswhere) {
            $vsPath = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
            if ($vsPath) {
                $vcvars = Join-Path $vsPath "VC\Auxiliary\Build\vcvars64.bat"
                if (Test-Path $vcvars) {
                    Write-Host "Found Visual Studio C++ tools. If compilation cannot find cl.exe, run this script from a 'Developer PowerShell for VS 2022' window." -ForegroundColor Yellow
                }
            }
        }
        throw "The Microsoft C++ compiler (cl.exe) is not on PATH. Open 'Developer PowerShell for VS 2022' from the Start menu and run this script again. Ensure 'Desktop development with C++' is installed."
    }

    Write-Step "Downloading VVN Studio source from GitHub"
    New-Item -ItemType Directory -Force -Path $TempDir | Out-Null
    Invoke-WebRequest -Uri $RepoZip -OutFile $ZipPath
    $ExtractDir = Join-Path $TempDir "extract"
    Expand-Archive -LiteralPath $ZipPath -DestinationPath $ExtractDir -Force
    $RepoDir = Get-ChildItem -LiteralPath $ExtractDir -Directory | Select-Object -First 1
    $SourceApp = Join-Path $RepoDir.FullName "VVN\app"
    if (-not (Test-Path (Join-Path $SourceApp "package.json"))) {
        throw "The downloaded repository does not contain VVN\app\package.json."
    }
    if (Test-Path $AppDir) { Remove-Item -LiteralPath $AppDir -Recurse -Force }
    New-Item -ItemType Directory -Force -Path $InstallRoot | Out-Null
    Copy-Item -LiteralPath $SourceApp -Destination $AppDir -Recurse
    Write-Host "Source installed to $AppDir"

    Write-Step "Installing application dependencies"
    Push-Location $AppDir
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed." }

    Write-Step "Building VVN Studio for Windows"
    npm run tauri -- build --no-bundle
    if ($LASTEXITCODE -ne 0) { throw "The Tauri build failed. Review the build output above." }

    $ExePath = Join-Path $AppDir "src-tauri\target\release\vvn-studio.exe"
    if (-not (Test-Path $ExePath)) {
        throw "Build command finished, but the expected application was not found: $ExePath"
    }

    Write-Step "Launching VVN Studio"
    Start-Process -FilePath $ExePath -WorkingDirectory (Split-Path $ExePath)
    Write-Host ""
    Write-Host "VVN Studio has been built and launched." -ForegroundColor Green
    Write-Host "Executable: $ExePath"
    Write-Host "App source/build folder: $AppDir"
    Write-Host "Run this script again after a future app update to download and rebuild the latest version."
}
catch {
    Write-Host ""
    Write-Host "SETUP FAILED: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Fix the issue above, then run this script again."
    exit 1
}
finally {
    if (Get-Location | Where-Object { $_.Path -eq $AppDir }) { Pop-Location }
    if (Test-Path $TempDir) { Remove-Item -LiteralPath $TempDir -Recurse -Force -ErrorAction SilentlyContinue }
}
) {
            [Environment]::SetEnvironmentVariable($matches[1], $matches[2], "Process")
        }
    }
}
try {
    Write-Host "VVN Studio setup" -ForegroundColor Magenta
    Write-Host "This script downloads the app source, checks build tools, builds the desktop editor, and opens it."
    Write-Host "The editor's separate visual-novel-to-EXE export feature is not implemented yet."

    Write-Step "Checking Windows and package manager"
    if (-not $IsWindows -and $env:OS -ne "Windows_NT") { throw "This installer is for Windows 10/11." }
    $winget = Get-Command winget -ErrorAction SilentlyContinue
    if (-not $winget) {
        throw "Windows Package Manager (winget) is required for automatic tool installation. Install 'App Installer' from Microsoft Store, then run this script again."
    }

    Write-Step "Checking required build tools"
    Refresh-Path
    $missing = @()
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $missing += "Node.js" }
    else {
        $nodeMajor = [int]((node -p "process.versions.node.split('.')[0]") -join "")
        if ($nodeMajor -lt 22) { $missing += "Node.js 22+" }
    }
    if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) { $missing += "Rust" }
    if (-not (Get-Command cl.exe -ErrorAction SilentlyContinue)) { $missing += "Microsoft C++ Build Tools" }

    if ($missing.Count -gt 0) {
        Write-Host "The following tools are missing: $($missing -join ', ')" -ForegroundColor Yellow
        Write-Host "The C++ build tools download is several GB and may take some time."
        $answer = Read-Host "Install missing tools automatically with winget? (Y/N)"
        if ($answer -notmatch '^(Y|YES)$') {
            throw "Install the missing tools and run this script again."
        }
        if ($missing -contains "Node.js" -or $missing -contains "Node.js 22+") {
            winget install --id OpenJS.NodeJS.LTS --exact --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { throw "Node.js installation failed." }
        }
        if ($missing -contains "Rust") {
            winget install --id Rustlang.Rustup --exact --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { throw "Rust installation failed." }
        }
        if ($missing -contains "Microsoft C++ Build Tools") {
            winget install --id Microsoft.VisualStudio.2022.BuildTools --exact --override "--wait --passive --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended" --accept-package-agreements --accept-source-agreements
            if ($LASTEXITCODE -ne 0) { throw "Microsoft C++ Build Tools installation failed. You can install Visual Studio Build Tools manually with the 'Desktop development with C++' workload." }
        }
        Refresh-Path
    }

    Require-Command "node" "Install Node.js 22 or newer from https://nodejs.org/."
    Require-Command "npm" "Install Node.js with npm included."
    Require-Command "cargo" "Install Rust using https://rustup.rs/."
    $nodeMajor = [int](node -p "process.versions.node.split('.')[0]")
    if ($nodeMajor -lt 22) { throw "Node.js 22 or newer is required. Detected: $(node --version)" }

    if (-not (Get-Command cl.exe -ErrorAction SilentlyContinue)) {
        $vswhere = Join-Path ${env:ProgramFiles(x86)} "Microsoft Visual Studio\Installer\vswhere.exe"
        if (Test-Path $vswhere) {
            $vsPath = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
            if ($vsPath) {
                $vcvars = Join-Path $vsPath "VC\Auxiliary\Build\vcvars64.bat"
                if (Test-Path $vcvars) {
                    Write-Host "Found Visual Studio C++ tools. If compilation cannot find cl.exe, run this script from a 'Developer PowerShell for VS 2022' window." -ForegroundColor Yellow
                }
            }
        }
        throw "The Microsoft C++ compiler (cl.exe) is not on PATH. Open 'Developer PowerShell for VS 2022' from the Start menu and run this script again. Ensure 'Desktop development with C++' is installed."
    }

    Write-Step "Downloading VVN Studio source from GitHub"
    New-Item -ItemType Directory -Force -Path $TempDir | Out-Null
    Invoke-WebRequest -Uri $RepoZip -OutFile $ZipPath
    $ExtractDir = Join-Path $TempDir "extract"
    Expand-Archive -LiteralPath $ZipPath -DestinationPath $ExtractDir -Force
    $RepoDir = Get-ChildItem -LiteralPath $ExtractDir -Directory | Select-Object -First 1
    $SourceApp = Join-Path $RepoDir.FullName "VVN\app"
    if (-not (Test-Path (Join-Path $SourceApp "package.json"))) {
        throw "The downloaded repository does not contain VVN\app\package.json."
    }
    if (Test-Path $AppDir) { Remove-Item -LiteralPath $AppDir -Recurse -Force }
    New-Item -ItemType Directory -Force -Path $InstallRoot | Out-Null
    Copy-Item -LiteralPath $SourceApp -Destination $AppDir -Recurse
    Write-Host "Source installed to $AppDir"

    Write-Step "Installing application dependencies"
    Push-Location $AppDir
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed." }

    Write-Step "Building VVN Studio for Windows"
    npm run tauri -- build --no-bundle
    if ($LASTEXITCODE -ne 0) { throw "The Tauri build failed. Review the build output above." }

    $ExePath = Join-Path $AppDir "src-tauri\target\release\vvn-studio.exe"
    if (-not (Test-Path $ExePath)) {
        throw "Build command finished, but the expected application was not found: $ExePath"
    }

    Write-Step "Launching VVN Studio"
    Start-Process -FilePath $ExePath -WorkingDirectory (Split-Path $ExePath)
    Write-Host ""
    Write-Host "VVN Studio has been built and launched." -ForegroundColor Green
    Write-Host "Executable: $ExePath"
    Write-Host "App source/build folder: $AppDir"
    Write-Host "Run this script again after a future app update to download and rebuild the latest version."
}
catch {
    Write-Host ""
    Write-Host "SETUP FAILED: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Fix the issue above, then run this script again."
    exit 1
}
finally {
    if (Get-Location | Where-Object { $_.Path -eq $AppDir }) { Pop-Location }
    if (Test-Path $TempDir) { Remove-Item -LiteralPath $TempDir -Recurse -Force -ErrorAction SilentlyContinue }
}
