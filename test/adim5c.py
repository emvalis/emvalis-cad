# J5 denetimi: python3 test/adim5c.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const P=(a,b)=>[500000+a,4400000+b,0],K=x=>({t:'L',layer:'0',closed:true,p:[P(x,0),P(x+10,0),P(x+10,20),P(x,20)],oz:{ada:'1',parsel:String(x),tapu_alani:200}});
    D.e=[K(0),K(10)];refresh();sel=new Set(D.e);[...cubuk.querySelectorAll('details button')].find(b=>b.textContent=='Yola terk').click();
    return new Promise(ok=>setTimeout(()=>{for(const q of [P(-5,3),P(25,3),P(0,-2)])point(q);
      const d=dengele([333.333,333.333,333.334],1001,0),d2=dengele([100,200],300.01,2);
      ok({n:D.e.length,terk:D.e.filter(e=>e.layer=='YOLA TERK').map(e=>area(e.p)),kalan:D.e.filter(e=>e.layer=='0').map(e=>[area(e.p),e.oz.tapu_alani]),d:d.reduce((a,b)=>a+b),d2:+d2.reduce((a,b)=>a+b).toFixed(2)})},200))}""")
    print(r,err)
    assert not err and r=={'n':4,'terk':[30,30],'kalan':[[170,170],[170,170]],'d':1001,'d2':300.01}
