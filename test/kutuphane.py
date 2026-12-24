# Blok kütüphanesi, istatistik, blokların GIS çıktısı, tarama açısı: python3 test/kutuphane.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];D.blok={};refresh();const s={};
    add({t:'L',p:[[0,0,0],[10,0,0],[10,10,0]],closed:true,tarama:{desen:'çizgi',ara:1,aci:45}});
    sel=new Set(D.e); window.form=async()=>['a','0,0,0']; await blokYap();
    s.gis=geoNesneleri().length==1&&geoNesneleri()[0].properties.blok=='a';
    window.form=async()=>['a (1 adet)','Yeniden adlandır','b']; await blokKutuphane();
    s.ad=!!D.blok.b&&!D.blok.a&&D.e[0].blok=='b';
    window.form=async()=>['b (1 adet)','Sil','']; try{await blokKutuphane();s.koru=false}catch(x){s.koru=true}
    D.e=[]; window.bildir=m=>{window.m=m}; window.form=async()=>['b (0 adet)','Kullanılmayanları temizle',''];
    await blokKutuphane(); s.temiz=!D.blok.b;
    add({t:'L',p:[[0,0,0],[1,0,0],[1,1,0]],closed:true,tarama:{desen:'çizgi',ara:1,aci:45}});
    sel=new Set(D.e); transform(q=>q,1,x=>x+Math.PI/2,false,false);
    s.tarama=Math.abs(D.e[0].tarama.aci-135)<1e-6;
    istatistik(); s.ist=window.m.includes('Toplam nesne: 1');
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
