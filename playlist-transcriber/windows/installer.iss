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
Source: "payload\python-installer.exe"; DestDir: "{app}"; DestName: "python-installer.exe"; Flags: deleteafterinstall
Source: "engine.py"; DestDir: "{app}"
Source: "install-deps.ps1"; DestDir: "{app}"
[Run]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\install-deps.ps1"""; StatusMsg: "Instalowanie WhisperX, PyTorch CUDA i pozostałych składników (może potrwać kilkanaście minut)..."; Flags: waituntilterminated
Filename: "{app}\python\Scripts\pythonw.exe"; Parameters: """{app}\engine.py"""; WorkingDir: "{app}"; Description: "Uruchom lokalny silnik Vengrath"; Flags: postinstall nowait skipifsilent; Check: FileExists(ExpandConstant('{app}\python\Scripts\pythonw.exe'))
[Icons]
Name: "{userstartup}\Vengrath Transkrybent Playlist"; Filename: "{app}\python\Scripts\pythonw.exe"; Parameters: """{app}\engine.py"""; WorkingDir: "{app}"; Check: FileExists(ExpandConstant('{app}\python\Scripts\pythonw.exe'))
