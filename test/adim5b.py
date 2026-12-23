# J3, J4 denetimi: python3 test/adim5b.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const P=(a,b)=>[500000+a,4400000+b,0],K=[P(0,0),P(100,0),P(100,100),P(0,100)],al=l=>l.map(q=>+area(q).toFixed(1));
    const par=yonluIfraz(K,P(50,0),'paralel','alan',[2000,3000]),dik=yonluIfraz(K,P(10,0),'dik','cephe',[20,30]),ters=yonluIfraz([...K].reverse(),P(50,0),'paralel','alan',[2000]);
    const yamuk=yonluIfraz([P(0,0),P(100,0),P(80,60),P(10,40)],P(5,0),'dik','eşit parça',[4]);
    const kare=x=>({t:'L',layer:'0',closed:true,p:[P(x,0),P(x+10,0),P(x+10,10),P(x,10)],oz:{ada:'1',parsel:String(x),tapu_alani:100}});
    D.e=[kare(0),kare(20),kare(10)];refresh();sel=new Set(D.e);[...cubuk.querySelectorAll('details button')].find(b=>b.textContent=='Tevhit').click();
    return {par:al(par),parY:Math.max(...par[0].map(p=>p[1]))-4400000,dik:al(dik),dikX:Math.max(...dik[0].map(p=>p[0]))-500000,ters:al(ters),yamuk:new Set(al(yamuk)).size,tev:[D.e.length,area(D.e[0].p),D.e[0].oz]}}""")
    print(r,err)
    assert not err and r=={'par':[2000,3000,5000],'parY':20,'dik':[2000,3000,5000],'dikX':20,'ters':[2000,8000],'yamuk':1,'tev':[1,300,{'ada':'1','tapu_alani':300}]}
