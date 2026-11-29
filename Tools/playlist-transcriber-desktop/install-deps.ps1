$ErrorActionPreference="Stop"
$Root=Split-Path -Parent $MyInvocation.MyCommand.Path
$Python=Join-Path $Root "python\Scripts\python.exe"
$Base=Join-Path $Root "python-base\python.exe"
$Installer=Join-Path $Root "python-installer.exe"
$Log=Join-Path $Root "desktop-install.log"
$PythonInstallLog=Join-Path $Root "python-installer.log"
Start-Transcript -Path $Log -Append | Out-Null
function Test-PythonCandidate([string]$Path) {
  if(-not $Path -or -not(Test-Path -LiteralPath $Path -PathType Leaf)){return $false}
  try {
    $resolved=(Resolve-Path -LiteralPath $Path -ErrorAction Stop).Path
    if($resolved -match '\\Microsoft\\WindowsApps\\'){return $false}
    $v=& $resolved -c "import sys;print('%d.%d|%s'%(sys.version_info[0],sys.version_info[1],sys.executable))" 2>$null
    if($LASTEXITCODE -ne 0 -or -not $v){return $false}
    $parts=$v.Trim().Split('|')
    if($parts.Count -lt 3){return $false}
    $major=[int]$parts[0];$minor=[int]$parts[1]
    if($major -ne 3 -or $minor -lt 10 -or $minor -gt 13){return $false}
    if($parts[2] -match '\\Microsoft\\WindowsApps\\'){return $false}
    return $true
  } catch {return $false}
}
function Find-Python {
  $candidates=New-Object System.Collections.Generic.List[string]
  $cmd=Get-Command python.exe -ErrorAction SilentlyContinue
  if($cmd){$candidates.Add($cmd.Source)}
  $py=Get-Command py.exe -ErrorAction SilentlyContinue
  if($py){
    $found=& $py.Source -0p 2>$null
    foreach($line in $found){
      if($line -match '([A-Za-z]:\\.*?python\.exe)\s*$'){$candidates.Add($Matches[1])}
    }
  }
  $regRoots=@(
    "HKCU:\Software\Python\PythonCore",
    "HKLM:\Software\Python\PythonCore",
    "HKLM:\Software\WOW6432Node\Python\PythonCore"
  )
  foreach($rk in $regRoots){
    if(Test-Path $rk){
      Get-ChildItem $rk -ErrorAction SilentlyContinue | ForEach-Object {
        $ip=Join-Path $_.PSPath "InstallPath"
        if(Test-Path $ip){
          $v=(Get-ItemProperty $ip -ErrorAction SilentlyContinue).'(default)'
          if($v){$candidates.Add((Join-Path $v "python.exe"))}
          $exe=(Get-ItemProperty $ip -ErrorAction SilentlyContinue).ExecutablePath
          if($exe){$candidates.Add($exe)}
        }
      }
    }
  }
  $common=@("$env:LOCALAPPDATA\Programs\Python","$env:ProgramFiles\Python","$env:ProgramFiles\Python311","$env:ProgramFiles\Python312","$env:ProgramFiles\Python313")
  foreach($dir in $common){
    if(Test-Path $dir){
      Get-ChildItem $dir -Filter python.exe -File -Recurse -ErrorAction SilentlyContinue | ForEach-Object {$candidates.Add($_.FullName)}
    }
  }
  foreach($candidate in ($candidates | Select-Object -Unique)){
    if(Test-PythonCandidate $candidate){return $candidate}
  }
  return $null
}
try {
  if(-not(Test-Path $Python)){
    $Found=Find-Python
    if($Found){
      $Base=$Found
      Write-Host "Wykryto kompatybilny Python: $Base"
    } elseif(-not(Test-Path $Base)){
      if(-not(Test-Path $Installer)){throw "Brak instalatora Pythona: $Installer"}
      $BaseDir=Split-Path $Base
      New-Item -ItemType Directory -Force -Path $BaseDir | Out-Null
      Write-Host "Nie znaleziono kompatybilnego Pythona. Instalowanie lokalnej kopii do: $BaseDir"
      $InstallArgs=@("/quiet","InstallAllUsers=0","TargetDir=$BaseDir","PrependPath=0","Include_test=0","Include_launcher=0","Include_pip=1","/log","$PythonInstallLog")
      $InstallProcess=Start-Process -FilePath $Installer -ArgumentList $InstallArgs -Wait -PassThru
      $InstallExit=$InstallProcess.ExitCode
      if($InstallExit -notin @(0,3010)){
        $detail=""
        if(Test-Path $PythonInstallLog){$detail=(Get-Content $PythonInstallLog -Tail 20) -join " "}
        throw "Instalator Pythona zakończył się kodem $InstallExit. Szczegóły: $detail"
      }
    }
    if(-not(Test-Path $Base)){
      $FoundPython=Get-ChildItem -Path (Split-Path $Base) -Filter python.exe -File -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
      if($FoundPython){$Base=$FoundPython.FullName}
    }
    if(-not(Test-PythonCandidate $Base)){
      $Found=Find-Python
      if($Found){$Base=$Found}
    }
    if(-not(Test-PythonCandidate $Base)){throw "Nie znaleziono działającego Pythona 3.10–3.13. Log instalatora: $PythonInstallLog"}
    Write-Host "Tworzenie odizolowanego środowiska aplikacji przy użyciu: $Base"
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
