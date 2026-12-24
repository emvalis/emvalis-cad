# VM-02 delik: alan cetveli ve krokisinde iç halkalar: python3 test/delik-rapor.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{const s={},k=(a,b,c,d)=>[[a,b,0],[c,b,0],[c,d,0],[a,d,0]];
    D={ly:[{n:'0',c:'#ffffff',v:true}],e:[{t:'L',layer:'0',closed:true,p:k(0,0,100,100),delik:[k(30,30,70,70),k(5,5,15,15)]}]};refresh();sel=new Set(D.e);
    const e=D.e[0],c=cetvel(e);
    s.satir=c.length==15&&c[0][0].startsWith('Dış')&&c[5][0].includes('1600.00')&&c[10][0].includes('100.00');
    s.adlar=new Set(c.filter(x=>x[1]).map(x=>x[0])).size==12;
    raporAc('r');
    const h=document.querySelector('#rapor');
    s.kroki=h.querySelectorAll('.kroki polygon').length==3&&h.querySelectorAll('.kroki circle').length==12&&h.textContent.includes('8300.00');
    const y=alanYazisiYeri(e);s.yazi=halkaIcinde(y,e.p)&&!e.delik.some(d=>halkaIcinde(y,d));
    let csv;window.down=(n,t)=>csv=t;h.querySelector('#rcsv').click();s.csv=csv.includes('İç sınır 2');
    delete e.delik;s.deliksiz=cetvel(e).length==4;
    return s}""")
    g.evaluate("()=>{D.e[0].delik=[[[30,30,0],[70,30,0],[70,70,0],[30,70,0]]];rp.close();raporAc('r')}")
    g.locator('#rapor').screenshot(path='/tmp/k.png')
    print(r, err); assert not err and all(r.values())
