# VM-02 delikli alan denetimi: python3 test/delik.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{window.bildir=()=>{};const K=(a,n)=>({t:'L',closed:true,layer:'0',p:[[1000+a,1000+a,0],[1000+a+n,1000+a,0],[1000+a+n,1000+a+n,0],[1000+a,1000+a+n,0]]}),s={};
    D.e=[K(0,100),K(10,20),K(50,10)];refresh();sel=new Set(D.e);delikAc();
    const e=D.e[0];s.ac=D.e.length==1&&netAlan(e)==9500;
    sel=new Set([e]);transform(q=>[q[0]+5,q[1],q[2]]);s.tasi=e.delik[0][0][0]==1015;
    const gj=geoNesneleri();s.geo=gj[0].geometry.coordinates.length==3;
    const n=D.e.length;geoAl(gj,'ITRF/33/3');s.al=D.e.length==n+1&&netAlan(D.e.at(-1))==9500;D.e.pop();
    const f=shpYaz('a',15,gj)[0][1],v=new DataView(f.buffer,f.byteOffset);s.shp=v.getInt32(144,true)==3&&v.getInt32(148,true)==15&&f.length==108+60+12+24*15;
    sel=new Set([D.e[0]]);delikAyir();s.ayir=D.e.length==3&&!D.e[0].delik;
    step(hist,redo);s.geri=D.e.length==1&&D.e[0].delik.length==2;return s}""")
    print(r,err); assert not err and all(r.values())
