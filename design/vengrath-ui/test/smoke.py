import sys, json, threading, http.server, socketserver, os, functools
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=socketserver.TCPServer(('127.0.0.1',0),Q); port=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
flavour=sys.argv[1] if len(sys.argv)>1 else 'bundle'
only=sys.argv[2:] 
base=f'http://127.0.0.1:{port}/'
with sync_playwright() as p:
    b=p.chromium.launch()
    themes=json.load(open('dist/manifest.json'))['themes']
    bad=0
    for t in themes:
        if only and t['id'] not in only: continue
        pg=b.new_page(viewport={'width':1280,'height':900})
        errs=[]
        pg.on('console',lambda m: errs.append(m.text) if m.type in('error',) else None)
        pg.on('requestfailed',lambda r: errs.append('REQFAIL '+r.url[:100]))
        pg.on('response',lambda r: errs.append('HTTP%d %s'%(r.status,r.url[:100])) if r.status>=400 else None)
        pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        pg.goto(base+'test/blank.html')
        script={'bundle':'dist/vengrathUI.bundle.js','lean':'dist/vengrathUI.js'}[flavour]
        pg.add_script_tag(url=base+script)
        pg.evaluate("VengrathUI.config({fonts:false})")
        pg.evaluate(f"window.g=VengrathUI.gallery(document.body,{{theme:'{t['id']}'}})")
        pg.evaluate("window.g.ready")
        pg.wait_for_timeout(600)
        r=pg.evaluate("""()=>{const sh=g.shadowRoot;return {cards:sh.querySelectorAll('article').length,initErr:[...sh.querySelectorAll('article[data-init-error]')].map(a=>a.querySelector('h2').textContent),notes:sh.querySelectorAll('.spec-init-note').length,body:!!sh.querySelector('body'),sheets:g.shadowRoot.adoptedStyleSheets.length}}""")
        ok = r['cards']==63 and not r['initErr'] and not errs
        bad+= (not ok)
        print(('OK  ' if ok else 'FAIL'),t['id'],r,errs[:3])
        pg.close()
    b.close()
print('failures',bad)
sys.exit(1 if bad else 0)
