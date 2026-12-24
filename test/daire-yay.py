# Daire/yay yöntemleri ve revizyon bulutu: python3 test/daire-yay.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{D.e=[];refresh();const s={};
    const ciz=(t,...n)=>{setTool(t);n.forEach(q=>ARAC[t](q));return D.e.at(-1)};
    let e=ciz('C2',[0,0],[10,0]);s.c2=e.r==5&&e.p[0][0]==5;
    e=ciz('C3',[500010,4400000],[500000,4400010],[499990,4400000]);s.c3=Math.abs(e.r-10)<1e-6&&Math.abs(e.p[0][0]-500000)<1e-6;
    e=ciz('YM',[0,0],[5,0],[0,9]);s.yay=e.r==5&&Math.abs(e.a1-Math.PI/2)<1e-9;
    e=ciz('RB',[0,0],[40,20]);s.bulut=e.closed&&e.p.length>40;
    s.sekme=[...sekmeler.children].some(x=>x.textContent=='Eğri');
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
