# VM-02 eliptik yay denetimi: python3 test/elips-yay.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    # araç: gerçek fare tıklamasıyla çizim ve seçim
    g.evaluate("()=>{D.e=[];refresh();view={y:50,x:50,k:6};snap=false;setTool('EY')}")
    def tikla(q):
        x, y = g.evaluate("q=>{const[a,b]=S(q),r=cv.getBoundingClientRect();return[r.x+a,r.y+b]}", q)
        g.mouse.click(x, y); g.wait_for_timeout(60)
    for q in [[50,50],[80,50],[50,60],[80,50],[50,60]]: tikla(q)
    ciz = g.evaluate("(()=>{const e=D.e[0];return D.e.length==1&&elipsYayi(e)&&Math.abs(e.a0)<0.02&&Math.abs(e.a1-Math.PI/2)<0.02})()")
    r = g.evaluate("""async()=>{const s={},yakin=(a,b,t=1e-6)=>Math.hypot(a[0]-b[0],a[1]-b[1])<t;
    const yeni=()=>{D.e=[];add({t:'E',layer:'0',p:[[100,100,0]],rx:10,ry:30,rot:20,a0:0.3,a1:2});refresh();return D.e[0]};
    const uc=e=>[elipsNokta(e,e.a0),elipsNokta(e,e.a1)];
    let e=yeni(),[A,B]=uc(e);
    // aynalama: uçlar yer değiştirerek aynalanır
    sel=new Set([e]);transform(q=>[200-q[0],q[1],q[2]],1,a=>Math.PI-a,true,false);
    const [C,E2]=uc(D.e[0]);s.ayna=yakin(C,[200-B[0],B[1]])&&yakin(E2,[200-A[0],A[1]]);
    // DXF gidiş-dönüş (ry > rx durumu)
    e=yeni();[A,B]=uc(e);let m;const d0=window.down;window.down=(n,t)=>m=t;$('#dxf').onclick();window.down=d0;
    D.e=[];readDxf(m);const f=D.e[0];s.dxf=D.e.length==1&&elipsYayi(f)&&yakin(uc(f)[0],A)&&yakin(uc(f)[1],B);
    e=yeni();[A,B]=uc(e);s.yakalama=ucOrtaMerkez(yakindakiler(...S(A))).some(q=>yakin(q,A));
    s.gis=geoNesneleri()[0].geometry.type=='LineString';
    sel=new Set(D.e);dlg.innerHTML='<button value=ok></button>';window.form=async(a,F)=>F.map(x=>x.deger);await ozellikler();
    s.ozellik=Math.abs(D.e[0].a0-0.3)<1e-4&&Math.abs(D.e[0].a1-2)<1e-4;
    e=yeni();[A,B]=uc(e);const L=elipsCevre(e);sel=new Set(D.e);await patlat();const l=D.e[0];
    s.patlat=l.t=='L'&&!l.closed&&!('a0' in l)&&yakin(l.p[0],A)&&yakin(l.p.at(-1),B)&&Math.abs(l.p.slice(1).reduce((t,q,i)=>t+dist(l.p[i],q),0)-L)<0.05;
    draw();return s}""")
    r['cizim'] = ciz
    print(r, err); assert not err and all(r.values())
