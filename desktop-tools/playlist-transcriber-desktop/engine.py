# -*- coding: utf-8 -*-
"""Private engine copy for the standalone desktop edition."""
from __future__ import annotations
import json, os, re, sys, threading, uuid, subprocess, time, logging, shutil, tempfile
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, unquote
APP_DIR=Path(__file__).resolve().parent
FFMPEG_DIR=APP_DIR/"tools"/"ffmpeg"/"bin"
FFMPEG_PATH_FILE=APP_DIR/"ffmpeg-path.txt"
DEFAULT_OUTPUT=Path.home()/"Documents"/"Vengrath Transcriber"
ALLOWED_ORIGINS={"https://vengrathdm.github.io","null"}
HOST,PORT="127.0.0.1",8766
JOBS={}; LOCK=threading.RLock(); LOG=APP_DIR/"engine.log"
logging.basicConfig(filename=LOG,level=logging.INFO,format="%(asctime)s %(levelname)s %(message)s",encoding="utf-8")
if FFMPEG_PATH_FILE.exists():
    try:
        external_ffmpeg=Path(FFMPEG_PATH_FILE.read_text(encoding="utf-8-sig").strip())
        if (external_ffmpeg/"ffmpeg.exe").exists():
            os.environ["PATH"]=str(external_ffmpeg)+os.pathsep+os.environ.get("PATH","")
            logging.info("Using detected external FFmpeg: %s", external_ffmpeg)
    except Exception:
        logging.exception("Could not load external FFmpeg path from %s", FFMPEG_PATH_FILE)
def gpu_info():
    try:
        import torch
        return {"available":torch.cuda.is_available(),"name":torch.cuda.get_device_name(0) if torch.cuda.is_available() else None,"cuda":torch.version.cuda}
    except Exception as e:return {"available":False,"name":None,"cuda":None,"error":str(e)}
def ensure_ytdlp():
    try: import yt_dlp; return yt_dlp
    except Exception as e: raise RuntimeError("Brak yt-dlp. Uruchom ponownie instalator.") from e
def inspect_url(url):
    if not re.match(r"^https?://(www\.)?(youtube\.com|youtu\.be)/",url,re.I): raise ValueError("Podaj prawidłowy adres YouTube.")
    y=ensure_ytdlp()
    with y.YoutubeDL({"quiet":True,"no_warnings":True,"extract_flat":"in_playlist","skip_download":True,"ignoreerrors":True}) as d: info=d.extract_info(url,download=False)
    if not info: raise RuntimeError("Nie udało się odczytać materiału.")
    entries=info.get("entries") or [info]; items=[]
    for e in entries:
        if not e: continue
        vid=e.get("id"); u=e.get("url") or e.get("webpage_url") or ("https://www.youtube.com/watch?v="+str(vid))
        if not str(u).startswith("http"):u="https://www.youtube.com/watch?v="+str(vid or u)
        items.append({"id":str(vid or uuid.uuid4()),"url":u,"title":e.get("title") or "Materiał bez tytułu","duration_string":str(e.get("duration") or "")})
    return {"title":info.get("title") or "YouTube","items":items}
def update_job(job_id,**kw):
    with LOCK:
        if job_id in JOBS:JOBS[job_id].update(kw)
