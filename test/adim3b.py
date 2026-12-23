# A4 (çoklu çizgi yayları) denetimi: python3 test/adim3b.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const Y=500000,X=4420000,P=(a,b,z=7)=>[Y+a,X+b,z];
    const yay=yayNoktalari(P(10,0),P(15,5),P(20,0));
    D={ly:[{n:'0',c:'#ffffff',v:true}],e:[{t:'L',layer:'0',closed:true,p:[P(0,0),...yay,P(30,0),P(30,-10),P(0,-10)]},{t:'L',layer:'0',closed:true,p:[P(0,0),P(10,0),P(10,10),P(0,10)]}]};refresh();
    const a0=area(D.e[0].p),n0=D.e[0].p.length;let dxf;down=(n,t)=>dxf=t;$('#dxf').onclick();
    D={ly:D.ly,e:[]};readDxf(dxf);const s=dxf.split('\\r\\n');
    return {yayKod:s.filter((v,i)=>v=='42'&&i%2==0).length,alanFark:Math.abs(area(D.e[0].p)-a0)<0.001,kose:D.e[1].p.length,kot:D.e[0].p[3][2],n0,dxf}}""")
    open('/tmp/y.dxf','w',newline='').write(r.pop('dxf')); n0=r.pop('n0')
    print(r,n0,err); assert not err and r=={'yayKod':1,'alanFark':True,'kose':4,'kot':7}
