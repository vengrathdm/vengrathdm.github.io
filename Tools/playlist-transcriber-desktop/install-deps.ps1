$ErrorActionPreference="Stop"
$Root=Split-Path -Parent $MyInvocation.MyCommand.Path
$Python=Join-Path $Root "python\Scripts\python.exe"
$Base=Join-Path $Root "python-base\python.exe"
$Installer=Join-Path $Root "python-installer.exe"
$Log=Join-Path $Root "desktop-install.log"
Start-Transcript -Path $Log -Append | Out-Null
try {
  if(-not(Test-Path $Python)){
    $BaseDir=Split-Path $Base
    if(-not(Test-Path $Base)){
      if(-not(Test-Path $Installer)){throw "Brak instalatora Pythona: $Installer"}
      New-Item -ItemType Directory -Force -Path $BaseDir | Out-Null
      Write-Host "Instalowanie lokalnego Pythona do: $BaseDir"
      $InstallArgs=@("/quiet","InstallAllUsers=0","TargetDir=$BaseDir","PrependPath=0","Include_test=0","Include_launcher=0","Include_pip=1")
      $InstallProcess=Start-Process -FilePath $Installer -ArgumentList $InstallArgs -Wait -PassThru
      $InstallExit=$InstallProcess.ExitCode
      if($InstallExit -notin @(0,3010)){throw "Instalator Pythona zakończył się kodem $InstallExit. Log instalatora: $Log"}
    }
    if(-not(Test-Path $Base)){
      $FoundPython=Get-ChildItem -Path $BaseDir -Filter python.exe -File -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
      if($FoundPython){$Base=$FoundPython.FullName}
    }
    if(-not(Test-Path $Base)){throw "Instalator Pythona nie utworzył python.exe. Sprawdź log instalacji: $Log"}
    Write-Host "Tworzenie środowiska aplikacji przy użyciu: $Base"
    & "$Base" -m venv (Join-Path $Root "python")
    if($LASTEXITCODE -ne 0 -or -not(Test-Path $Python)){throw "Nie udało się utworzyć środowiska Python (kod $LASTEXITCODE)."}
  }
  $Ffmpeg=Join-Path $Root "tools\ffmpeg\bin"
  if(-not(Test-Path (Join-Path $Ffmpeg "ffmpeg.exe"))){
    $zip=Join-Path $env:TEMP "vengrath-ffmpeg.zip";$tmp=Join-Path $env:TEMP "vengrath-ffmpeg"
    Invoke-WebRequest "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip" -OutFile $zip
    Expand-Archive $zip $tmp -Force
    New-Item -ItemType Directory -Force -Path $Ffmpeg | Out-Null
    $dir=Get-ChildItem $tmp -Directory | Select-Object -First 1
    Copy-Item "$($dir.FullName)\bin\*" $Ffmpeg -Recurse -Force
    Remove-Item $zip,$tmp -Recurse -Force
  }
  & $Python -m pip install --upgrade pip setuptools wheel
  if($LASTEXITCODE){throw "Aktualizacja pip nie powiodła się."}
  & $Python -m pip install torch==2.8.0 torchvision==0.23.0 torchaudio==2.8.0 --extra-index-url https://download.pytorch.org/whl/cu128
  if($LASTEXITCODE){throw "Instalacja PyTorch CUDA nie powiodła się."}
  & $Python -m pip install PySide6==6.8.2.1 whisperx==3.8.6 yt-dlp
  if($LASTEXITCODE){throw "Instalacja aplikacji nie powiodła się."}
  & $Python -c "import PySide6,torch,whisperx,yt_dlp;print('OK',torch.cuda.is_available())"
  if($LASTEXITCODE){throw "Test instalacji nie powiódł się."}
} catch { Write-Host "BLAD: $($_.Exception.Message)";Read-Host "Naciśnij Enter";exit 1 }
finally { Stop-Transcript | Out-Null }
