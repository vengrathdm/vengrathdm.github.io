#define AppName "Vengrath Transkrybent Playlist"
#define AppVersion "0.1.0"
#define AppPublisher "Vengrath"
[Setup]
AppId={{B1E2D9A6-4D9C-4F85-9D22-7BFC6F50A18D}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher={#AppPublisher}
DefaultDirName={localappdata}\Programs\VengrathTranscriber
DefaultGroupName=Vengrath Transkrybent Playlist
DisableProgramGroupPage=yes
OutputDir=output
OutputBaseFilename=Vengrath-Transkrybent-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest
ArchitecturesInstallIn64BitMode=x64
SetupLogging=yes
[Files]
Source: "payload\python-installer.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall
Source: "payload\ffmpeg\*"; DestDir: "{app}\tools\ffmpeg"; Flags: recursesubdirs createallsubdirs
Source: "engine.py"; DestDir: "{app}"
Source: "install-deps.ps1"; DestDir: "{app}"
[Run]
Filename: "{tmp}\python-installer.exe"; Parameters: "/quiet InstallAllUsers=0 TargetDir=""{app}\python"" PrependPath=0 Include_test=0 Include_launcher=0 Include_pip=1"; StatusMsg: "Instalowanie Pythona..."; Flags: waituntilterminated
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\install-deps.ps1"""; StatusMsg: "Instalowanie WhisperX, PyTorch CUDA i pozostałych składników (może potrwać kilkanaście minut)..."; Flags: waituntilterminated
Filename: "{app}\python\pythonw.exe"; Parameters: """{app}\engine.py"""; WorkingDir: "{app}"; Description: "Uruchom lokalny silnik Vengrath"; Flags: postinstall nowait skipifsilent
[Icons]
Name: "{userstartup}\Vengrath Transkrybent Playlist"; Filename: "{app}\python\pythonw.exe"; Parameters: """{app}\engine.py"""; WorkingDir: "{app}"
[UninstallRun]
Filename: "taskkill.exe"; Parameters: "/IM pythonw.exe /F"; Flags: runhidden
