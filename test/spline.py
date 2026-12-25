# VM-02 spline nesnesi denetimi: python3 test/spline.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];refresh();setTool('SP');
    for(const q of [[0,0,0],[10,8,0],[20,0,0],[30,8,0]])ARAC.SP(q);
    finish();
    const e=D.e[0],s={};
    s.olustu=D.e.length==1&&e.t=='SP'&&e.p.length==4;
    s.egri=splineNoktalari(e.p).length>20;
    sel=new Set([e]);
    transform(q=>[q[0]+5,q[1]+2,q[2]],1,x=>x,false,false);
    s.tasi=e.p[0][0]==5&&e.p[0][1]==2;
    let m;window.down=(n,t)=>m=t;$('#dxf').click();
    s.dxf=m.includes('\\nSPLINE\\r\\n')&&(m.slice(m.indexOf('\\nSPLINE\\r\\n')).split('\\nENDSEC')[0].match(/\\n11\\r\\n/g)||[]).length==4;
    D.e=[];readDxf(m);
    const e2=D.e.find(x=>x.t=='SP');
    s.dxfAl=!!e2&&e2.p.length==4&&Math.abs(e2.p[0][0]-5)<1e-6&&Math.abs(e2.p[1][1]-10)<1e-6;
    step(hist,redo);step(hist,redo);
    s.geri=D.e.length==0;
    draw();return s}""")
    print(r, err); assert not err and all(r.values())
