import sys,threading,http.server,socketserver
from playwright.sync_api import sync_playwright
ROOT='/home/claude/design/vengrath-ui'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=lambda *a,**k: Q(*a,directory=ROOT,**k); s=socketserver.TCPServer(('127.0.0.1',0),h); threading.Thread(target=s.serve_forever,daemon=True).start(); port=s.server_address[1]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1100,'height':900})
    pg.goto(f'http://127.0.0.1:{port}/test/blank.html'); pg.add_script_tag(url=f'http://127.0.0.1:{port}/dist/vengrathUI.js')
    pg.evaluate("VengrathUI.config({fonts:false});document.body.style.width='340px';VengrathUI.mount(document.body,'toggle-switch',{theme:'%s'})"%sys.argv[1]); pg.wait_for_timeout(800)
    print(pg.evaluate("""()=>{const r=document.querySelector('vengrath-ui').shadowRoot;const q=s=>{const e=r.querySelector(s);if(!e)return s+':none';const c=getComputedStyle(e);return s+' w='+e.getBoundingClientRect().width+' disp='+c.display+' ml='+c.marginLeft+' pad='+c.padding+' maxw='+c.maxWidth+' gtc='+c.gridTemplateColumns};return ['body','main','.tab-panel','article','.spec-display','.s'].map(q).join('\\n')+'\\nhost '+document.querySelector('vengrath-ui').getBoundingClientRect().width}"""))
    pg.screenshot(path='/tmp/m.png'); b.close()
