# DZ-01 dönüştürme araçları: python3 test/donustur.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const P=(a,b)=>[500000+a,4400000+b,0];
    const kur=()=>{D.e=[{t:'L',layer:'0',p:[P(1,0),P(2,0)]},{t:'A',layer:'0',p:[P(0,0)],r:1,a0:0,a1:Math.PI/2}];refresh();sel=new Set(D.e)};
    const y=p=>[+(p[0]-500000).toFixed(3),+(p[1]-4400000).toFixed(3)],yaz=()=>D.e.map(e=>e.p.map(y));
    const yap=(t,q)=>{kur();setTool(t);q.forEach(x=>point(P(...x)))};
    const s={};
    yap('RD',[[0,0],[5,0],[0,7]]);s.don=[yaz()[0],+D.e[1].a0.toFixed(4)];
    yap('RO',[[0,0],[2,0],[6,0]]);s.olc=[yaz()[0],D.e[1].r];
    yap('MK',[[0,0],[0,5]]);s.ayna=[D.e.length,yaz()[0],yaz()[2]];
    yap('CK',[[0,0],[0,10],[0,20]]);s.kopya=[D.e.length,sel.size,tool,yaz()[2][0],yaz()[4][0]];
    mouse=P(0,30);draw();finish();setTool('sec');
    step(hist,redo);s.geri=D.e.length;
    yap('RD',[[0,0],[0,0]]);s.ayni=pts.length;
    sel.clear();setTool('MK');s.secimsiz=tool;return s}""")
    g.wait_for_timeout(300)
    print(r,err)
    assert not err
    assert r=={'don':[[[0,1],[0,2]],1.5708],'olc':[[[3,0],[6,0]],3],'ayna':[4,[[1,0],[2,0]],[[-1,0],[-2,0]]],
      'kopya':[6,2,'CK',[1,10],[1,20]],'geri':4,'ayni':1,'secimsiz':'sec'}
