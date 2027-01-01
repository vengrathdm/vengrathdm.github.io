$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Venv = Join-Path $Root "python"
$Python = Join-Path $Venv "Scripts\python.exe"
$BasePython = Join-Path $Root "python-base\python.exe"
$PythonInstaller = Join-Path $Root "python-installer.exe"
$Log = Join-Path $Root "desktop-install.log"
$PythonInstallLog = Join-Path $Root "python-installer.log"
$FfmpegPathFile = Join-Path $Root "ffmpeg-path.txt"

Start-Transcript -Path $Log -Append | Out-Null

function Write-Step([string]$Message) {
    Write-Host ""
    Write-Host ("[{0}] {1}" -f (Get-Date -Format "HH:mm:ss"), $Message) -ForegroundColor Cyan
}
function Write-Ok([string]$Message) {
    Write-Host ("  OK  {0}" -f $Message) -ForegroundColor Green
}
function Write-Warn([string]$Message) {
    Write-Host ("  INFO  {0}" -f $Message) -ForegroundColor Yellow
}
function Test-Python([string]$Path) {
    if ([string]::IsNullOrWhiteSpace($Path) -or -not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $false }
    try {
        $Resolved = (Resolve-Path -LiteralPath $Path -ErrorAction Stop).Path
        if ($Resolved -match '\\Microsoft\\WindowsApps\\') { return $false }
        $Info = & $Resolved -c "import sys; print('%d|%d|%s' % (sys.version_info[0], sys.version_info[1], sys.executable))" 2>$null
        if ($LASTEXITCODE -ne 0 -or -not $Info) { return $false }
        $Parts = $Info.Trim().Split('|')
        if ($Parts.Count -lt 3) { return $false }
        $Major = [int]$Parts[0]
        $Minor = [int]$Parts[1]
        if ($Major -ne 3 -or $Minor -lt 10 -or $Minor -gt 13) { return $false }
        if ($Parts[2] -match '\\Microsoft\\WindowsApps\\') { return $false }
        return $true
    } catch { return $false }
}
function Find-Python {
    $Candidates = New-Object System.Collections.Generic.List[string]
    $Command = Get-Command python.exe -ErrorAction SilentlyContinue
    if ($Command -and $Command.Source) { $Candidates.Add($Command.Source) }

    $Launcher = Get-Command py.exe -ErrorAction SilentlyContinue
    if ($Launcher -and $Launcher.Source) {
        $LauncherOutput = & $Launcher.Source -0p 2>$null
        foreach ($Line in $LauncherOutput) {
            if ($Line -match '([A-Za-z]:\\.*?python\.exe)\s*$') { $Candidates.Add($Matches[1]) }
        }
    }

    $RegistryRoots = @(
        "HKCU:\Software\Python\PythonCore",
        "HKLM:\Software\Python\PythonCore",
        "HKLM:\Software\WOW6432Node\Python\PythonCore"
    )
    foreach ($RegistryRoot in $RegistryRoots) {
        if (Test-Path $RegistryRoot) {
            Get-ChildItem $RegistryRoot -ErrorAction SilentlyContinue | ForEach-Object {
                $InstallKey = Join-Path $_.PSPath "InstallPath"
                if (Test-Path $InstallKey) {
                    $Properties = Get-ItemProperty $InstallKey -ErrorAction SilentlyContinue
                    $DefaultPath = $Properties.'(default)'
                    if ($DefaultPath) { $Candidates.Add((Join-Path $DefaultPath "python.exe")) }
                    if ($Properties.ExecutablePath) { $Candidates.Add($Properties.ExecutablePath) }
                }
            }
        }
    }

    $SearchRoots = @(
        "$env:LOCALAPPDATA\Programs\Python",
        "$env:ProgramFiles\Python",
        "$env:ProgramFiles\Python311",
        "$env:ProgramFiles\Python312",
        "$env:ProgramFiles\Python313"
    )
    foreach ($SearchRoot in $SearchRoots) {
        if (Test-Path $SearchRoot) {
            Get-ChildItem $SearchRoot -Filter python.exe -File -Recurse -ErrorAction SilentlyContinue |
                ForEach-Object { $Candidates.Add($_.FullName) }
        }
    }

    foreach ($Candidate in ($Candidates | Select-Object -Unique)) {
        if (Test-Python $Candidate) { return $Candidate }
    }
    return $null
}
function Test-Module([string]$ModuleName) {
    # Nie uruchamiamy Pythona bezpośrednio przez operator &, ponieważ stderr
    # procesu natywnego może zostać potraktowany przez PowerShell 5.1 jako wyjątek
    # przy $ErrorActionPreference = Stop. Brak modułu jest normalnym wynikiem testu.
    $SafeName = $ModuleName -replace '[^A-Za-z0-9_.]', ''
    if ($SafeName -ne $ModuleName -or [string]::IsNullOrWhiteSpace($SafeName)) {
        throw "Nieprawidłowa nazwa modułu do sprawdzenia: $ModuleName"
    }
    $OutFile = Join-Path $env:TEMP ("vengrath-module-" + $SafeName + "-out.txt")
    $ErrFile = Join-Path $env:TEMP ("vengrath-module-" + $SafeName + "-err.txt")
    Remove-Item $OutFile, $ErrFile -Force -ErrorAction SilentlyContinue
    $Code = "import " + $SafeName
    $Argument = '"' + $Code + '"'
    $Process = Start-Process -FilePath $Python -ArgumentList @("-c", $Argument) -NoNewWindow -Wait -PassThru -RedirectStandardOutput $OutFile -RedirectStandardError $ErrFile
    return ($Process.ExitCode -eq 0)
}
function Find-Ffmpeg {
    $Command = Get-Command ffmpeg.exe -ErrorAction SilentlyContinue
    if (-not $Command) { $Command = Get-Command ffmpeg -ErrorAction SilentlyContinue }
    if ($Command -and $Command.Source) { return (Split-Path -Parent $Command.Source) }

    $Roots = @(
        "$env:ProgramFiles\ffmpeg\bin",
        "$env:ProgramFiles\FFmpeg\bin",
        "$env:LOCALAPPDATA\Programs\ffmpeg\bin",
        "$env:LOCALAPPDATA\Programs\FFmpeg\bin",
        "C:\ffmpeg\bin",
        "C:\tools\ffmpeg\bin",
        "$env:ChocolateyInstall\bin"
    )
    foreach ($RootPath in $Roots) {
        $Exe = Join-Path $RootPath "ffmpeg.exe"
        if (Test-Path $Exe) {
            try {
                & $Exe -version 2>$null | Out-Null
                if ($LASTEXITCODE -eq 0) { return $RootPath }
            } catch {}
        }
    }
    return $null
}

