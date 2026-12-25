# Çizgi tipi düzenleyicisi: python3 test/cizgi-tipi.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];D.blok={};D.ctip={};const s={};
    const ver=(...c)=>{window.form=async()=>c.shift()};
    ver(['çit hattı','12;4;2;4']);await cizgiTipleriKomutu();
    s.yeni=DASH['çit hattı']?.length==4;
    add({t:'L',p:[[0,0,0],[10,0,0]],tip:'çit hattı'});
    ver(['çit hattı','“0” tabakasına uygula']);await cizgiTipleriKomutu();s.tabaka=D.ly[0].tip=='çit hattı';
    const m=dxfMetni(D.e);s.dxf=m.includes('CIT_HATTI')&&m.includes('LTYPE\\r\\n70\\r\\n4');
    D.e=[];D.ctip={};D.ly[0].tip='düz';ctipEsitle();s.temiz=!DASH['çit hattı'];
    readDxf(m);refresh();s.al=D.ctip.cit_hatti?.join()=='12,4,2,4'&&D.e[0].tip=='cit_hatti'&&D.ly[0].tip=='cit_hatti';
    ver(['cit_hatti','düzenle'],['sınır','6;6']);await cizgiTipleriKomutu();
    s.ad=D.e[0].tip=='sınır'&&D.ly[0].tip=='sınır'&&!DASH.cit_hatti;
    step(hist,redo);s.geri=D.e[0].tip=='cit_hatti'&&!!DASH.cit_hatti&&!DASH['sınır'];step(redo,hist);
    let red=0;for(const k of [['kesik','4;4'],['x','4'],['x','0;4']]){ver(k);try{await cizgiTipiDuzenle(null)}catch(x){red++}}s.red=red==3;
    ver(['sınır','sil']);const is_=cizgiTipleriKomutu();await new Promise(x=>setTimeout(x,200));
    document.querySelector('dialog.soru button[value=ok]').click();await is_;
    s.sil=!DASH['sınır']&&D.e[0].tip===undefined&&D.ly[0].tip=='düz';
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
