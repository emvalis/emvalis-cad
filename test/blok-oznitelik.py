# Öznitelikli blok, küçük resim, yerleştirme önizlemesi: python3 test/blok-oznitelik.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{D.e=[];const s={};
    D.blok={kapi:{taban:[0,0,0],ic:[{t:'L',layer:'0',p:[[0,0,0],[4,0,0],[4,3,0]]},{t:'T',layer:'0',p:[[1,1,0]],text:'No {NO}',h:1}]}};
    D.blok.dis={taban:[0,0,0],ic:[{t:'I',layer:'0',blok:'kapi',p:[[0,0,0]],sx:1,sy:1,rot:0}]};
    s.etiket=blokEtiketleri('dis').join()=='NO';
    blokEkleBaslat();s.resim=!!dlg.querySelector('canvas.blok-resim');return s}""")
    g.locator('dialog[open] button[value=ok]').click(); g.wait_for_timeout(200)
    g.locator('dialog[open] input').fill('12'); g.locator('dialog[open] button[value=ok]').click(); g.wait_for_timeout(200)
    k = g.locator('#cv').bounding_box()
    g.mouse.move(k['x'] + 300, k['y'] + 200); g.wait_for_timeout(200)
    r['onizleme'] = g.evaluate("D.e.length==0&&tool=='BI'&&!!mouse")
    g.mouse.click(k['x'] + 300, k['y'] + 200); g.wait_for_timeout(200)
    r.update(g.evaluate("""async()=>{const s={},e=D.e[0];
    s.ekle=e.oz.NO=='12'&&blokObjeleri(e)[1].text=='No 12';
    s.icice=blokObjeleri({...e,blok:'dis'})[1].text=='No 12';
    s.gis=blokDuz(D.e)[0].oz.NO=='12';
    const m=blokluDxfMetni(D.e);s.dxf=m.includes('No 12')&&!m.includes('{NO}');
    setTool('sec');sel=new Set([e]);
    window.form=async(a,F)=>F.map(f=>f.ad=='NO'?'15':String(f.deger));
    dlg.innerHTML='<button value=ok></button>';await ozellikler();
    s.duzenle=D.e[0].oz.NO=='15';
    sel=new Set(D.e);await patlat();s.patlat=D.e.some(x=>x.text=='No 15')&&D.e.every(x=>x.oz.NO=='15');
    return s}"""))
    print(r, err); assert all(r.values()) and not err; b.close()
