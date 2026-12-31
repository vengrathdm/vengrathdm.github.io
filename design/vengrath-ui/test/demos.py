import threading,http.server,socketserver
from playwright.sync_api import sync_playwright
ROOT='/home/claude/design/vengrath-ui'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=lambda *a,**k: Q(*a,directory=ROOT,**k); s=socketserver.TCPServer(('127.0.0.1',0),h); threading.Thread(target=s.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{s.server_address[1]}'
with sync_playwright() as p:
    b=p.chromium.launch()
    for page in ('demo/components.html','demo/index.html'):
        pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text[:150]) if m.type=='error' and 'ERR_NAME' not in m.text else None)
        pg.goto(U+'/'+page); pg.wait_for_timeout(2500)
        if 'components' in page:
            pg.select_option('#t','ghoul-hour'); pg.wait_for_timeout(4000)
            print(page,pg.evaluate("[document.querySelectorAll('vengrath-ui').length,[...document.querySelectorAll('vengrath-ui')].every(e=>e.theme==='ghoul-hour'&&e.card)]"))
            pg.screenshot(path='/tmp/comp.png')
        print(page,'errors',errs); pg.close()
    b.close()
