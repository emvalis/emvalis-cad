# Referans bağla, yenile, kaldır. python3 test/referans.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""()=>{D.e=[];D.blok={};const s={},n=D.ly.length;
    const emv=x=>JSON.stringify({e:[{t:'L',layer:'Y',p:[[0,0,0],[x,0,0]]}],ly:[{n:'Y',c:'#ff0000',v:true}]});
    refBagla(emv(10),'yol.emv');
    const o=()=>blokObjeleri(D.e[0])[0];
    s.bagla=D.e.length==1&&layer('REF_yol').kilit&&o().renk=='#ff0000'&&D.ly.length==n+1;
    refBagla(emv(20),'yol.emv');s.yenile=D.e.length==1&&o().p[1][0]==20;
    step(hist,redo);s.geri=o().p[1][0]==10;
    refKaldir('REF_yol');s.kaldir=D.e.length==0&&!D.blok.REF_yol&&D.ly.length==n;
    const dxf=dxfMetni([{t:'L',layer:'A',p:[[0,0,0],[1,1,0]]}]);
    refBagla(dxf,'a.dxf');s.dxf=D.e.length==1&&o().p.length==2&&!D.ly.some(l=>l.n=='A');
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
