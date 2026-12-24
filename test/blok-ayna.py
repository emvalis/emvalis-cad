# VM-02 blok aynalama denetimi: python3 test/blok-ayna.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{window.bildir=()=>{};const s={};
    const L=p=>({t:'L',layer:'0',p});
    D.blok={ic:{taban:[0,0,0],ic:[{t:'A',layer:'0',p:[[1,2,0]],r:3,a0:0.2,a1:1.9}]},
      dis:{taban:[0,0,0],ic:[L([[0,0,0],[10,0,0],[10,4,0]]),{t:'A',layer:'0',p:[[5,5,0]],r:2,a0:0.3,a1:2},
        {t:'E',layer:'0',p:[[3,8,0]],rx:4,ry:2,rot:30,a0:0.1,a1:1.5},{...L([[20,0,0],[30,0,0],[30,10,0]]),closed:true,delik:[[[25,2,0],[28,2,0],[28,4,0]]]},
        {t:'I',layer:'0',p:[[12,3,0]],blok:'ic',sx:1,sy:1,rot:45}]}};
    // nesnelerin biçimden bağımsız nokta kümesi
    const noktalar=l=>l.flatMap(e=>e.t=='A'?Array.from({length:9},(_,i)=>{const a=e.a0+norm(e.a1-e.a0)*i/8;return[e.p[0][0]+e.r*Math.cos(a),e.p[0][1]+e.r*Math.sin(a)]})
      :e.t=='E'?[0,.5,1].map(i=>elipsNokta(e,e.a0+norm(e.a1-e.a0)*i)):[...e.p,...(e.delik||[]).flat()]);
    const ayni=(a,b)=>a.length==b.length&&a.every(q=>b.some(x=>Math.hypot(q[0]-x[0],q[1]-x[1])<1e-6));
    let tamam=true;
    for(const[sx,sy,rot]of[[1,1,0],[2,2,70],[-1,1,30],[1,-1,250],[-1,-1,15]])for(const θ of[0,0.4,Math.PI/2]){
      const c=Math.cos(2*θ),k=Math.sin(2*θ),f=q=>[c*q[0]+k*q[1]+7,k*q[0]-c*q[1]-3,q[2]||0];
      D.e=[];add({t:'I',p:[[100,50,0]],blok:'dis',sx,sy,rot});D.e[0].layer='0';
      const beklenen=noktalar(blokObjeleri(D.e[0])).map(f);
      sel=new Set(D.e);transform(f,1,a=>2*θ-a,true,false);
      if(!ayni(noktalar(blokObjeleri(D.e[0])),beklenen)){tamam=false;s.hata=[sx,sy,rot,θ].join()}}
    s.ayna=tamam;refresh();draw();return s}""")
    print(r, err); assert not err and r == {'ayna': True}
