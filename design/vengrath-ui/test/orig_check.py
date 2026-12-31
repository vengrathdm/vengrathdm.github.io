import os,sys,threading,http.server,socketserver
from playwright.sync_api import sync_playwright
os.chdir('/home/claude/orig')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=socketserver.TCPServer(('127.0.0.1',0),Q);port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900});errs=[]
    pg.on('console',lambda m: errs.append(m.text[:140]) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{port}/{sys.argv[1]}.html');pg.wait_for_timeout(800)
    print(errs)
    print(pg.evaluate("[...document.querySelectorAll('article[data-init-error]')].map(a=>a.querySelector('h2').textContent)"))
    b.close()
