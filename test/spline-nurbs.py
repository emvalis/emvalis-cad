# VM-02 NURBS spline denetimi: python3 test/spline-nurbs.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{window.bildir=()=>{};const s={},yakin=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6;
    // çeyrek daire: 2. derece, ağırlıklı NURBS; her noktası yarıçap 10 üzerinde olmalı
    const g2=[0,'SECTION',2,'ENTITIES',0,'SPLINE',8,'0',70,12,71,2,72,6,73,3,74,0,40,0,40,0,40,0,40,1,40,1,40,1,
      41,1,41,Math.SQRT1_2,41,1,10,10,20,0,30,0,10,10,20,10,30,0,10,0,20,10,30,0,0,'ENDSEC',0,'EOF'].join('\\r\\n');
    D.e=[];readDxf(g2);let e=D.e[0];const daire=x=>splineEgri(x).every(q=>Math.abs(Math.hypot(q[0],q[1])-10)<1e-6);
    s.al=D.e.length==1&&e.t=='SP'&&!!e.nurbs&&e.p.length==3&&daire(e);
    const y=ucOrtaMerkez([e]);s.yakalama=y.length==2&&!y.some(q=>yakin(q,[10,10]));
    refresh();let m;const d0=window.down;window.down=(n,t)=>m=t;$('#dxf').onclick();window.down=d0;
    D.e=[];readDxf(m);s.geri=D.e.length==1&&!!D.e[0].nurbs&&daire(D.e[0]);
    refresh();sel=new Set(D.e);transform(q=>[q[0]+5,q[1],q[2]]);s.tasi=splineEgri(D.e[0]).every(q=>Math.abs(Math.hypot(q[0]-5,q[1])-10)<1e-6);
    draw();return s}""")
    print(r, err); assert not err and all(r.values())
