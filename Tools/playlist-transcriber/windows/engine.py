# -*- coding: utf-8 -*-
"""Lokalny silnik Vengrath Playlist Transcriber."""
from __future__ import annotations
import json, os, re, sys, threading, uuid, subprocess, time, logging, shutil
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, unquote

APP_DIR = Path(__file__).resolve().parent
FFMPEG_DIR = APP_DIR / "tools" / "ffmpeg" / "bin"
DEFAULT_OUTPUT = Path.home() / "Documents" / "Vengrath Transcriber"
ALLOWED_ORIGINS = {"https://vengrathdm.github.io"}
HOST, PORT = "127.0.0.1", 8765
JOBS: dict[str, dict] = {}
LOCK = threading.RLock()
LOG = APP_DIR / "engine.log"
logging.basicConfig(filename=LOG, level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s", encoding="utf-8")

def gpu_info():
    try:
        import torch
        if torch.cuda.is_available():
            return {"available": True, "name": torch.cuda.get_device_name(0), "cuda": torch.version.cuda}
        return {"available": False, "name": None, "cuda": None}
    except Exception as exc:
        return {"available": False, "name": None, "cuda": None, "error": str(exc)}

def ensure_ytdlp():
    try:
        import yt_dlp
        return yt_dlp
    except Exception as exc:
        raise RuntimeError("Brak modułu yt-dlp. Uruchom ponownie instalator.") from exc

def inspect_url(url: str):
    if not re.match(r"^https?://(www\.)?(youtube\.com|youtu\.be)/", url, re.I):
        raise ValueError("Podaj prawidłowy adres filmu lub playlisty YouTube.")
    ytdlp = ensure_ytdlp()
    opts = {"quiet": True, "no_warnings": True, "extract_flat": "in_playlist", "skip_download": True, "ignoreerrors": True}
    with ytdlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=False)
    if not info:
        raise RuntimeError("Nie udało się odczytać materiału. Sprawdź link i dostępność filmu.")
    entries = info.get("entries")
    if entries is None: entries = [info]
    items = []
    for entry in entries:
        if not entry: continue
        vid = entry.get("id")
        webpage = entry.get("url") or entry.get("webpage_url")
        if webpage and not str(webpage).startswith("http"):
            webpage = "https://www.youtube.com/watch?v=" + str(vid or webpage)
        if not webpage and vid: webpage = "https://www.youtube.com/watch?v=" + str(vid)
        duration = entry.get("duration")
        duration_string = ""
        if duration:
            sec = int(duration)
            duration_string = f"{sec//3600:02d}:{(sec%3600)//60:02d}:{sec%60:02d}" if sec >= 3600 else f"{sec//60:02d}:{sec%60:02d}"
        items.append({"id": str(vid or uuid.uuid4()), "url": webpage or url, "title": entry.get("title") or "Materiał bez tytułu", "duration_string": duration_string, "available": True})
    return {"title": info.get("title") or "YouTube", "items": items}

def update_job(job_id, **kwargs):
    with LOCK:
        if job_id in JOBS: JOBS[job_id].update(kwargs)

