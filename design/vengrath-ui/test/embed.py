import threading,http.server,socketserver,os
from playwright.sync_api import sync_playwright
ROOT='/home/claude/design/vengrath-ui'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=lambda *a,**k: Q(*a,directory=ROOT,**k); s=socketserver.TCPServer(('127.0.0.1',0),h); threading.Thread(target=s.serve_forever,daemon=True).start(); port=s.server_address[1]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1100,'height':900}); errs=[]
    pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' else None); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{port}/demo/embed.html'); pg.wait_for_timeout(1500)
    print(pg.evaluate("""async()=>{await Promise.all([...document.querySelectorAll('vengrath-ui')].map(e=>e.ready));return [...document.querySelectorAll('vengrath-ui')].map(e=>[e.component,e.theme,e.stage?e.stage.getBoundingClientRect().width:null])}"""))
    # interactions
    pg.screenshot(path='/tmp/embed.png',full_page=True); print('errors',errs)
    b.close()
