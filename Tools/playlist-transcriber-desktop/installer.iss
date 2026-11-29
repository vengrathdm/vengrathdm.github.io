#define AppName "Vengrath Transkrybent Desktop"
#define AppVersion "0.1.0"
[Setup]
AppId={{A7E9F20B-BC16-49F2-96C4-2D6A9E8A6D31}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=Vengrath
DefaultDirName={localappdata}\Programs\VengrathTranscriberDesktop
DefaultGroupName=Vengrath Transkrybent Desktop
DisableProgramGroupPage=yes
OutputDir=output
OutputBaseFilename=Vengrath-Transkrybent-Desktop-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest
ArchitecturesInstallIn64BitMode=x64
SetupLogging=yes
[Files]
Source: "payload\python-installer.exe"; DestDir: "{app}"; DestName: "python-installer.exe"; Flags: deleteafterinstall
Source: "desktop.py"; DestDir: "{app}"
Source: "engine.py"; DestDir: "{app}"
Source: "install-deps.ps1"; DestDir: "{app}"
[Run]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\install-deps.ps1"""; StatusMsg: "Instalowanie lokalnego silnika, WhisperX i interfejsu..."; Flags: waituntilterminated
Filename: "{app}\python\Scripts\pythonw.exe"; Parameters: """{app}\desktop.py"""; WorkingDir: "{app}"; Description: "Uruchom Vengrath Transkrybent Desktop"; Flags: postinstall nowait skipifsilent
[Icons]
Name: "{group}\Vengrath Transkrybent Desktop"; Filename: "{app}\python\Scripts\pythonw.exe"; Parameters: """{app}\desktop.py"""; WorkingDir: "{app}"
Name: "{userdesktop}\Vengrath Transkrybent Desktop"; Filename: "{app}\python\Scripts\pythonw.exe"; Parameters: """{app}\desktop.py"""; WorkingDir: "{app}"; Tasks: desktopicon
[Tasks]
Name: "desktopicon"; Description: "Utwórz skrót na pulpicie"; Flags: unchecked
