# VM-02 grup denetimi: python3 test/grup.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    xy=g.evaluate("""()=>{const L=y=>({t:'L',layer:'0',p:[[10,y,0],[40,y,0]]});D.e=[L(10),L(30),L(50)];refresh();
    view={y:30,x:30,k:6};snap=false;sel=new Set(D.e.slice(0,2));grupla();sel=new Set();setTool('sec');draw();
    const[a,c]=S([20,10]),r=cv.getBoundingClientRect();return[r.x+a,r.y+c]}""")
    g.mouse.click(*xy)
    r=g.evaluate("""()=>{const s={sec:sel.size==2};transform(q=>[q[0]+100,q[1],q[2]],1,x=>x,false,true);
    s.kopya=D.e.length==5&&D.e[3].grup==D.e[4].grup&&D.e[3].grup!=D.e[0].grup;
    diziKopyala([q=>[q[0],q[1]+100,q[2]],q=>[q[0],q[1]+200,q[2]]]);
    s.dizi=D.e.length==9&&D.e[5].grup==D.e[6].grup&&D.e[5].grup!=D.e[7].grup;
    sel=new Set(D.e.slice(0,2));grupCoz();s.coz=!D.e[0].grup&&!D.e[1].grup;step(hist,redo);s.geri=!!D.e[0].grup;return s}""")
    print(r,err); assert not err and all(r.values())
