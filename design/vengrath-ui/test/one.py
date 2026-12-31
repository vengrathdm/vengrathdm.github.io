import sys,io,threading,http.server,socketserver
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def serve(d):
    h=lambda *a,**k: Q(*a,directory=d,**k); s=socketserver.TCPServer(('127.0.0.1',0),h); threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_address[1]
po=serve('/home/claude/orig'); pl=serve('/home/claude/design/vengrath-ui'); t=sys.argv[1]; card=int(sys.argv[2])
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce')
    o=ctx.new_page(); o.goto(f'http://127.0.0.1:{po}/{t}.html'); o.wait_for_timeout(700)
    l=ctx.new_page(); l.goto(f'http://127.0.0.1:{pl}/test/blank.html'); l.add_script_tag(url=f'http://127.0.0.1:{pl}/dist/vengrathUI.bundle.js')
    l.evaluate(f"VengrathUI.config({{fonts:false}});VengrathUI.gallery(document.body,{{theme:'{t}'}})"); l.wait_for_timeout(900)
    oa=o.locator('article:visible').nth(card);la=l.locator('vengrath-gallery article:visible').nth(card);oa.scroll_into_view_if_needed();la.scroll_into_view_if_needed();o.wait_for_timeout(50);l.wait_for_timeout(50);a=oa.screenshot();c=la.screenshot()
    A=Image.open(io.BytesIO(a)).convert('RGB');B=Image.open(io.BytesIO(c)).convert('RGB');d=ImageChops.difference(A,B)
    print(A.size,B.size,d.getbbox()); A.save('/tmp/o.png');B.save('/tmp/l.png');d.point(lambda v:255 if v>10 else 0).save('/tmp/d.png')
    b.close()
