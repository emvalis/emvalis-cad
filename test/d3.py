# Yaklaşık datum dönüşümü uyarısı: python3 test/d3.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1366,'height':800}); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""async()=>{const s={},var_=()=>!!$('#datum-uyari'),bas=()=>{D={ly:[{n:'0',c:'#ffffff',v:true}],e:[{t:'P',layer:'0',name:'1',p:[[500000,4420000,0]]}]};refresh()};
    bas();datum(39,33,0,'ITRF','ITRF');s.ayniDatum=!var_();
    form=async()=>['ED50/33/3','ITRF/33/3'];
    const bekle=()=>new Promise(r=>setTimeout(r,50)),don=async cevap=>{const is=datumDilim();await bekle();const d=$('dialog.soru[open]');if(d)d.querySelector(`button[value=${cevap}]`).click();await is;return !!d};
    s.vazgec=await don('no')&&D.e[0].p[0][0]==500000&&!var_();
    s.devam=await don('ok')&&D.e[0].p[0][0]!=500000&&var_();
    await bekle();document.querySelectorAll('dialog.soru[open] button[value=ok]').forEach(x=>x.click());await bekle();
    s.gorunur=$('#datum-uyari').offsetWidth>0;
    const kaydetP=async dx=>{form=async()=>['kaydet','Position Vector',dx,-98,-121,0,0,0,0].map(String);await datumParametre()};
    await kaydetP(-87);s.varsayilan=var_()&&!D.ayar.helmert;
    await kaydetP(-84);s.kalkar=!var_();
    form=async()=>['ED50/33/3','ITRF/33/3'];s.parametreli=!(await don('ok'))&&!var_();
    return s}""")
    print(r,err); assert not err and all(r.values())
