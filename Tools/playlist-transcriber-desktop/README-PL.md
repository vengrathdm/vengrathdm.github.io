# Vengrath Transkrybent Desktop — wersja alternatywna

Niezależna, natywna aplikacja Windows oparta na PySide6. Nie wymaga przeglądarki ani strony Vengrath. Interfejs, pobieranie audio i transkrypcja działają lokalnie. Aplikacja udostępnia lokalny endpoint zgodności na 127.0.0.1:8765, aby można było zachować kompatybilność z istniejącym interfejsem WWW, ale desktopowa wersja nie potrzebuje go do własnej pracy.

## Instalator
Workflow GitHub Actions buduje osobny instalator. Pierwsza instalacja wymaga internetu i pobiera Pythona, FFmpeg, PyTorch CUDA, WhisperX, yt-dlp i PySide6. To duży pakiet — kilka GB.

## Mówcy
Opcjonalne diarization używa argumentu WhisperX --diarize. Wymaga darmowego tokenu Hugging Face oraz zaakceptowania warunków dostępu do używanego modelu Pyannote. Token jest przekazywany procesowi lokalnie i nie jest zapisywany przez aplikację. Dźwięk jest przetwarzany lokalnie.

## Zachowanie okna
X minimalizuje aplikację do zasobnika systemowego. Dwuklik ikony przywraca okno. Menu ikony zawiera polecenie „Zakończ całkowicie”, które zamyka serwer lokalny.

## Status
To oddzielna wersja rozwojowa. Przed przekazaniem jej użytkownikom należy zbudować instalator na Windows i przetestować pełny przebieg na docelowym komputerze. Repozytorium nie zawiera gotowego, zweryfikowanego pliku EXE.