try {
    Write-Step "Kontrola istniejących instalacji. Nie zmieniamy globalnego Pythona ani systemowych bibliotek."
    if (Test-Path $Python) {
        Write-Warn "Znaleziono środowisko aplikacji: $Venv"
        $VenvConfig = Join-Path $Venv "pyvenv.cfg"
        $NeedsRebuild = $false
        if (-not (Test-Path $VenvConfig)) { $NeedsRebuild = $true }
        elseif ((Get-Content $VenvConfig -Raw) -notmatch '(?im)^include-system-site-packages\s*=\s*true\s*$') { $NeedsRebuild = $true }
        if (-not (Test-Python $Python)) { $NeedsRebuild = $true }
        if ($NeedsRebuild) {
            Write-Warn "Dotychczasowe środowisko nie udostępnia bibliotek z istniejącego Pythona albo jest niekompletne. Zostanie odtworzone. Nie usuwamy żadnej globalnej instalacji."
            if (Test-Path $Venv) { Remove-Item $Venv -Recurse -Force }
        }
    }

    if (-not (Test-Path $Python)) {
        Write-Step "Wyszukiwanie Pythona 3.10–3.13 w PATH, launcherze py, rejestrze Windows i typowych katalogach."
        $Base = Find-Python
        if ($Base) {
            Write-Ok "Znaleziono działający interpreter: $Base"
        } else {
            Write-Warn "Nie znaleziono kompatybilnego interpretera. Zainstalowana zostanie prywatna kopia tylko dla tej aplikacji."
            if (-not (Test-Path $PythonInstaller)) { throw "Brak dołączonego instalatora Pythona: $PythonInstaller" }
            $BaseDir = Split-Path $BasePython
            New-Item -ItemType Directory -Force -Path $BaseDir | Out-Null
            Write-Step "Instalowanie Pythona 3.11 do katalogu aplikacji: $BaseDir"
            Write-Host "To jest jedyny etap, który instaluje sam interpreter. Nie zmienia PATH ani globalnego Pythona."
            $InstallArgs = @("/quiet", "InstallAllUsers=0", "TargetDir=$BaseDir", "PrependPath=0", "Include_test=0", "Include_launcher=0", "Include_pip=1", "/log", "$PythonInstallLog")
            $InstallProcess = Start-Process -FilePath $PythonInstaller -ArgumentList $InstallArgs -Wait -PassThru
            if ($InstallProcess.ExitCode -notin @(0, 3010)) {
                throw "Instalator Pythona zakończył się kodem $($InstallProcess.ExitCode). Szczegóły: $PythonInstallLog"
            }
            $Base = $BasePython
            if (-not (Test-Python $Base)) {
                $Base = Get-ChildItem $BaseDir -Filter python.exe -File -Recurse -ErrorAction SilentlyContinue |
                    Select-Object -First 1 -ExpandProperty FullName
            }
            if (-not (Test-Python $Base)) { throw "Instalator nie utworzył działającego Pythona. Zobacz: $PythonInstallLog" }
            Write-Ok "Prywatny Python został zainstalowany i uruchamia się poprawnie."
        }

        Write-Step "Tworzenie odizolowanego środowiska aplikacji z dostępem do już zainstalowanych pakietów."
        Write-Host "Opcja --system-site-packages pozwala użyć PyTorch/WhisperX/FFmpeg-related Python packages, jeśli są już w wykrytym Pythonie."
        & $Base -m venv --system-site-packages $Venv
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path $Python)) { throw "Nie udało się utworzyć środowiska aplikacji (kod $LASTEXITCODE)." }
        Write-Ok "Środowisko aplikacji gotowe: $Venv"
    }

    Write-Step "Sprawdzanie FFmpeg. Najpierw używana jest instalacja użytkownika."
    $FfmpegDir = Find-Ffmpeg
    $BundledFfmpeg = Join-Path $Root "tools\ffmpeg\bin"
    if (Test-Path (Join-Path $BundledFfmpeg "ffmpeg.exe")) {
        $FfmpegDir = $BundledFfmpeg
        Write-Ok "Znaleziono FFmpeg dołączony do aplikacji."
    } elseif ($FfmpegDir) {
        Write-Ok "Znaleziono istniejący FFmpeg: $(Join-Path $FfmpegDir 'ffmpeg.exe')"
    } else {
        Write-Warn "Nie znaleziono FFmpeg w PATH ani typowych katalogach."
        Write-Host "Pobieranie prywatnej kopii FFmpeg. Nie nadpisze to systemowej instalacji."
        $Zip = Join-Path $env:TEMP "vengrath-ffmpeg.zip"
        $TempDir = Join-Path $env:TEMP "vengrath-ffmpeg"
        if (Test-Path $TempDir) { Remove-Item $TempDir -Recurse -Force }
        Invoke-WebRequest -UseBasicParsing "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip" -OutFile $Zip
        Expand-Archive $Zip $TempDir -Force
        New-Item -ItemType Directory -Force -Path $BundledFfmpeg | Out-Null
        $Extracted = Get-ChildItem $TempDir -Directory | Select-Object -First 1
        Copy-Item (Join-Path $Extracted.FullName "bin\*") $BundledFfmpeg -Recurse -Force
        Remove-Item $Zip, $TempDir -Recurse -Force
        $FfmpegDir = $BundledFfmpeg
        Write-Ok "Prywatny FFmpeg został pobrany."
    }
    Set-Content -Path $FfmpegPathFile -Value $FfmpegDir -Encoding UTF8
    Write-Host "Ścieżka FFmpeg zapisana dla aplikacji: $FfmpegDir"

    Write-Step "Kontrola PyTorch i CUDA w środowisku aplikacji."
    # Start-Process oddziela stderr procesu natywnego od mechanizmu błędów PowerShell 5.1.
    # Dzięki temu brak torch lub błąd DLL nie przerywa instalatora przed pokazaniem pełnego tracebacka.
    $TorchStdout = Join-Path $env:TEMP "vengrath-torch-probe-out.txt"
    $TorchStderr = Join-Path $env:TEMP "vengrath-torch-probe-err.txt"
    Remove-Item $TorchStdout, $TorchStderr -Force -ErrorAction SilentlyContinue
    $TorchCode = "import torch; print('TORCH_OK|%s|%s' % (torch.__version__, torch.cuda.is_available()))"
    # Start-Process w Windows PowerShell 5.1 skleja elementy ArgumentList spacjami;
    # kod Pythona musi być przekazany jako jeden jawnie ujęty w cudzysłów argument.
    $TorchArgument = '"' + $TorchCode + '"'
    $TorchProcess = Start-Process -FilePath $Python -ArgumentList @("-c", $TorchArgument) -NoNewWindow -Wait -PassThru -RedirectStandardOutput $TorchStdout -RedirectStandardError $TorchStderr
    $TorchOutText = if (Test-Path $TorchStdout) { Get-Content $TorchStdout -Raw } else { "" }
    $TorchErrText = if (Test-Path $TorchStderr) { Get-Content $TorchStderr -Raw } else { "" }
    $TorchProbe = ($TorchOutText + [Environment]::NewLine + $TorchErrText).Trim()
    $TorchWorks = ($TorchProcess.ExitCode -eq 0 -and $TorchOutText -match 'TORCH_OK')
    $CudaWorks = ($TorchWorks -and $TorchOutText -match 'TORCH_OK\|[^|]+\|True')
    if ($CudaWorks) {
        Write-Ok "PyTorch $($TorchOutText.Trim()) — CUDA jest dostępna. Pomijam pobieranie PyTorch."
    } elseif ($TorchWorks) {
        $NvidiaSmi = Get-Command nvidia-smi.exe -ErrorAction SilentlyContinue
        if (-not $NvidiaSmi) { $NvidiaSmi = Get-Command nvidia-smi -ErrorAction SilentlyContinue }
        if ($NvidiaSmi) {
            Write-Warn "Wykryto sterownik NVIDIA, ale obecny PyTorch nie udostępnia CUDA."
            Write-Host "Instaluję wariant PyTorch CUDA wyłącznie w środowisku aplikacji, aby nie nadpisywać pakietów globalnych."
            & $Python -m pip install torch==2.8.0 torchvision==0.23.0 torchaudio==2.8.0 --extra-index-url https://download.pytorch.org/whl/cu128
            if ($LASTEXITCODE -ne 0) { throw "Instalacja PyTorch CUDA nie powiodła się." }
        } else {
            Write-Warn "PyTorch jest dostępny, ale CUDA nie. Nie wykryto polecenia nvidia-smi, więc pozostawiam istniejący PyTorch i tryb CPU."
        }
    } else {
        Write-Warn "Test importu PyTorch nie powiódł się (kod procesu: $($TorchProcess.ExitCode))."
        if ($TorchProbe) {
            Write-Host "Szczegóły testu PyTorch:"
            Write-Host $TorchProbe
            # Transcript zapisuje ten sam komunikat; nie otwieramy ponownie pliku logu, który jest zablokowany przez Start-Transcript.
        }
        Write-Warn "Instaluję PyTorch CUDA wyłącznie w środowisku aplikacji, nie w globalnym Pythonie."
        & $Python -m pip install torch==2.8.0 torchvision==0.23.0 torchaudio==2.8.0 --extra-index-url https://download.pytorch.org/whl/cu128
        if ($LASTEXITCODE -ne 0) { throw "Instalacja PyTorch CUDA nie powiodła się." }
    }

    Write-Step "Sprawdzanie bibliotek aplikacji. Instalowane będą wyłącznie brakujące moduły."
    $Missing = @()
    if (-not (Test-Module "PySide6")) { $Missing += "PySide6==6.8.2.1" } else { Write-Ok "PySide6 już dostępny." }
    if (-not (Test-Module "whisperx")) { $Missing += "whisperx==3.8.6" } else { Write-Ok "WhisperX już dostępny." }
    if (-not (Test-Module "yt_dlp")) { $Missing += "yt-dlp" } else { Write-Ok "yt-dlp już dostępny." }
    if ($Missing.Count -gt 0) {
        Write-Step "Instalowanie brakujących bibliotek: $($Missing -join ', ')"
        Write-Host "Pip działa wewnątrz: $Venv. Nie modyfikuje globalnego środowiska Pythona."
        & $Python -m pip install @Missing
        if ($LASTEXITCODE -ne 0) { throw "Instalacja brakujących bibliotek nie powiodła się." }
    } else {
        Write-Ok "Wszystkie wymagane biblioteki są już dostępne. Pomijam pip install."
    }

    Write-Step "Końcowy test środowiska, WhisperX, GUI, yt-dlp, FFmpeg i GPU."
    $FinalOut = Join-Path $env:TEMP "vengrath-final-check-out.txt"
    $FinalErr = Join-Path $env:TEMP "vengrath-final-check-err.txt"
    Remove-Item $FinalOut, $FinalErr -Force -ErrorAction SilentlyContinue
    $FinalCode = "import PySide6, torch, whisperx, yt_dlp; print('Python packages: OK'); print('PyTorch:', torch.__version__); print('CUDA available:', torch.cuda.is_available()); print('GPU:', torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU mode')"
    $FinalArgument = '"' + $FinalCode + '"'
    $FinalProcess = Start-Process -FilePath $Python -ArgumentList @("-c", $FinalArgument) -NoNewWindow -Wait -PassThru -RedirectStandardOutput $FinalOut -RedirectStandardError $FinalErr
    if (Test-Path $FinalOut) { Get-Content $FinalOut | ForEach-Object { Write-Host $_ } }
    if ($FinalProcess.ExitCode -ne 0) {
        if (Test-Path $FinalErr) { Get-Content $FinalErr | ForEach-Object { Write-Host $_ -ForegroundColor Red } }
        throw "Końcowy test bibliotek nie powiódł się (kod: $($FinalProcess.ExitCode)). Szczegóły powyżej."
    }
    & (Join-Path $FfmpegDir "ffmpeg.exe") -version
    if ($LASTEXITCODE -ne 0) { throw "FFmpeg nie przeszedł testu uruchomienia." }
    Write-Ok "Weryfikacja zakończona."
    Write-Host ""
    Write-Host "Instalacja zależności zakończona. Log: $Log" -ForegroundColor Green
    Write-Host "Log instalatora Pythona (jeśli był potrzebny): $PythonInstallLog"
} catch {
    Write-Host ""
    Write-Host ("BŁĄD: " + $_.Exception.Message) -ForegroundColor Red
    Write-Host "Instalacja została przerwana. Nie usunięto globalnego Pythona, FFmpeg ani sterowników."
    Write-Host "Log diagnostyczny: $Log"
    if (Test-Path $PythonInstallLog) { Write-Host "Log instalatora Pythona: $PythonInstallLog" }
    Read-Host "Naciśnij Enter, aby zamknąć"
    exit 1
} finally {
    Stop-Transcript | Out-Null
}
