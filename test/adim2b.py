# D1 ve D3 denetimi: python3 test/adim2b.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""async()=>{const L=(a,b)=>({t:'L',layer:'0',p:[[...a,0],[...b,0]]}),Y=500000,X=4420000,P=(a,b)=>[Y+a,X+b];
    D.e=[L(P(-1,0),P(11,0)),L(P(10,-1),P(10,11)),L(P(11,10),P(-1,10)),L(P(0,11),P(0,-1)),L(P(5,0),P(5,10)),L(P(0,5),P(3,5))];refresh();
    const al=(a,b)=>{const h=halkaBul(D.e,[...P(a,b),0]);return h&&+area(h).toFixed(3)};
    const sonuc=[al(2,2),al(8,8),al(20,20)];
    D.e=[];setTool('PL');point([0,0,0]);await yayDegis();point([5,5,0]);point([10,0,0]);finish();
    const p=D.e[0].p;return {sonuc,uc:p.at(-1).slice(0,2),r:p.every(q=>Math.abs(Math.hypot(q[0]-5,q[1])-5)<1e-6&&q[1]>-1e-6),n:p.length}}""")
    print(r,err); assert not err and r['sonuc']==[50,50,None] and r['uc']==[10,0] and r['r'] and r['n']>80
