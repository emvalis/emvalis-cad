# Adlı yazı stilleri: python3 test/yazi-stil.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];D.blok={};D.ystil={};D.ystilEtkin='';const s={};
    const ver=(...c)=>{window.form=async()=>c.shift()};
    ver(['baslik','3','serif','orta','1']);await yaziStilleri();
    s.yeni=D.ystil.baslik.h==3&&D.ystilEtkin=='baslik';
    ver(['A','3','serif','orta','1']);await ARAC.T([0,0,0]);
    ver(['B','9','serif','orta','1']);await ARAC.T([0,5,0]);
    s.bagli=D.e[0].stil=='baslik'&&D.e[1].stil===undefined&&D.e[1].h==9;
    ver(['baslik','düzenle'],['ana','5','Arial','sol','1']);await yaziStilleri();
    s.guncel=D.e[0].h==5&&D.e[0].stil=='ana'&&D.e[1].h==9&&D.ystilEtkin=='ana'&&!D.ystil.baslik;
    step(hist,redo);s.geri=D.e[0].h==3&&!!D.ystil.baslik;step(redo,hist);s.yinele=D.e[0].h==5&&!!D.ystil.ana;
    sel=new Set([D.e[1]]);ver(['ana','1 seçili yazıya uygula ve etkin yap']);await yaziStilleri();
    s.uygula=D.e[1].h==5&&D.e[1].stil=='ana';
    sel=new Set([D.e[1]]);ver(['2','serif','sol','1']);await yaziStili();s.ayir=D.e[1].stil===undefined;
    ver(['ana','sil']);const is_=yaziStilleri();await new Promise(x=>setTimeout(x,200));document.querySelector('dialog.soru button[value=ok]').click();await is_;s.sil=!D.ystil.ana&&D.e[0].h==5&&D.e[0].stil===undefined&&D.ystilEtkin=='';
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
