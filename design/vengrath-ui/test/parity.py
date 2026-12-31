"""Pixel parity: every specimen card of every theme, original page vs VengrathUI gallery (shadow DOM)."""
import sys, os, io, json, threading, http.server, socketserver
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIG='/home/claude/orig'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def serve(d):
    h=lambda *a,**k: Q(*a,directory=d,**k)
    s=socketserver.TCPServer(('127.0.0.1',0),h); threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_address[1]
po=serve(ORIG); pl=serve(ROOT)
only=sys.argv[1:]
def diff(a,b):
    A=Image.open(io.BytesIO(a)).convert('RGB'); B=Image.open(io.BytesIO(b)).convert('RGB')
    if A.size!=B.size: return None,A.size,B.size
    d=ImageChops.difference(A,B); bbox=d.getbbox()
    if not bbox: return 0.0,A.size,B.size
    data=d.get_flattened_data() if hasattr(d,'get_flattened_data') else d.getdata()
    px=sum(1 for p in data if max(p)>24)
    return px/(A.size[0]*A.size[1]),A.size,B.size
def cards(pg,sel,rootjs):
    pg.evaluate(f"(()=>{{const R={rootjs};const st=document.createElement('style');st.textContent='#lab-tabs,nav.lab-tabs,.archive-global-search{{visibility:hidden!important}}';(R.host?R:document.head).append(st)}})()")
    n=pg.evaluate(f"{rootjs}.querySelectorAll('.archive-tab-radio').length")
    out={}
    for i in range(n):
        pg.evaluate(f"(()=>{{const r={rootjs}.querySelectorAll('.archive-tab-radio')[{i}];r.checked=true;r.dispatchEvent(new Event('change',{{bubbles:true}}))}})()")
        pg.wait_for_timeout(120)
        arts=pg.locator(sel+' .tab-panel article:visible')
        for j in range(arts.count()):
            a=arts.nth(j)
            name=a.locator('h2').first.inner_text()
            a.scroll_into_view_if_needed(); pg.wait_for_timeout(30)
            out[name]=a.screenshot(animations='disabled')
    return out
themes=json.load(open(os.path.join(ROOT,'dist/manifest.json')))['themes']
summary={}
with sync_playwright() as p:
    b=p.chromium.launch()
    for t in themes:
        if only and t['id'] not in only: continue
        ctx=b.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce')
        o=ctx.new_page(); o.route('**/fonts.g*/**',lambda r:r.abort()); o.goto(f'http://127.0.0.1:{po}/{t["id"]}.html'); o.wait_for_timeout(700)
        l=ctx.new_page(); l.route('**/fonts.g*/**',lambda r:r.abort()); l.goto(f'http://127.0.0.1:{pl}/test/blank.html'); l.add_script_tag(url=f'http://127.0.0.1:{pl}/dist/vengrathUI.bundle.js')
        l.evaluate(f"VengrathUI.config({{fonts:false}});window.g=VengrathUI.gallery(document.body,{{theme:'{t['id']}'}});g.ready"); l.wait_for_timeout(900)
        co=cards(o,'body','document'); cl=cards(l,'vengrath-gallery','document.querySelector(\'vengrath-gallery\').shadowRoot')
        res={}
        for name,img in co.items():
            if name not in cl: res[name]=('MISSING',); continue
            res[name]=diff(img,cl[name])
        bad={k:v for k,v in res.items() if v[0] is None or (v[0] and v[0]>0.002)}
        exact=sum(1 for v in res.values() if v[0]==0.0)
        print(f"{t['id']:26s} cards {len(res)}  exact {exact}  differing {len(bad)}")
        for k,v in sorted(bad.items(),key=lambda kv:-(kv[1][0] or 9))[:6]: print('     ',k,v)
        summary[t['id']]={'cards':len(res),'exact':exact,'bad':{k:str(v) for k,v in bad.items()}}
        ctx.close()
    b.close()
json.dump(summary,open(os.path.join(ROOT,'test/parity-report.json'),'w'),indent=1)
