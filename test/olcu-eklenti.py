# DXF ölçü alma ve eklenti kaydı: python3 test/olcu-eklenti.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{D.e=[];const s={};
    const dim={0:'DIMENSION',8:'OLCU',70:'1',10:'10',20:'5',13:'0',23:'0',14:'10',24:'0'};
    readDxf(['0','SECTION','2','ENTITIES',...Object.entries(dim).flat(),'0','ENDSEC','0','EOF'].join('\\n'));
    const e=D.e[0];
    s.olcu=!!e&&e.olcu===true&&Math.abs(e.p[2][1]-5)<1e-9&&Math.abs(e.p[3][0])<1e-9;
    eklentiKur({ad:'x',komutlar:[{ad:'Deneme',calistir(){}}]});
    s.eklenti=!!EKLENTILER.x;
    try{eklentiKur({ad:'x'});s.tek=false}catch(h){s.tek=true}
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
