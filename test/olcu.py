# VM-02 ölçü nesnesi denetimi: python3 test/olcu.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""async()=>{D.e=[];refresh();setTool('OL');for(const q of [[0,0,0],[30,0,0],[10,5,0]])ARAC.OL(q);
    const e=D.e[0],yazi=()=>olcuObjeleri(D.e[0]).at(-1),s={tek:D.e.length==1&&yazi().text=='30.00'&&yazi().p[0][1]==5};
    e.p[1]=[40,0,0];s.guncel=yazi().text=='40.00'&&yazi().p[0][1]==5;
    let m;window.down=(n,t)=>m=t;$('#dxf').click();s.dxf=(m.match(/\\nPOLYLINE\\r?\\n/g)||[]).length==3&&m.includes('40.00');
    sel=new Set([D.e[0]]);await patlat();s.patlat=D.e.length==4;step(hist,redo);s.geri=D.e.length==1&&!!D.e[0].olcu;draw();return s}""")
    print(r,err); assert not err and all(r.values())
