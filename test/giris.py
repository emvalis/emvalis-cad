# Hesap makinesi, semt kilidi, mesafe girişi: python3 test/giris.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    def yaz(t):
        g.fill('#in', t); g.press('#in', 'Enter')
    s = {}
    g.evaluate("()=>{D.e=[];refresh();setTool('L')}")
    yaz('=12,5*3'); s['hesap'] = '37.5' in g.inner_text('#hint')
    yaz('100,100'); yaz('<100'); yaz('5+5'); 
    s['mesafe'] = g.evaluate("()=>{const q=pts.at(-1)||D.e.at(-1).p.at(-1);return Math.abs(q[0]-110)<1e-6&&Math.abs(q[1]-100)<1e-6}")
    print(s, err); assert all(s.values()) and not err; b.close()
