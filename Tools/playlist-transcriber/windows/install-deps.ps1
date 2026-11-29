$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$PythonDir = Join-Path $Root "python"
$Python = Join-Path $PythonDir "Scripts\python.exe"
$PythonBaseDir = Join-Path $Root "python-base"
$PythonBase = Join-Path $PythonBaseDir "python.exe"
$PythonInstaller = Join-Path $Root "python-installer.exe"
$Log = Join-Path $Root "installation.log"
Start-Transcript -Path $Log -Append | Out-Null
try {
    # Zatrzymaj poprzedni lokalny silnik przed aktualizacją.
    # Inaczej stary pythonw.exe nadal nasłuchuje na 127.0.0.1:8765,
    # a nowy proces nie może zająć portu — przeglądarka trafia do starego kodu.
    try {
        $Listeners = Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue
        foreach ($Listener in $Listeners) {
            $OwnerPid = [int]$Listener.OwningProcess
            if ($OwnerPid -gt 0 -and $OwnerPid -ne $PID) {
                Write-Host "Zatrzymywanie poprzedniego silnika Vengrath (PID $OwnerPid)..."
                Stop-Process -Id $OwnerPid -Force -ErrorAction SilentlyContinue
            }
        }
    } catch {
        Write-Host "Nie udalo sie automatycznie sprawdzic portu 8765: $($_.Exception.Message)"
    }
    if (-not (Test-Path $Python)) {
        $BasePython = $null
        $PyLauncher = Get-Command py.exe -ErrorAction SilentlyContinue
        if ($PyLauncher) {
            $Candidate = & $PyLauncher.Source -3.11 -c "import sys; print(sys.executable)" 2>$null
            if ($LASTEXITCODE -eq 0 -and $Candidate -and (Test-Path $Candidate.Trim())) { $BasePython = $Candidate.Trim() }
        }
        if (-not $BasePython) {
            $Candidates = @(
                "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe",
                "$env:ProgramFiles\Python311\python.exe",
                "$env:ProgramFiles(x86)\Python311-32\python.exe"
            )
            foreach ($Candidate in $Candidates) { if (Test-Path $Candidate) { $BasePython = $Candidate; break } }
        }
        if (-not $BasePython) {
            if (-not (Test-Path $PythonInstaller)) { throw "Nie znaleziono Pythona 3.11 ani instalatora: $PythonInstaller" }
            Write-Host "Nie znaleziono Pythona 3.11. Instalowanie wersji lokalnej..."
            New-Item -ItemType Directory -Force -Path $PythonBaseDir | Out-Null
            $Args = '/quiet InstallAllUsers=0 TargetDir="' + $PythonBaseDir + '" PrependPath=0 Include_test=0 Include_launcher=0 Include_pip=1'
            $Proc = Start-Process -FilePath $PythonInstaller -ArgumentList $Args -Wait -PassThru
            Write-Host "Kod zakonczenia instalatora Pythona: $($Proc.ExitCode)"
            if (($Proc.ExitCode -ne 0) -and ($Proc.ExitCode -ne 3010)) { throw "Instalator Pythona zakonczyl sie kodem $($Proc.ExitCode)." }
            if (Test-Path $PythonBase) { $BasePython = $PythonBase }
            else {
                $Found = Get-ChildItem $PythonBaseDir -Filter python.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
                if ($Found) { $BasePython = $Found.FullName }
            }
            if (-not $BasePython) { throw "Instalator zwrocil sukces, ale nie znaleziono python.exe w $PythonBaseDir. Sprawdz log instalatora Pythona." }
        }
        Write-Host "Uzywany interpreter bazowy: $BasePython"
        # Sprawdzamy interpreter i jego modul venv przed tworzeniem srodowiska.
        $BaseCheck = & $BasePython -c "import sys, venv; print(sys.version); print(venv.__file__)" 2>&1
        if ($LASTEXITCODE -ne 0) { throw "Interpreter bazowy nie ma sprawnego modulu venv: $($BaseCheck -join ' ')" }
        # Usuwamy ewentualne pozostalosci po poprzedniej, nieudanej probie instalacji.
        if (Test-Path $PythonDir) { Remove-Item $PythonDir -Recurse -Force }
        New-Item -ItemType Directory -Force -Path $PythonDir | Out-Null
        $VenvLog = Join-Path $Root "venv-creation.log"
        Write-Host "Tworzenie srodowiska wirtualnego. Szczegoly: $VenvLog"
        $VenvOutput = & $BasePython -m venv $PythonDir 2>&1
        $VenvExit = $LASTEXITCODE
        $VenvOutput | Tee-Object -FilePath $VenvLog
        if ($VenvExit -ne 0 -or -not (Test-Path $Python)) {
            throw "Nie udalo sie utworzyc izolowanego srodowiska Python (kod $VenvExit). Szczegoly: $VenvLog. Wyjscie: $($VenvOutput -join ' ')"
        }
    }
    $SystemFfmpeg = Get-Command ffmpeg.exe -ErrorAction SilentlyContinue
    if ($SystemFfmpeg) { Write-Host "Wykryto FFmpeg: $($SystemFfmpeg.Source). Pomijam pobieranie." } else {
    Write-Host "Nie wykryto FFmpeg. Pobieranie wersji lokalnej..."
    $FfmpegRoot = Join-Path $Root "tools\ffmpeg"
    $FfmpegBin = Join-Path $FfmpegRoot "bin"
    $TempZip = Join-Path $env:TEMP "vengrath-ffmpeg.zip"
    $TempExtract = Join-Path $env:TEMP "vengrath-ffmpeg-extract"
    New-Item -ItemType Directory -Force -Path $FfmpegBin | Out-Null
    Invoke-WebRequest -Uri "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip" -OutFile $TempZip
    if (Test-Path $TempExtract) { Remove-Item $TempExtract -Recurse -Force }
    Expand-Archive -Path $TempZip -DestinationPath $TempExtract -Force
    $FfmpegArchive = Get-ChildItem $TempExtract -Directory | Select-Object -First 1
    if (-not $FfmpegArchive) { throw "Nie udało się rozpakować FFmpeg." }
    Copy-Item "$($FfmpegArchive.FullName)\bin\*" $FfmpegBin -Recurse -Force
    Get-ChildItem $FfmpegArchive.FullName -Filter "LICENSE*" -File | Copy-Item -Destination $FfmpegRoot -Force
    Remove-Item $TempZip,$TempExtract -Recurse -Force
    }
    Write-Host "Aktualizacja narzędzi instalacyjnych..."
    & $Python -m pip install --upgrade pip setuptools wheel
    if ($LASTEXITCODE -ne 0) { throw "Nie udało się zaktualizować pip." }
    Write-Host "Instalowanie PyTorch z obsługą CUDA 12.8..."
    & $Python -m pip install torch==2.8.0 torchvision==0.23.0 torchaudio==2.8.0 --extra-index-url https://download.pytorch.org/whl/cu128
    if ($LASTEXITCODE -ne 0) { throw "Instalacja PyTorch CUDA nie powiodła się." }
    Write-Host "Instalowanie WhisperX i yt-dlp..."
    & $Python -m pip install whisperx==3.8.6 yt-dlp
    if ($LASTEXITCODE -ne 0) { throw "Instalacja WhisperX/yt-dlp nie powiodła się." }
    Write-Host "Sprawdzanie instalacji..."
    & $Python -c "import torch, whisperx, yt_dlp; print('Torch:',torch.__version__,'CUDA:',torch.cuda.is_available()); print('GPU:',torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'brak - tryb CPU')"
    if ($LASTEXITCODE -ne 0) { throw "Test instalacji nie powiódł się." }
    Write-Host "Instalacja zakończona."
} catch {
    Write-Host ""
    Write-Host "BLAD INSTALACJI: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Dziennik: $Log"
    Write-Host "Okno pozostanie otwarte. Skopiuj tresc bledu lub nacisnij Enter, aby zamknac."
    Read-Host
    exit 1
} finally {
    Stop-Transcript | Out-Null
}
