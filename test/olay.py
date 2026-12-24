# VM-06 olay sistemi ve blok çizimi: python3 test/olay.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""async()=>{const bekle=()=>new Promise(o=>setTimeout(o,1500)),ly=D.ly[0].n;
    const say={};for(const ad of ['degisti','cizildi','bilgi','tabakalar'])olay.dinle(ad,()=>say[ad]=1);
    D.blok={B:{taban:[500000,4400000],ic:[{t:'L',layer:ly,p:[[499990,4400000],[500010,4400000]]}]}};
    D.e=[{t:'I',layer:ly,blok:'B',p:[[500000,4400000,0]],sx:1,sy:1,rot:0},{t:'P',name:'P1',layer:ly,p:[[500050,4400050,0]]}];
    refresh();fit();await bekle();
    const [x,y]=S([499995,4400000]),px=g.getImageData(x-2,y-2,5,5).data.filter((v,i)=>i%4==3&&v>0).length;
    sel=new Set([D.e[0]]);draw();await bekle();
    return {olaylar:Object.keys(say).length,blok:px>0,bilgi:$('#info').textContent.includes('Blok: B'),kilit:!!$('#layers button')}}""")
    print(r,err)
    assert not err and r=={'olaylar':4,'blok':True,'bilgi':True,'kilit':True}
# araç seçilir seçilmez boş ekran katmanı kalkmalı (ilk tıklama kaybolmasın)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page()
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("()=>{D.e=[];setTool('sec');draw();setTool('LD');return bos.hidden}")
    print(r); assert r
