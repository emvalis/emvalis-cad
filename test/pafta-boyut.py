# Pafta: kâğıt, yön, sığdırma. python3 test/pafta-boyut.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{window.print=()=>{};D.e=[{t:'L',layer:D.ly[0].n,p:[[1000,2000,0],[1250,2100,0]]}];
    window.form=async()=>['0','A2','Deneme','yatay'];await pafta();
    const d=document.getElementById('pafta'),s=d.querySelector('svg'),x=paftaSigdir(574,380);
    return {kagit:d.innerHTML.includes('A2 landscape')&&s.getAttribute('width')=='574mm',
      olcek:x.o==500&&x.merkez[0]==1125&&x.merkez[1]==2050}}""")
    print(r, err); assert all(r.values()) and not err; b.close()
