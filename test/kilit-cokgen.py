# Kilitli tabaka ve düzgün çokgen: python3 test/kilit-cokgen.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];refresh();const s={};
    window.form=async()=>['0,0,0','4','10'];await duzgunCokgen();
    s.cokgen=D.e.length==1&&D.e[0].p.length==4&&Math.abs(dist(D.e[0].p[0],[0,0])-10)<1e-9;
    sel=new Set(D.e);layer(D.e[0].layer).kilit=true;refresh();s.kilit=sel.size==0;
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
