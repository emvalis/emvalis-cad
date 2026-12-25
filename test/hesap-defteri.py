# Mesafe dengelemesi ve hesap defteri. python3 test/hesap-defteri.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{const P=[3,4],l=[[0,0],[10,0],[0,10]].map(p=>({p,s:dist(p,P)}));
    const a=mesafeDengele(l);l[2].s+=0.03;const c=mesafeDengele(l);
    D.ayar={};hesapKaydet('Deneme',['x: 1']);
    return {tam:dist(a.p,P)<1e-6&&a.m0<1e-6,hatali:c.m0>0.005&&dist(c.p,P)<0.05,
      defter:defterMetni().includes('Deneme')}}""")
    print(r, err); assert all(r.values()) and not err; b.close()
