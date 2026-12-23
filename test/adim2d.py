# E1 denetimi: python3 test/adim2d.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const L=(...p)=>({t:'L',layer:'0',p:p.map(q=>[...q,0])}),f=v=>+v.toFixed(4),yatay=L([-10,0],[10,0]);
    const daire={t:'C',layer:'0',p:[[0,0,0]],r:5};
    const c=budaObje(daire,[0,5,0],[yatay])[0];
    const kare={...L([0,0],[10,0],[10,10],[0,10]),closed:true};
    const k=budaObje(kare,[10,5,0],[L([5,-1],[5,11])])[0];
    const yay={t:'A',layer:'0',p:[[0,0,0]],r:5,a0:Math.PI/4,a1:Math.PI/2};
    const u=uzatObje(yay,[5*Math.cos(.8),5*Math.sin(.8),0],[yatay])[0];
    D.e=[L([0,0],[10,0]),L([0,2],[10,2]),L([6,-1],[6,3])];refresh();
    const n=citUygula([8,-1,0],[8,3,0],budaObje);
    return {daire:[c.t,f(c.a0/Math.PI),f(c.a1/Math.PI)],kare:[k.closed,k.p.map(q=>q.slice(0,2))],yay:[f(u.a0),f(u.a1/Math.PI)],cit:[n,D.e.slice(0,2).map(e=>e.p.at(-1)[0])]}}""")
    print(r,err)
    assert not err and r=={'daire':['A',1,0],'kare':[False,[[5,10],[0,10],[0,0],[5,0]]],'yay':[0,0.5],'cit':[2,[6,6]]}
