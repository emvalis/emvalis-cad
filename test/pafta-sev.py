# Pafta çerçevesi ve şev taraması: python3 test/pafta-sev.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];refresh();const s={};view={y:0,x:0,k:6};
    window.form=async()=>['A3 yatay','1000','deneme'];await paftaCercevesi();
    s.pafta=D.e.length==6&&Math.abs(D.e[0].p[1][0]-D.e[0].p[0][0]-420)<1e-9;
    D.e=[];add({t:'L',p:[[0,10,0],[20,10,0]]});add({t:'L',p:[[0,0,0],[20,0,0]]});sel=new Set(D.e);
    window.form=async()=>['2','ilk seçilen'];await sevTarama();
    const c=D.e.slice(2);s.sev=c.length==10&&dist(c[0].p[0],c[0].p[1])==10&&dist(c[1].p[0],c[1].p[1])==5;
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
