# Önceki görünüm ve 3B bakış. python3 test/gorunum-3b.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{gorunumNotAl();const ilk=view.k;view={...view,k:ilk*3};oncekiGorunum();
    D.e=[{t:'L',layer:D.ly[0].n,p:[[0,0,0],[10,10,5]]},{t:'P',layer:D.ly[0].n,p:[[5,5,2]],name:'1'}];uc3B();
    const t=izdusum([1,2,3],0,0),y=izdusum([1,2,3],0,Math.PI/2);
    return {onceki:view.k==ilk,tepe:t[0]==1&&t[1]==2,yan:Math.abs(y[1]-3)<1e-9,acik:!!document.getElementById('uc3b')}}""")
    g.keyboard.press('Escape')
    r['kapandi'] = g.evaluate("!document.getElementById('uc3b')")
    print(r, err); assert all(r.values()) and not err; b.close()
