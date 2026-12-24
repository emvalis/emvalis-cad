# DXF BLOCK/INSERT gidiş-dönüş ve temizlik: python3 test/blok-dxf.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{const s={};
    D.blok={ic:{taban:[0,0,0],ic:[{t:'C',layer:cur,p:[[1,1,0]],r:1},{t:'E',layer:cur,p:[[3,3,0]],rx:2,ry:1,rot:0}]},
      dis:{taban:[0,0,0],ic:[{t:'I',layer:cur,blok:'ic',p:[[5,0,0]],sx:1,sy:1,rot:0},{t:'L',layer:cur,p:[[0,0,0],[9,0,0]]}]}};
    D.e=[{t:'I',layer:cur,blok:'dis',p:[[100,200,0]],sx:2,sy:-2,rot:50}];
    const once=JSON.stringify(blokObjeleri(D.e[0]).map(n=>n.p[0].map(v=>+v.toFixed(3))).sort());
    let m;window.down=(a,t)=>m=t;$('#dxf').click();
    s.yazi=m.includes('BLOCKS')&&m.split('\\nINSERT\\r').length==3&&D.e.length==1;
    D.blok={};D.e=[];readDxf(m);
    s.geri=!!D.blok.dis&&!!D.blok.ic;
    const i=D.e.find(e=>e.t=='I');
    if(i)s.konum=JSON.stringify(blokObjeleri(i).map(n=>n.p[0].map(v=>+v.toFixed(3))).sort())==once;
    D.e=[{t:'P',layer:cur,p:[[1,1,0]]},{t:'P',layer:cur,p:[[1,1,0]]}];ensure('bos');
    const bekle=temizle();await new Promise(x=>setTimeout(x,200));document.querySelector('dialog.soru button[value=ok]').click();await bekle;s.temiz=D.e.length==1&&!D.ly.some(l=>l.n=='bos');
    return {s}}""")
    print(r['s'], err); assert all(r['s'].values()) and not err; b.close()
