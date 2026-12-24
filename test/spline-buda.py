# VM-02 spline buda/uzat denetimi: python3 test/spline-buda.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{window.bildir=()=>{};const s={};
    const P=[[0,0,0],[20,15,0],[45,-5,0],[70,10,0]],SP=()=>({t:'SP',layer:'0',p:structuredClone(P)});
    const dik=y=>({t:'L',layer:'0',p:[[y,-50,0],[y,50,0]]});
    // Bezier dönüşümü ekrandaki eğriyle birebir aynı (açık ve kapalı)
    s.ayni=[false,true].every(k=>{const n=nurbsHali({...SP(),closed:k});return splineNoktalari(P,k).every((q,i)=>dist(q,nurbsNokta(n,i/16))<1e-9)});
    const asil=nurbsOrnek(nurbsHali(SP()),2000).q,ustunde=e=>splineEgri(e).every(q=>near(asil,q).d<1e-4);
    const L=budaObje(SP(),[32,3],[dik(20.5),dik(50)]);
    s.buda=L.length==2&&L.every(ustunde)&&Math.abs(splineEgri(L[0]).at(-1)[0]-20.5)<1e-6&&Math.abs(splineEgri(L[1])[0][0]-50)<1e-6;
    const u=uzatObje(SP(),[69,10],[dik(90)]),q=splineEgri(u[0]);
    s.uzat=Math.abs(q.at(-1)[0]-90)<1e-6&&q.filter(x=>x[0]<=70).every(x=>near(asil,x).d<0.05);
    const u2=uzatObje(SP(),[1,1],[dik(-15)]);s.uzatBas=Math.abs(splineEgri(u2[0])[0][0]+15)<1e-6;
    const K={...SP(),closed:true},kap=nurbsOrnek(nurbsHali(K),2000).q;
    s.kapali=[[1,1],[32,3],[69,9]].every(t=>{const z=budaObje(K,t,[dik(10),dik(60)]);if(typeof z=='string'||z.length!=1||z[0].closed)return false;
      const q=splineEgri(z[0]);return q.every(x=>near(kap,x).d<0.01)&&[q[0],q.at(-1)].every(x=>Math.min(Math.abs(x[0]-10),Math.abs(x[0]-60))<1e-6)});
    // spline sınır olarak: düz çizgi eğride budanır
    const c=budaObje({t:'L',layer:'0',p:[[20,-50,0],[20,50,0]]},[20,40],[SP()]);s.sinir=c.length==1&&near(asil,c[0].p.at(-1)).d<1e-3;
    // çit, geri al ve DXF
    D.e=[];add(SP());add(dik(20));refresh();tool='TR';citUygula([50,-20],[50,40],budaObje);
    s.cit=D.e.filter(e=>e.nurbs).length==1;step(hist,redo);s.geri=D.e.length==2&&!D.e[0].nurbs;
    step(redo,hist);let m;const d0=window.down;window.down=(n,t)=>m=t;$('#dxf').onclick();window.down=d0;
    D.e=[];readDxf(m);s.dxf=D.e.some(e=>e.nurbs&&ustunde(e));return s}""")
    # gerçek fare tıklaması
    g.evaluate("()=>{D.e=[];add({t:'SP',layer:'0',p:[[0,0,0],[20,15,0],[45,-5,0],[70,10,0]]});add({t:'L',layer:'0',p:[[45,-30,0],[45,30,0]]});refresh();view={y:35,x:5,k:8};snap=false;setTool('TR');draw()}")
    x, y = g.evaluate("()=>{const[a,b]=S([20,15]),r=cv.getBoundingClientRect();return[r.x+a,r.y+b]}")
    g.mouse.click(x, y); g.wait_for_timeout(100)
    r['fare'] = g.evaluate("D.e.filter(e=>e.nurbs).length==1&&Math.abs(splineEgri(D.e.find(e=>e.nurbs))[0][0]-45)<1e-6")
    print(r, err); assert not err and all(r.values())
