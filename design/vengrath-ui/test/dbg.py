import os,threading,http.server,socketserver
from playwright.sync_api import sync_playwright
ROOT='/home/claude/design/vengrath-ui'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def serve(d):
    h=lambda *a,**k: Q(*a,directory=d,**k)
    s=socketserver.TCPServer(('127.0.0.1',0),h); threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_address[1]
po=serve('/home/claude/orig'); pl=serve(ROOT)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce')
    for kind in ('orig','lib'):
        pg=ctx.new_page()
        if kind=='orig': pg.goto(f'http://127.0.0.1:{po}/rich-art-deco.html'); R='document'
        else:
            pg.goto(f'http://127.0.0.1:{pl}/test/blank.html'); pg.add_script_tag(url=f'http://127.0.0.1:{pl}/dist/vengrathUI.bundle.js')
            pg.evaluate("VengrathUI.config({fonts:false});window.g=VengrathUI.gallery(document.body,{theme:'rich-art-deco'});g.ready"); R="document.querySelector('vengrath-gallery').shadowRoot"
        pg.wait_for_timeout(900)
        info=pg.evaluate(f"""()=>{{const R={R};const out=[];R.querySelectorAll('.tab-panel').forEach(p=>{{const cs=getComputedStyle(p);out.push([p.id,p.hidden,cs.display,p.querySelectorAll('article').length, (p.querySelector('article')||{{}}).offsetHeight])}});return out}}""")
        print(kind,info)
        a=pg.evaluate(f"""()=>{{const R={R};const art=R.querySelector('.tab-panel:not([hidden]) article');const r=art.getBoundingClientRect();const cs=getComputedStyle(art);return [r.width,r.height,cs.display,cs.visibility,getComputedStyle(art.parentElement).display]}}""")
        print(kind,'first article',a)
    b.close()
