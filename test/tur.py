# VM-06 tür kayıt sistemi: python3 test/tur.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const c=(type,o,g=[])=>({type,o,g:[...Object.entries(o).map(([k,v])=>[+k,v]),...g],kids:[]}),oku=x=>dxfObje(x,{},0,()=>{});
    const el=c('ELLIPSE',{10:0,20:0,11:10,21:0,40:0.5}),sp=c('SPLINE',{},[[11,0],[21,0],[11,5],[21,5],[11,10],[21,0]]);
    return {elips:oku(el)[0].t,spline:oku(sp)[0].t,gizli:[el,sp].map(x=>oku({...x,o:{...x.o,60:'1'}}).length),
      parca:[parcalar({t:'E',p:[[0,0]],rx:10,ry:5,rot:0}).length,parcalar({t:'SP',p:[[0,0],[5,5],[10,0]]}).length>3]}}""")
    s=g.evaluate("""()=>{const ly=D.ly[0].n;D.e=[];refresh();view={y:0,x:0,k:5};
    D.blok={B:{taban:[0,0],ic:[{t:'L',layer:ly,p:[[-5,0],[5,0]]}]}};
    D.e=[{t:'TB',layer:ly,p:[[20,20,0]],satir:[['a','b'],['c','d']],h:2},{t:'I',layer:ly,blok:'B',p:[[0,0,0]],sx:1,sy:1,rot:0}];refresh();
    const k=tabloKoseleri(D.e[0]),orta=S([(k[0][0]+k[2][0])/2+.7,(k[0][1]+k[2][1])/2+.7]);
    const blok=hit(...S([3,0]))===D.e[1],tablo=hit(...orta)===D.e[0];
    mark();delete D.blok.B;D.e.pop();step(hist,redo);return {blok,tablo,geri:!!D.blok.B&&D.e.length==2}}""")
    print(s); assert s=={'blok':True,'tablo':True,'geri':True}
    print(r,err)
    assert not err and r=={'elips':'E','spline':'SP','gizli':[0,0],'parca':[73,True]}
