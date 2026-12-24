# Yedek, kurtarma, şablon, kaydet uyarısı: python3 test/yedek.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{const s={};window.bildir=()=>{};
    add({t:'P',p:[[1,1,0]]});mark();s.uyari=dosyayaKaydedilmedi;
    await yedekAl();D.e=[];
    window.form=async(t,F)=>[F[0].secenek[0]];await yedekKurtar();s.kurtar=D.e.length==1;
    ensure('ozel');window.form=async()=>['şablon olarak kaydet','-','t1'];await sablon();
    window.form=async()=>['şablondan yeni çizim','t1',''];await sablon();
    s.sablon=D.e.length==0&&D.ly.some(l=>l.n=='ozel');
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
