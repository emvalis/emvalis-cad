# VM-02 elipste delik denetimi: python3 test/elips-delik.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{let son='';window.bildir=m=>son=String(m);const s={};
    const E=(y,rx,ry,ek)=>({t:'E',layer:'0',p:[[y,1000,0]],rx,ry,rot:30,...ek});
    const kur=(...l)=>{D.e=[];l.forEach(add);refresh();sel=new Set(D.e)};
    const alan=Math.PI*(50*30-10*10);
    kur(E(1000,50,30),E(1000,10,10));delikAc();const e=D.e[0];
    s.ac=D.e.length==1&&e.t=='L'&&!('rx' in e)&&e.delik.length==1&&Math.abs(netAlan(e)-alan)<0.5;
    let m;const d0=window.down;window.down=(n,t)=>m=t;$('#dxf').onclick();window.down=d0;
    D.e=[];readDxf(m);s.dxf=D.e.length==1&&D.e[0].delik?.length==1&&Math.abs(netAlan(D.e[0])-alan)<0.5;
    kur(E(1000,50,30),E(1000,10,10));delikAc();step(hist,redo);s.geri=D.e.length==2&&D.e.every(x=>x.t=='E');
    // uygun olmayan seçimde hiçbir şey değişmez
    kur(E(1000,50,30),E(1200,10,10));let once=JSON.stringify(D.e);delikAc();s.disarida=JSON.stringify(D.e)==once&&son!='';
    kur(E(1000,50,30),E(1000,10,10,{a0:0,a1:2}));once=JSON.stringify(D.e);delikAc();s.yay=JSON.stringify(D.e)==once;
    return s}""")
    print(r, err); assert not err and all(r.values())
