# Öznitelik, kot, benzer seçme, olay: python3 test/oznitelik.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];const s={};let n=0;olay.dinle('degisti',()=>n++);
    add({t:'L',p:[[0,0,0],[1,0,0]]});add({t:'L',p:[[0,1,0],[1,1,0]]});add({t:'P',p:[[5,5,0]]});
    s.olay=n>0;
    sel=new Set([D.e[0]]);benzerSec();s.benzer=sel.size==2;
    window.form=async()=>['12,5'];await kotVer();s.kot=D.e[0].p[1][2]==12.5&&D.e[2].p[0][2]==0;
    sel=new Set([D.e[0]]);window.form=async()=>['malik=Ali\\nkat=3'];await oznitelikDuzenle();s.oz=D.e[0].oz.malik=='Ali'&&D.e[0].oz.kat=='3';
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
