# Vengrath Transkrybent Desktop — wersja alternatywna

Niezależna, natywna aplikacja Windows oparta na PySide6. Nie wymaga przeglądarki ani strony Vengrath. Interfejs, pobieranie audio i transkrypcja działają lokalnie. Aplikacja udostępnia lokalny endpoint zgodności na 127.0.0.1:8766; desktopowa wersja nie potrzebuje strony WWW do własnej pracy.

## Instalator i wykrywanie zależności

Instalator najpierw sprawdza istniejące środowisko. Wyszukuje zgodny Python 3.10–3.13 w PATH, przez launcher `py`, w rejestrze Windows i w typowych katalogach. Odrzuca alias Microsoft Store z `WindowsApps`. Jeśli nie znajdzie działającego interpretera, instaluje prywatną kopię Pythona w katalogu aplikacji.

Następnie tworzy odizolowane środowisko aplikacji z opcją `--system-site-packages`. Dzięki temu może użyć bibliotek już obecnych w wykrytym Pythonie. Brakujące moduły instaluje wyłącznie w środowisku aplikacji; nie aktualizuje globalnego Pythona ani globalnych pakietów.

FFmpeg jest wyszukiwany w PATH i typowych lokalizacjach. Jeśli zostanie znaleziony, aplikacja korzysta z istniejącej kopii. Dopiero gdy nie zostanie wykryty, instalator pobiera prywatną kopię do katalogu aplikacji.

Instalator sprawdza PyTorch i dostępność CUDA. Jeśli działający PyTorch CUDA już istnieje, pomija instalację. Jeśli PyTorch nie jest dostępny, instaluje wariant CUDA w środowisku aplikacji. Jeśli sterownik NVIDIA jest wykryty, ale obecny PyTorch nie obsługuje CUDA, próbuje zainstalować wariant CUDA w środowisku aplikacji — bez modyfikowania globalnych pakietów.

Każdy etap jest opisywany w oknie instalatora. Logi diagnostyczne znajdują się w `desktop-install.log` oraz, jeśli instalacja interpretera była potrzebna, `python-installer.log`. Pierwsza instalacja może wymagać internetu do pobrania brakujących składników i modeli.

## Mówcy

Opcjonalne diarization używa argumentu WhisperX `--diarize`. Wymaga tokenu Hugging Face i zaakceptowania warunków dostępu do modelu Pyannote. Dźwięk jest przetwarzany lokalnie. Token jest przekazywany lokalnemu procesowi transkrypcji.

## Zachowanie okna

X minimalizuje aplikację do zasobnika systemowego. Dwuklik ikony przywraca okno. Menu ikony zawiera polecenie „Zakończ całkowicie”, które zamyka lokalny serwer.

## Status

To oddzielna wersja rozwojowa. Kompilacja instalatora sprawdza składnię Pythona, składnię PowerShell i kompiluje pakiet Inno Setup. Nie zastępuje to pełnego testu instalacji i transkrypcji na docelowym komputerze Windows.