def run_job(job_id,payload):
    try:
        y=ensure_ytdlp(); out=Path(payload.get("output_dir") or DEFAULT_OUTPUT).expanduser().resolve(); out.mkdir(parents=True,exist_ok=True)
        outputs=set(payload.get("outputs") or ["txt","srt"]); want_audio="mp3" in outputs
        info=inspect_url(payload.get("url","")); chosen=set(payload.get("selected_ids") or [])
        items=[x for x in info["items"] if not chosen or x["id"] in chosen]
        update_job(job_id,status="running",total=len(items),completed=0,progress_percent=0,message="Przygotowanie",current_item="")
        ffmpeg=str(FFMPEG_DIR) if (FFMPEG_DIR/"ffmpeg.exe").exists() else shutil.which("ffmpeg")
        gpu=gpu_info(); device,compute=("cuda","float16") if gpu["available"] else ("cpu","int8")
        for i,item in enumerate(items):
            if JOBS[job_id].get("cancel"):update_job(job_id,status="cancelled",message="Anulowano");return
            update_job(job_id,current_item=item["title"],message=f"Pobieranie {i+1}/{len(items)}: {item['title']}",progress_percent=int(i/len(items)*100))
            stage=Path(tempfile.mkdtemp(prefix=".vengrath-",dir=str(out))); template=str(stage/"%(title).180B [%(id)s].%(ext)s")
            opts={"format":"bestaudio/best","outtmpl":template,"noplaylist":True,"quiet":True,"no_warnings":True}
            if want_audio:opts["postprocessors"]=[{"key":"FFmpegExtractAudio","preferredcodec":"mp3","preferredquality":"0"}]
            if ffmpeg:opts["ffmpeg_location"]=ffmpeg
            try:
                with y.YoutubeDL(opts) as d:d.download([item["url"]])
                exts={".mp3",".m4a",".webm",".opus",".wav",".aac",".flac",".ogg"}
                found=[p for p in stage.rglob("*") if p.is_file() and p.suffix.lower() in exts]
                if want_audio and any(p.suffix.lower()==".mp3" for p in found):found=[p for p in found if p.suffix.lower()==".mp3"]
                found.sort(key=lambda p:p.stat().st_size,reverse=True)
                if not found:raise RuntimeError("Nie znaleziono pobranego pliku audio.")
                src=found[0]; audio=out/src.name
                if audio.exists():audio=out/f"{src.stem}-{uuid.uuid4().hex[:8]}{src.suffix}"
                shutil.move(str(src),str(audio))
            finally:shutil.rmtree(stage,ignore_errors=True)
            stem=audio.stem; wanted=[x for x in ("txt","srt") if x in outputs]
            if any(not (out/f"{stem}.{x}").exists() for x in wanted):
                cmd=[sys.executable,"-m","whisperx",str(audio),"--device",device,"--compute_type",compute,"--output_dir",str(out),"--output_format","all"]
                lang=payload.get("language","pl")
                if lang!="auto":cmd += ["--language",lang]
                env=os.environ.copy()
                if payload.get("diarize"):
                    token=str(payload.get("hf_token") or "").strip()
                    if not token:raise RuntimeError("Diarization wymaga tokenu Hugging Face.")
                    cmd += ["--diarize","--hf_token",token]
                with open(LOG,"a",encoding="utf-8") as log:
                    p=subprocess.Popen(cmd,cwd=str(out),env=env,stdout=log,stderr=subprocess.STDOUT,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
                    while p.poll() is None:
                        if JOBS[job_id].get("cancel"):
                            p.terminate()
                            try:p.wait(timeout=8)
                            except subprocess.TimeoutExpired:p.kill()
                            update_job(job_id,status="cancelled",message="Anulowano");return
                        update_job(job_id,message="Trwa transkrypcja WhisperX…");time.sleep(1)
                if p.returncode:raise RuntimeError(f"WhisperX zakończył pracę z kodem {p.returncode}. Log: {LOG}")
                for ext in ("vtt","tsv","json"):
                    candidate=out/f"{stem}.{ext}"
                    if candidate.exists() and ext not in outputs:candidate.unlink()
            update_job(job_id,completed=i+1,progress_percent=int((i+1)/len(items)*100),message=f"Zakończono: {item['title']}")
        update_job(job_id,status="completed",progress_percent=100,message=f"Gotowe. Pliki: {out}",current_item="Zakończono")
    except Exception as e:
        logging.exception("Job failed");update_job(job_id,status="failed",message=str(e),error=str(e))
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def send_json(self,status,data):
        b=json.dumps(data,ensure_ascii=False).encode();self.send_response(status);self.send_header("Content-Type","application/json");self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b)
    def do_GET(self):
        if urlparse(self.path).path=="/api/v1/status":self.send_json(200,{"ok":True,"gpu":gpu_info()})
        else:self.send_json(404,{"error":"Not found"})
    def do_OPTIONS(self):
        self.send_response(204);self.send_header("Access-Control-Allow-Origin","https://vengrathdm.github.io");self.send_header("Access-Control-Allow-Methods","GET, POST, OPTIONS");self.send_header("Access-Control-Allow-Headers","Content-Type");self.end_headers()
    def do_POST(self):
        n=int(self.headers.get("Content-Length","0"));data=json.loads(self.rfile.read(min(n,2000000)) or b"{}");path=urlparse(self.path).path
        try:
            if path=="/api/v1/inspect":self.send_json(200,inspect_url(str(data.get("url",""))))
            elif path=="/api/v1/jobs":
                jid=str(uuid.uuid4())
                with LOCK:JOBS[jid]={"job_id":jid,"status":"queued","progress_percent":0,"completed":0,"total":0,"message":"Queued","current_item":"","cancel":False}
                threading.Thread(target=run_job,args=(jid,data),daemon=True).start();self.send_json(202,{"job_id":jid})
            else:self.send_json(404,{"error":"Not found"})
        except Exception as e:self.send_json(400,{"error":str(e)})
if __name__=="__main__":
    os.environ["PATH"]=str(FFMPEG_DIR)+os.pathsep+os.environ.get("PATH","")
    ThreadingHTTPServer((HOST,PORT),Handler).serve_forever()
