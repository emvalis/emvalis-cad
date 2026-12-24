# VM-02 elips: alan sor, patlat, tarama denetimi: python3 test/elips2.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{let son='';window.bildir=m=>son=String(m);const s={};
    D.e=[];add({t:'E',layer:'0',p:[[100,100,5]],rx:30,ry:10,rot:50});refresh();
    ARAC.AL([100,100]);s.alan=son.includes((Math.PI*300).toFixed(2))&&son.includes('133.6');
    son='';ARAC.AL([121,79]);s.disarisi=son=='';
    sel=new Set(D.e);window.form=async()=>['çizgi','2','45'];await tara();
    const e=D.e[0],c=taramaCizgileri(e);
    s.tarama=c.length>5&&c.flat().every(q=>elipsIcinde(q,{...e,rx:30.002,ry:10.002}));
    draw();
    let m;const down0=window.down;window.down=(n,t)=>m=t;$('#dxf').onclick();window.down=down0;
    s.dxf=m.includes('\\nELLIPSE\\r\\n')&&m.split('\\nPOLYLINE\\r\\n').length-1==c.length;
    sel=new Set(D.e);await patlat();const a=D.e[0];
    s.patlat=D.e.length==1&&a.t=='L'&&a.closed&&!('rx' in a)&&!!a.tarama&&a.p[0][2]==5&&Math.abs(area(a.p)-Math.PI*300)<0.1;
    sel=new Set(D.e);await patlat();s.kenar=D.e.length==a.p.length;
    step(hist,redo);step(hist,redo);s.geri=D.e[0].t=='E';
    sel=new Set(D.e);taramaSil();s.sil=!D.e[0].tarama;
    return s}""")
    print(r, err); assert not err and all(r.values())
