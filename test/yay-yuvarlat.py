# DZ yay ve daire ile köşe yuvarlatma: python3 test/yay-yuvarlat.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{
    const uc=e=>e.t=='A'?[e.a0,e.a1].map(a=>[e.p[0][0]+e.r*Math.cos(a),e.p[0][1]+e.r*Math.sin(a)]):e.t=='L'?[e.p[0],e.p.at(-1)]:[];
    // yay uçları komşu objelerin ucunda mı ve teğet mi
    const denetle=(s,rr)=>{if(typeof s=='string')return s;const y=s.at(-1);
      return s.slice(0,2).map((o,i)=>{const T=uc(y).find(q=>o.t=='C'?Math.abs(dist(q,o.p[0])-o.r)<1e-6:uc(o).some(v=>dist(v,q)<1e-6));
        if(!T)return false;if(o.t=='L'){const a=o.p[0],c=o.p[1];return Math.abs((c[0]-a[0])*(T[0]-y.p[0][0])+(c[1]-a[1])*(T[1]-y.p[0][1]))<1e-6}
        const d=dist(o.p[0],y.p[0]);return Math.abs(d-o.r-rr)<1e-6||Math.abs(d-Math.abs(o.r-rr))<1e-6}).concat(+norm(y.a1-y.a0).toFixed(3))};
    const s=(e,p)=>({e,p});
    const L={t:'L',layer:'0',p:[[-20,0,0],[20,0,0]]},C={t:'C',layer:'0',p:[[0,10,0]],r:5},
      A={t:'A',layer:'0',p:[[0,0,0]],r:10,a0:0,a1:Math.PI/2},Y={t:'L',layer:'0',p:[[0,4,0],[30,4,0]]};
    const daire=yayYuvarlat(s(L,[-15,0]),s(C,[-4,7]),4),ters=yayYuvarlat(s(C,[-4,7]),s(L,[-15,0]),4),
      yay=yayYuvarlat(s(Y,[25,4]),s(A,[2,9.8]),2);
    return {daire:denetle(daire,4),kalan:daire[0].p,ters:+norm(ters.at(-1).a1-ters.at(-1).a0).toFixed(3),yay:denetle(yay,2),
      hata:[typeof yayYuvarlat(s(L,[0,0]),s(C,[0,5]),0),typeof yayYuvarlat(s(L,[-15,0]),s(C,[-4,7]),1),
      typeof yayYuvarlat(s({...L,closed:true,p:[...L.p,[0,-9,0]]},[-15,0]),s(C,[-4,7]),4)]}}""")
    # fareyle: çizgi + yay, Yuvarlat aracı
    g.evaluate("()=>{D.e=[{t:'L',layer:'0',p:[[0,4,0],[30,4,0]]},{t:'A',layer:'0',p:[[0,0,0]],r:10,a0:0,a1:Math.PI/2}];refresh();view={y:10,x:5,k:20};setTool('YV');draw()}")
    box=g.locator('#cv').bounding_box()
    for q in ([20,4],[2,9.8]):
        x,y=g.evaluate("q=>S(q)",q); g.mouse.click(box['x']+x,box['y']+y)
    g.wait_for_selector('dialog[open] input'); g.fill('dialog[open] input','2'); g.keyboard.press('Enter'); g.wait_for_timeout(300)
    r['fare']=g.evaluate("D.e.map(e=>e.t).join('')")
    print(r,err)
    assert not err and r['fare']=='LAA'
    assert r['daire'][:2]==[True,True] and r['yay'][:2]==[True,True]
    assert r['daire'][2]<3.142 and r['ters']==r['daire'][2] and r['yay'][2]<3.142
    assert r['hata']==['string']*3
