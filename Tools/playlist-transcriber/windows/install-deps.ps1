$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$PythonDir = Join-Path $Root "python"
$Python = Join-Path $PythonDir "python.exe"
$PythonInstaller = Join-Path $Root "python-installer.exe"
$Log = Join-Path $Root "installation.log"
Start-Transcript -Path $Log -Append | Out-Null
try {
    if (-not (Test-Path $Python)) {
        if (-not (Test-Path $PythonInstaller)) { throw "Nie znaleziono instalatora Pythona: $PythonInstaller" }
        Write-Host "Instalowanie lokalnego Pythona 3.11..."
        New-Item -ItemType Directory -Force -Path $PythonDir | Out-Null
        Write-Host "Plik instalatora: $PythonInstaller"
        Write-Host "Folder docelowy: $PythonDir"
        $PythonProcess = Start-Process -FilePath $PythonInstaller -ArgumentList @("/quiet", "InstallAllUsers=0", "TargetDir=`"$PythonDir`"", "PrependPath=0", "Include_test=0", "Include_launcher=0", "Include_pip=1") -Wait -PassThru
        $PythonExitCode = $PythonProcess.ExitCode
        Write-Host "Kod zakonczenia instalatora Pythona: $PythonExitCode"
        if (($PythonExitCode -ne 0) -and ($PythonExitCode -ne 3010)) { throw "Instalator Pythona zakonczyl sie kodem $PythonExitCode." }
        if (-not (Test-Path $Python)) { throw "Instalator Pythona zakonczyl prace, ale nie utworzyl pliku: $Python" }
    }
    Write-Host "Pobieranie FFmpeg..."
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
