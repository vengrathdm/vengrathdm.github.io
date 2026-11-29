# Vengrath — Transkrybent playlist

Projekt składa się z interfejsu GitHub Pages i lokalnego silnika Windows. Strona WWW nie pobiera ani nie przesyła plików audio na serwer Vengrath. Całe przetwarzanie odbywa się na komputerze użytkownika.

## Budowanie instalatora

1. Otwórz repozytorium na GitHubie i przejdź do **Actions**.
2. Wybierz **Build Vengrath Transcriber for Windows**.
3. Uruchom **Run workflow** na gałęzi main.
4. Po zakończeniu pobierz artefakt **Vengrath-Transkrybent-Setup**.

Workflow buduje instalator Windows x64. Instalator umieszcza Pythona i FFmpeg lokalnie, a następnie pobiera PyTorch z CUDA 12.8, WhisperX 3.8.6 i yt-dlp. Pierwsza instalacja wymaga połączenia z internetem i może pobrać kilka gigabajtów danych.

## Uruchomienie

Po instalacji silnik uruchamia się automatycznie po zalogowaniu do Windows. Następnie otwórz stronę:

https://vengrathdm.github.io/Tools/playlist-transcriber/

W przeglądarce zaakceptuj ewentualny monit o dostęp do urządzeń w sieci lokalnej. Interfejs łączy się wyłącznie z 127.0.0.1:8765.

## Wymagania

- Windows 10/11 x64.
- Połączenie internetowe podczas instalacji i pobierania materiałów.
- Aktualny sterownik NVIDIA, jeśli ma być używana akceleracja CUDA.
- Do transkrypcji zalecana karta NVIDIA z odpowiednią ilością pamięci VRAM. Bez obsługiwanej karty silnik próbuje użyć CPU.

## Ważne

To wstępna wersja instalatora. Artefakt z GitHub Actions należy uznać za testowy do czasu sprawdzenia instalacji i pełnego przebiegu na rzeczywistym komputerze Windows. Pobieraj wyłącznie materiały, do których masz prawa lub zgodę na pobranie.