def run_job(job_id: str, payload: dict):
    try:
        ytdlp = ensure_ytdlp()
        outdir = Path(payload.get("output_dir") or DEFAULT_OUTPUT).expanduser().resolve()
        outdir.mkdir(parents=True, exist_ok=True)
        outputs = set(payload.get("outputs") or ["mp3", "txt", "srt"])
        want_audio = "mp3" in outputs
        language = payload.get("language", "pl")
        selected = payload.get("selected_ids") or []
        source_url = payload.get("url", "")
        info = inspect_url(source_url)
        items = [x for x in info["items"] if not selected or x["id"] in selected]
        if not items: items = [{"id": "", "url": source_url, "title": info["title"]}]
        update_job(job_id, status="running", total=len(items), completed=0, progress_percent=0, message="Przygotowanie zadania", current_item="")
        ffmpeg = str(FFMPEG_DIR) if (FFMPEG_DIR / "ffmpeg.exe").exists() else (shutil.which("ffmpeg") or None)
        if FFMPEG_DIR.exists(): os.environ["PATH"] = str(FFMPEG_DIR) + os.pathsep + os.environ.get("PATH", "")
        gpu = gpu_info()
        device, compute = ("cuda", "float16") if gpu.get("available") else ("cpu", "int8")
        for index, item in enumerate(items):
            with LOCK:
                if JOBS[job_id].get("cancel"):
                    update_job(job_id, status="cancelled", message="Zadanie anulowane."); return
            title = item.get("title") or f"Nagranie {index+1}"
            update_job(job_id, current_item=title, message=f"Przetwarzanie {index+1}/{len(items)}: {title}", progress_percent=int(index/len(items)*100))
            # Kazde nagranie pobieramy do osobnego, tymczasowego katalogu.
            # Dzięki temu wybór pliku nie zależy od tytułu, ID ani wzorca glob.
            stage_dir = Path(__import__("tempfile").mkdtemp(prefix=".vengrath-audio-", dir=str(outdir)))
            template = str(stage_dir / "%(title).180B [%(id)s].%(ext)s")
            def hook(d):
                with LOCK:
                    if JOBS[job_id].get("cancel"): raise KeyboardInterrupt("Anulowano")
                if d.get("status") == "downloading" and d.get("total_bytes"):
                    pct = int(d["downloaded_bytes"] / d["total_bytes"] * 100)
                    update_job(job_id, message=f"Pobieranie audio: {pct}%", progress_percent=int((index+pct/100)/len(items)*100))
            opts = {"format":"bestaudio/best", "outtmpl":template, "noplaylist":True, "quiet":True, "no_warnings":True, "progress_hooks":[hook]}
            if want_audio:
                opts["postprocessors"]=[{"key":"FFmpegExtractAudio","preferredcodec":"mp3","preferredquality":"0"}]
            if ffmpeg: opts["ffmpeg_location"] = ffmpeg
            try:
                with ytdlp.YoutubeDL(opts) as ydl:
                    ydl.download([item.get("url") or source_url])
                audio_exts = {".mp3", ".m4a", ".webm", ".opus", ".wav", ".aac", ".flac", ".ogg"}
                found = [
                    p for p in stage_dir.rglob("*")
                    if p.is_file() and p.suffix.lower() in audio_exts and not p.name.endswith((".part", ".ytdl"))
                ]
                if want_audio:
                    mp3s = [p for p in found if p.suffix.lower() == ".mp3"]
                    if mp3s: found = mp3s
                found.sort(key=lambda p: p.stat().st_size, reverse=True)
                if not found:
                    visible = [p.name for p in stage_dir.rglob("*") if p.is_file()]
                    logging.error("Brak audio w katalogu roboczym %s; zawartość: %s", stage_dir, visible)
                    raise RuntimeError(f"yt-dlp zakończył pobieranie, ale katalog roboczy nie zawiera pliku audio. Szczegóły: {LOG}")
                staged_audio = found[0]
                final_audio = outdir / staged_audio.name
                if final_audio.exists():
                    final_audio = outdir / f"{staged_audio.stem} ({uuid.uuid4().hex[:8]}){staged_audio.suffix}"
                shutil.move(str(staged_audio), str(final_audio))
                audio_path = final_audio
                logging.info("Audio przekazane do WhisperX: %s; katalog roboczy: %s", audio_path, stage_dir)
            finally:
                shutil.rmtree(stage_dir, ignore_errors=True)
            stem = audio_path.stem
            wanted_ext = [ext for ext in ("txt","srt") if ext in outputs]
            if wanted_ext:
                missing = [ext for ext in wanted_ext if not (outdir / f"{stem}.{ext}").exists()]
                if missing:
                    cmd = [sys.executable, "-m", "whisperx", str(audio_path), "--device", device, "--compute_type", compute, "--output_dir", str(outdir), "--output_format", "all"]
                    if language != "auto": cmd += ["--language", language]
                    # Diarization uses Hugging Face gated pyannote models.
                    # Pass the token through the child environment, not the command line.
                    child_env = os.environ.copy()
                    hf_token = str(payload.get("hf_token") or "").strip()
                    if payload.get("diarize"):
                        if not hf_token:
                            raise RuntimeError("Włączono rozpoznawanie mówców, ale nie podano tokenu Hugging Face.")
                        child_env["HF_TOKEN"] = hf_token
                        cmd += ["--diarize"]
                    with open(LOG, "a", encoding="utf-8") as log_file:
                        proc = subprocess.Popen(cmd, cwd=str(outdir), env=child_env, stdout=log_file, stderr=subprocess.STDOUT, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
                        while proc.poll() is None:
                            with LOCK: cancelled = JOBS[job_id].get("cancel")
                            if cancelled:
                                proc.terminate()
                                try: proc.wait(timeout=8)
                                except subprocess.TimeoutExpired: proc.kill()
                                update_job(job_id, status="cancelled", message="Zadanie anulowane."); return
                            update_job(job_id, message="Trwa transkrypcja WhisperX…")
                            time.sleep(1)
                    if proc.returncode != 0: raise RuntimeError(f"WhisperX zakończył pracę z kodem {proc.returncode}. Szczegóły: {LOG}")
                    for ext in ("txt","srt","vtt","tsv","json"):
                        candidate = outdir / f"{stem}.{ext}"
                        if candidate.exists() and ext not in outputs: candidate.unlink()
            update_job(job_id, completed=index+1, progress_percent=int((index+1)/len(items)*100), message=f"Zakończono: {title}")
        update_job(job_id, status="completed", progress_percent=100, message=f"Gotowe. Pliki zapisano w: {outdir}", current_item="Zakończono")
    except KeyboardInterrupt:
        update_job(job_id, status="cancelled", message="Zadanie anulowane.")
    except Exception as exc:
        logging.exception("Job %s failed", job_id)
        update_job(job_id, status="failed", message=str(exc), error=str(exc))

class Handler(BaseHTTPRequestHandler):
    server_version = "VengrathLocal/1.0"
    def log_message(self, fmt, *args): logging.info("%s - %s", self.address_string(), fmt % args)
    def origin_ok(self): return self.headers.get("Origin") in ALLOWED_ORIGINS
    def send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Cache-Control","no-store")
        self.send_header("Access-Control-Allow-Origin","https://vengrathdm.github.io")
        self.send_header("Vary","Origin")
        self.end_headers()
        self.wfile.write(body)
    def do_OPTIONS(self):
        if not self.origin_ok(): self.send_error(403); return
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin","https://vengrathdm.github.io")
        self.send_header("Access-Control-Allow-Methods","GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers","Content-Type")
        self.send_header("Access-Control-Allow-Private-Network","true")
        self.send_header("Access-Control-Max-Age","600")
        self.end_headers()
    def read_body(self):
        length = min(int(self.headers.get("Content-Length","0")), 2_000_000)
        return json.loads(self.rfile.read(length) or b"{}")
    def do_GET(self):
        if not self.origin_ok(): self.send_error(403); return
        path = urlparse(self.path).path
        if path == "/api/v1/status":
            self.send_json(200, {"ok":True,"message":"Lokalny silnik jest gotowy.","gpu":gpu_info()})
        elif path.startswith("/api/v1/jobs/"):
            job_id = unquote(path.rsplit("/",1)[-1])
            with LOCK: job = JOBS.get(job_id)
            if job: self.send_json(200, {k:v for k,v in job.items() if k != "cancel"})
            else: self.send_json(404, {"error":"Nie znaleziono zadania."})
        else: self.send_json(404, {"error":"Nieznany endpoint."})
    def do_POST(self):
        if not self.origin_ok(): self.send_error(403); return
        path = urlparse(self.path).path
        try: data = self.read_body()
        except Exception: self.send_json(400,{"error":"Nieprawidłowe dane żądania."}); return
        try:
            if path == "/api/v1/inspect":
                self.send_json(200,inspect_url(str(data.get("url",""))))
            elif path == "/api/v1/select-folder":
                import tkinter as tk
                from tkinter import filedialog
                root=tk.Tk(); root.withdraw(); root.attributes("-topmost",True)
                selected=filedialog.askdirectory(initialdir=str(DEFAULT_OUTPUT),title="Wybierz folder na wyniki")
                root.destroy()
                self.send_json(200,{"path":selected or ""})
            elif path == "/api/v1/jobs":
                job_id=str(uuid.uuid4())
                with LOCK: JOBS[job_id]={"job_id":job_id,"status":"queued","progress_percent":0,"completed":0,"total":0,"message":"Zadanie oczekuje w kolejce.","current_item":"","cancel":False}
                threading.Thread(target=run_job,args=(job_id,data),daemon=True).start()
                self.send_json(202,{"job_id":job_id})
            elif path.startswith("/api/v1/jobs/") and path.endswith("/cancel"):
                job_id=unquote(path.split("/")[-2])
                with LOCK:
                    if job_id not in JOBS: self.send_json(404,{"error":"Nie znaleziono zadania."}); return
                    JOBS[job_id]["cancel"]=True
                self.send_json(200,{"ok":True})
            else: self.send_json(404,{"error":"Nieznany endpoint."})
        except Exception as exc:
            logging.exception("Request failed")
            self.send_json(400,{"error":str(exc)})

if __name__ == "__main__":
    os.environ["PATH"] = str(FFMPEG_DIR) + os.pathsep + os.environ.get("PATH","")
    logging.info("Starting local engine on %s:%s", HOST, PORT)
    ThreadingHTTPServer((HOST,PORT),Handler).serve_forever()
