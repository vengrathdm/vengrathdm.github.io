# -*- coding: utf-8 -*-
"""Vengrath Transkrybent — native Windows desktop edition."""
import sys, threading, uuid
from pathlib import Path
from PySide6.QtCore import Qt, QThread, Signal
from PySide6.QtGui import QAction, QIcon
from PySide6.QtWidgets import (QApplication, QMainWindow, QWidget, QVBoxLayout, QHBoxLayout,
    QLabel, QLineEdit, QPushButton, QListWidget, QListWidgetItem, QComboBox, QCheckBox,
    QFileDialog, QProgressBar, QSystemTrayIcon, QMenu, QMessageBox, QGroupBox, QFormLayout,
    QPlainTextEdit, QStyle)
import engine

class Task(QThread):
    done = Signal(object)
    failed = Signal(str)
    def __init__(self, fn, *args):
        super().__init__(); self.fn=fn; self.args=args
    def run(self):
        try: self.done.emit(self.fn(*self.args))
        except Exception as e: self.failed.emit(str(e))

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Vengrath Transkrybent — Desktop")
        self.resize(850, 720)
        self.setMinimumSize(680, 580)
        self.job_id=None; self.task=None; self.server=None; self.closing=False
        self._build_ui(); self._start_server(); self._build_tray()
        self.timer=QApplication.instance().aboutToQuit.connect(self._shutdown)
        self.statusBar().showMessage("Lokalny silnik gotowy")
    def _build_ui(self):
        root=QWidget(); self.setCentralWidget(root); layout=QVBoxLayout(root); layout.setSpacing(12)
        title=QLabel("VENGRATH  /  TRANSKRYBENT PLAYLIST"); title.setStyleSheet("font-size:20px;font-weight:700;letter-spacing:2px")
        subtitle=QLabel("Natywna aplikacja Windows · przetwarzanie lokalne")
        subtitle.setStyleSheet("color:#9ba5b4")
        layout.addWidget(title); layout.addWidget(subtitle)
        src=QGroupBox("Źródło YouTube"); sl=QVBoxLayout(src)
        row=QHBoxLayout(); self.url=QLineEdit(); self.url.setPlaceholderText("Wklej adres filmu lub playlisty YouTube")
        self.load_btn=QPushButton("Wczytaj playlistę"); self.load_btn.clicked.connect(self.load_playlist)
        row.addWidget(self.url,1); row.addWidget(self.load_btn); sl.addLayout(row)
        self.items=QListWidget(); self.items.setMinimumHeight(155); sl.addWidget(self.items)
        selectrow=QHBoxLayout(); allb=QPushButton("Zaznacz wszystko"); allb.clicked.connect(lambda:self._check_all(True))
        noneb=QPushButton("Odznacz wszystko"); noneb.clicked.connect(lambda:self._check_all(False))
        selectrow.addWidget(allb); selectrow.addWidget(noneb); selectrow.addStretch(); sl.addLayout(selectrow)
        layout.addWidget(src)
        opts=QGroupBox("Ustawienia transkrypcji"); form=QFormLayout(opts)
        self.lang=QComboBox()
        for label,code in [("Polski","pl"),("Angielski","en"),("Niemiecki","de"),("Francuski","fr"),("Hiszpański","es"),("Ukraiński","uk"),("Wykryj automatycznie","auto")]: self.lang.addItem(label,code)
        form.addRow("Język:",self.lang)
        outrow=QHBoxLayout(); self.folder=QLineEdit(str(Path.home()/"Documents"/"Vengrath Transcriber")); self.folder.setReadOnly(True)
        browse=QPushButton("Wybierz…"); browse.clicked.connect(self.choose_folder); outrow.addWidget(self.folder,1); outrow.addWidget(browse); form.addRow("Folder wynikowy:",outrow)
        self.mp3=QCheckBox("Zapisz audio MP3"); self.mp3.setChecked(True)
        self.txt=QCheckBox("Transkrypcja TXT"); self.txt.setChecked(True)
        self.srt=QCheckBox("Napisy SRT"); self.srt.setChecked(True)
        outchecks=QHBoxLayout(); [outchecks.addWidget(x) for x in (self.mp3,self.txt,self.srt)]; form.addRow("Eksport:",outchecks)
        self.diarize=QCheckBox("Rozpoznawaj i oznaczaj mówców (Pyannote)")
        form.addRow("Speaker diarization:",self.diarize)
        self.token=QLineEdit(); self.token.setEchoMode(QLineEdit.Password); self.token.setPlaceholderText("Opcjonalnie: token Hugging Face (wymagany do diarization)")
        form.addRow("Hugging Face token:",self.token)
        note=QLabel("Token jest używany lokalnie do pobrania dostępu do modelu. Dźwięk jest przetwarzany na tym komputerze. Zaakceptuj warunki modelu Pyannote na Hugging Face przed pierwszym użyciem.")
        note.setWordWrap(True); note.setStyleSheet("color:#9ba5b4;font-size:11px"); form.addRow(note)
        layout.addWidget(opts)
        actions=QHBoxLayout(); self.start=QPushButton("ROZPOCZNIJ"); self.start.clicked.connect(self.start_job)
        self.cancel=QPushButton("ANULUJ"); self.cancel.setEnabled(False); self.cancel.clicked.connect(self.cancel_job)
        actions.addWidget(self.start); actions.addWidget(self.cancel); layout.addLayout(actions)
        self.progress=QProgressBar(); self.progress.setValue(0); layout.addWidget(self.progress)
        self.log=QPlainTextEdit(); self.log.setReadOnly(True); self.log.setMaximumBlockCount(500); self.log.setPlaceholderText("Dziennik operacji…"); layout.addWidget(self.log,1)
        self.setStyleSheet("""
        QMainWindow,QWidget{background:#111419;color:#e8ebf0;font-family:'Segoe UI';font-size:13px}
        QGroupBox{border:1px solid #343b46;border-radius:6px;margin-top:10px;padding:12px;font-weight:600}
        QGroupBox::title{subcontrol-origin:margin;left:10px;padding:0 5px}
        QLineEdit,QComboBox,QListWidget,QPlainTextEdit{background:#090c10;border:1px solid #343b46;border-radius:4px;padding:8px;color:#e8ebf0}
        QPushButton{background:#d9dee7;color:#15191f;border:0;border-radius:4px;padding:10px 15px;font-weight:700}
        QPushButton:disabled{background:#444b56;color:#929aa6}
        QProgressBar{border:1px solid #343b46;border-radius:4px;text-align:center;height:18px}
        QProgressBar::chunk{background:#bca878}
        """)
    def _start_server(self):
        self.server=engine.ThreadingHTTPServer((engine.HOST,engine.PORT),engine.Handler)
        self.server_thread=threading.Thread(target=self.server.serve_forever,daemon=True); self.server_thread.start()
        self._log(f"Lokalny interfejs API działa na {engine.HOST}:{engine.PORT}.")
    def _build_tray(self):
        self.tray=QSystemTrayIcon(self)
        self.tray.setToolTip("Vengrath Transkrybent — silnik lokalny")
        self.tray.setIcon(self.style().standardIcon(QStyle.StandardPixmap.SP_ComputerIcon))
        menu=QMenu()
        open_action=QAction("Otwórz Vengrath Transkrybent",self); open_action.triggered.connect(self.showNormal)
        status_action=QAction("Silnik: działa",self); status_action.setEnabled(False)
        quit_action=QAction("Zakończ całkowicie",self); quit_action.triggered.connect(self.quit_app)
        menu.addAction(open_action); menu.addAction(status_action); menu.addSeparator(); menu.addAction(quit_action)
        self.tray.setContextMenu(menu); self.tray.activated.connect(self._tray_click); self.tray.show()
    def _tray_click(self,reason):
        if reason in (QSystemTrayIcon.ActivationReason.Trigger,QSystemTrayIcon.ActivationReason.DoubleClick): self.showNormal(); self.activateWindow()
    def _log(self,text): self.log.appendPlainText(text)
    def _check_all(self,value):
        for i in range(self.items.count()): self.items.item(i).setCheckState(Qt.CheckState.Checked if value else Qt.CheckState.Unchecked)
    def load_playlist(self):
        url=self.url.text().strip()
        if not url: return
        self.load_btn.setEnabled(False); self._log("Odczytywanie materiałów z YouTube…")
        self.task=Task(engine.inspect_url,url); self.task.done.connect(self._playlist_ready); self.task.failed.connect(self._task_failed); self.task.finished.connect(lambda:self.load_btn.setEnabled(True)); self.task.start()
    def _playlist_ready(self,data):
        self.items.clear()
        for entry in data.get("items",[]):
            item=QListWidgetItem(entry.get("title","Materiał bez tytułu")); item.setData(Qt.ItemDataRole.UserRole,entry)
            item.setFlags(item.flags()|Qt.ItemFlag.ItemIsUserCheckable); item.setCheckState(Qt.CheckState.Checked); self.items.addItem(item)
        self._log(f"Wczytano {self.items.count()} materiałów.")
    def choose_folder(self):
        folder=QFileDialog.getExistingDirectory(self,"Folder wynikowy",self.folder.text())
        if folder:self.folder.setText(folder)
    def start_job(self):
        selected=[self.items.item(i).data(Qt.ItemDataRole.UserRole) for i in range(self.items.count()) if self.items.item(i).checkState()==Qt.CheckState.Checked]
        if not selected: QMessageBox.information(self,"Brak wyboru","Wczytaj playlistę i zaznacz przynajmniej jeden materiał."); return
        outputs=[]
        if self.mp3.isChecked(): outputs.append("mp3")
        if self.txt.isChecked(): outputs.append("txt")
        if self.srt.isChecked(): outputs.append("srt")
        if not outputs: QMessageBox.information(self,"Brak formatu","Wybierz co najmniej jeden format wynikowy."); return
        if self.diarize.isChecked() and not self.token.text().strip():
            QMessageBox.warning(self,"Wymagany token","Diarization wymaga bezpłatnego tokenu Hugging Face i zaakceptowania warunków modelu Pyannote."); return
        self.job_id=str(uuid.uuid4())
        with engine.LOCK:
            engine.JOBS[self.job_id]={"job_id":self.job_id,"status":"queued","progress_percent":0,"completed":0,"total":0,"message":"Zadanie oczekuje","current_item":"","cancel":False}
        payload={"url":self.url.text().strip(),"selected_ids":[x.get("id") for x in selected],"language":self.lang.currentData(),"outputs":outputs,"output_dir":self.folder.text(),"diarize":self.diarize.isChecked(),"hf_token":self.token.text().strip()}
        self.start.setEnabled(False); self.cancel.setEnabled(True); self._log("Rozpoczęto transkrypcję.")
        self.task=Task(engine.run_job,self.job_id,payload); self.task.done.connect(lambda _:self._job_finished()); self.task.failed.connect(self._task_failed); self.task.start()
        self.poll_timer=__import__("PySide6.QtCore",fromlist=["QTimer"]).QTimer(self); self.poll_timer.timeout.connect(self._poll); self.poll_timer.start(1000)
    def _poll(self):
        with engine.LOCK: job=dict(engine.JOBS.get(self.job_id,{}))
        self.progress.setValue(int(job.get("progress_percent",0)))
        msg=job.get("message","")
        if msg and msg!=getattr(self,"last_message",""): self._log(msg); self.last_message=msg
        if job.get("status") in ("completed","failed","cancelled"): self._job_finished()
    def _job_finished(self):
        if hasattr(self,"poll_timer"): self.poll_timer.stop()
        self.start.setEnabled(True); self.cancel.setEnabled(False)
        with engine.LOCK: job=dict(engine.JOBS.get(self.job_id,{}))
        self._log(job.get("message","Zadanie zakończone."))
        if job.get("status")=="failed": QMessageBox.critical(self,"Błąd transkrypcji",job.get("error",job.get("message","Nieznany błąd")))
        self.job_id=None
    def _task_failed(self,error): self._log("BŁĄD: "+error); self.start.setEnabled(True); self.cancel.setEnabled(False); QMessageBox.critical(self,"Błąd",error)
    def cancel_job(self):
        if self.job_id:
            with engine.LOCK: engine.JOBS[self.job_id]["cancel"]=True
            self._log("Wysłano żądanie anulowania.")
    def closeEvent(self,event):
        if self.closing: event.accept(); return
        event.ignore(); self.hide(); self.tray.showMessage("Vengrath Transkrybent","Aplikacja działa w zasobniku systemowym.",QSystemTrayIcon.MessageIcon.Information,2500)
    def quit_app(self):
        if self.job_id:
            answer=QMessageBox.question(self,"Trwa transkrypcja","Anulować zadanie i zamknąć aplikację?")
            if answer!=QMessageBox.StandardButton.Yes:return
            self.cancel_job()
            if self.task and self.task.isRunning(): self.task.wait()
        self.closing=True; self._shutdown(); QApplication.quit()
    def _shutdown(self):
        if self.server:
            self.server.shutdown(); self.server.server_close(); self.server=None
        if hasattr(self,"tray"): self.tray.hide()

if __name__=="__main__":
    app=QApplication(sys.argv); app.setQuitOnLastWindowClosed(False)
    window=MainWindow(); window.show()
    sys.exit(app.exec())
