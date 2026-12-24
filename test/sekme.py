# Sekme, proje özellikleri, birleştirme: python3 test/sekme.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width':1280,'height':720}); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{const s={};window.bildir=()=>{};
    add({t:'P',p:[[1,1,0]]});await projeYaz('bir');await projeGec(null);
    D.blok={k:{taban:[0,0,0],ic:[{t:'P',layer:'0',p:[[0,0,0]]}]}};add({t:'I',p:[[0,0,0]],blok:'k',sx:1,sy:1,rot:0});await projeYaz('iki');
    s.sekme=projeSeridi.children.length==2;
    projeEkle({ly:[{n:'yeni',c:'#fff',v:true}],blok:{k:{taban:[0,0,0],ic:[]}},e:[{t:'I',layer:'yeni',blok:'k',p:[[5,5,0]]}]});
    s.birlestir=D.e.length==2&&D.e[1].blok=='k_2'&&!!D.blok.k_2&&D.ly.some(l=>l.n=='yeni');
    window.form=async()=>['not','ben'];await projeOzellikleri();s.ozellik=D.ayar.bilgi.hazirlayan=='ben';
    projeSeridi.children[0].click();await new Promise(x=>setTimeout(x,300));s.gecis=D.ad=='bir'&&D.e.length==1;
    return s}""")
    g.screenshot(path='/tmp/sekme.png'); print(r, err); assert all(r.values()) and not err; b.close()
