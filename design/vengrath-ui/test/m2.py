import sys,threading,http.server,socketserver
from playwright.sync_api import sync_playwright
ROOT='/home/claude/design/vengrath-ui'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=lambda *a,**k: Q(*a,directory=ROOT,**k); s=socketserver.TCPServer(('127.0.0.1',0),h); threading.Thread(target=s.serve_forever,daemon=True).start(); port=s.server_address[1]
th,comp,mode=sys.argv[1:4]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':700,'height':700})
    pg.goto(f'http://127.0.0.1:{port}/test/blank.html'); pg.add_script_tag(url=f'http://127.0.0.1:{port}/dist/vengrathUI.js')
    pg.evaluate(f"VengrathUI.config({{fonts:false}});document.body.style.cssText='margin:20px;width:340px;background:#ccc';VengrathUI.mount(document.body,'{comp}',{{theme:'{th}',mode:'{mode}'}})"); pg.wait_for_timeout(800)
    print(pg.evaluate("""()=>{const r=document.querySelector('vengrath-ui').shadowRoot;const q=s=>{const e=r.querySelector(s);if(!e)return s+':none';const c=getComputedStyle(e);const b=e.getBoundingClientRect();return s+' '+Math.round(b.width)+'x'+Math.round(b.height)+' disp='+c.display+' rows='+c.gridTemplateRows+' minh='+c.minHeight+' h='+c.height}; return ['main','.tab-panel','article','.spec-display','.s'].map(q).join('\\n')}"""))
    pg.screenshot(path='/tmp/m2.png'); b.close()
