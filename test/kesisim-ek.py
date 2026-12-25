# Kenar kestirme, doğru–daire, iki nokta. python3 test/kesisim-ek.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{const y=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6;
    const [sag,sol]=kenarKestirme([0,0],5,[0,6],5),c=dogruDaire([-10,3],[10,3],[0,0],5);
    let hata=false;try{kenarKestirme([0,0],1,[10,0],1)}catch{hata=true}
    return {kenar:y(sag,[4,3])&&y(sol,[-4,3]),daire:y(c[0],[-4,3])&&y(c[1],[4,3]),hata,
      bilgi:ikiNoktaMetni([0,0,0],[3,4,1]).includes('Eğim: %20.00')}}""")
    print(r, err); assert all(r.values()) and not err; b.close()
