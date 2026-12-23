# VM-02 lider denetimi: python3 test/lider.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    xy=g.evaluate("""()=>{D.e=[];refresh();view={y:30,x:30,k:6};snap=false;window.form=async()=>['Rögar','2'];setTool('LD');
    const r=cv.getBoundingClientRect();return[[20,20],[40,40]].map(n=>{const[a,c]=S(n);return[r.x+a,r.y+c]})}""")
    for q in xy: g.mouse.click(*q); g.wait_for_timeout(100)
    r=g.evaluate("""()=>{const s={ekle:D.e.length==1&&D.e[0].lider.yazi=='Rögar'};
    let m;window.down=(n,t)=>m=t;$('#dxf').click();s.dxf=m.includes('TEXT')&&(m.match(/\\nPOLYLINE\\r?\\n/g)||[]).length==3;
    step(hist,redo);s.geri=D.e.length==0;return s}""")
    print(r,err); assert not err and all(r.values())
