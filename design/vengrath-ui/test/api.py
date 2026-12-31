import threading,http.server,socketserver
from playwright.sync_api import sync_playwright
ROOT='/home/claude/design/vengrath-ui'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
h=lambda *a,**k: Q(*a,directory=ROOT,**k); s=socketserver.TCPServer(('127.0.0.1',0),h); threading.Thread(target=s.serve_forever,daemon=True).start(); port=s.server_address[1]
U=f'http://127.0.0.1:{port}'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text[:160]) if m.type=='error' and 'ERR_NAME' not in m.text else None)
    pg.goto(U+'/test/blank.html')
    pg.add_script_tag(content=f"import V from '{U}/dist/vengrathUI.esm.js'; window.V=V; window.esmLoaded=true;",type='module'); pg.wait_for_function('window.esmLoaded')
    print('esm api:',pg.evaluate("[V.version,V.themes.length,V.components.length,V.groups.length]"))
    pg.evaluate("V.config({fonts:false});window.el=V.mount(document.body,'pagination',{theme:'dwarven-runes'});el.ready"); pg.wait_for_timeout(700)
    assert pg.evaluate("({mode:el.mode ?? null,card:el.card ?? null,bare:el.shadowRoot.querySelector('body').classList.contains('vui-bare')})") == {'mode': None, 'card': None, 'bare': True}
    pg.locator('vengrath-ui .pui-page-buttons button').nth(1).click(); pg.wait_for_timeout(200)
    print('pagination after click:',pg.evaluate("el.stage.innerText.replace(/\\s+/g,' ').slice(0,80)"))
    pg.evaluate("el.theme='rich-art-deco';el.ready"); pg.wait_for_timeout(600)
    print('retheme ok',pg.evaluate("el.theme+' '+!!el.stage"))
    pg.evaluate("el.remove()"); pg.wait_for_timeout(200)
    pg.evaluate("V.setTheme('opera-des-ombres');window.a=V.mount(document.body,'slider');a.ready"); pg.wait_for_timeout(700); print('default theme follows setTheme:',pg.evaluate("a.theme"))
    pg.evaluate("V.setTheme('ghoul-hour')"); pg.wait_for_timeout(1200); print('re-themed via global:',pg.evaluate("a.shadowRoot.adoptedStyleSheets.length"))
    pg.evaluate("a.remove()")
    pg.evaluate("window.arc=V.archive(document.body,{theme:'vice-city-after-dark'})"); pg.wait_for_timeout(2500)
    print('chips:',pg.evaluate("arc.shadowRoot.querySelector('vengrath-theme-picker').shadowRoot.querySelectorAll('vengrath-theme-chip').length"))
    pg.locator('vengrath-archive').locator('vengrath-theme-chip').nth(2).click(); pg.wait_for_timeout(1500)
    print('archive theme after chip click:',pg.evaluate("arc.theme"))
    pg.screenshot(path='/tmp/archive.png'); print('errors',errs); b.close()
