# Nokta izleme: python3 test/izleme.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("""()=>{D.e=[];view={y:500000,x:4420000,k:6};snap=true;ayar.izleme=true;ayar.dik=false;
    add({t:'P',p:[[500000,4420000,0]],name:'1'});add({t:'P',p:[[500020,4420010,0]],name:'2'});refresh();setTool('L')}""")
    kutu = g.locator('#cv').bounding_box()
    def git(y, x, dx=0, dy=0):
        a, c = g.evaluate('p=>S(p)', [y, x])
        g.mouse.move(kutu['x'] + a + dx, kutu['y'] + c + dy)
        return kutu['x'] + a + dx, kutu['y'] + c + dy
    def yaz(t):
        g.fill('#in', t); g.press('#in', 'Enter')
    s = {}
    git(500000, 4420000); g.wait_for_timeout(500)
    git(500020, 4420010); g.wait_for_timeout(500)
    s['isaret'] = g.evaluate('IZ.noktalar.length') == 2
    # iki hattın kesişimi: 1. noktanın Y'si, 2. noktanın X'i
    q = git(500000, 4420010, 3, 3)
    s['kesisim'] = g.evaluate('mouse[0]===500000 && mouse[1]===4420010 && IZ.hat.length==2')
    g.mouse.down(); g.mouse.up()
    s['tik'] = g.evaluate('pts.length==1 && pts[0][0]===500000 && pts[0][1]===4420010 && !IZ.noktalar.length')
    # izlenen noktadan yazılan mesafe
    git(500020, 4420010); g.wait_for_timeout(500)
    git(500020, 4420030, 3); yaz('7,5'.replace(',', '.'))
    s['mesafe'] = g.evaluate('(()=>{const q=D.e.at(-1).p[1];return Math.abs(q[0]-500020)<1e-6&&Math.abs(q[1]-4420017.5)<1e-6})()')
    g.keyboard.press('F10')
    s['kapat'] = g.evaluate('!ayar.izleme')
    print(s, err); assert all(s.values()) and not err; b.close()
