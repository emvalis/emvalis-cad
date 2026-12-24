# VM-02 kapalı spline denetimi: python3 test/spline-kapali.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{let son='';window.bildir=m=>son=String(m);const s={};
    D.e=[];refresh();setTool('SK');for(const q of [[0,0,0],[20,0,0],[20,20,0],[0,20,0]])ARAC.SK(q);finish();
    const e=D.e[0],q=parcalar(e),A=area(q);
    s.olustu=D.e.length==1&&e.t=='SP'&&e.closed&&e.p.length==4&&dist(q[0],q.at(-1))<1e-9&&A>400;
    sel=new Set([e]);info();s.bilgi=$('#info').textContent.includes(A.toFixed(2));
    ARAC.AL([10,10]);s.alanSor=son.includes(A.toFixed(2));
    s.gis=geoNesneleri()[0].geometry.type=='Polygon';
    window.form=async()=>['çizgi','2','0'];await tara();s.tarama=taramaCizgileri(e).length>5;draw();
    let m;const d0=window.down;window.down=(n,t)=>m=t;$('#dxf').onclick();window.down=d0;
    const c=taramaCizgileri(e).length;D.e=[];readDxf(m);const f=D.e.find(x=>x.t=='SP');
    s.dxf=!!f&&f.closed&&f.p.length==4&&D.e.length==c+1;
    D.e=[];setTool('SK');ARAC.SK([0,0,0]);ARAC.SK([5,0,0]);finish();s.ikiNokta=D.e.length==0;
    return s}""")
    print(r, err); assert not err and all(r.values())
