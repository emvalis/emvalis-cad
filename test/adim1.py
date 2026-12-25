# Adım 1 denetimi: python3 test/adim1.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1366,'height':800}); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const rib=new Set();for(const t of document.querySelectorAll('#sekmeler button')){t.click();[...serit.querySelectorAll('button'),...[...serit.children].flatMap(g_=>g_.liste||[])].flatMap(x=>[x,...(x.secenekler||[])]).forEach(x=>rib.add(x.title.split('  (')[0]))}
    const eksik=[...cubuk.querySelectorAll('details button')].map(x=>x.textContent).filter(a=>!rib.has(a));
    D={ly:[{n:'0',c:'#bd5e5e',v:true,tip:'kesik'}],e:[{t:'L',layer:'0',p:[[0,0,10],[10,0,20]]}]};refresh();
    const orta=ucOrtaMerkez(D.e).at(-1)[2];
    let dxf;down=(n,t)=>dxf=t;$('#dxf').onclick();D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]};readDxf(dxf);
    return {eksik,orta,renk:D.ly[0].c,tip:D.ly[0].tip,obje:D.e.length,dxf}}""")
    dxf=r.pop('dxf'); open('/tmp/t.dxf','w',newline='').write(dxf)
    g.evaluate("sekme('Düzenle')"); g.wait_for_timeout(500); g.screenshot(path='/tmp/s.png',clip={'x':0,'y':0,'width':1366,'height':180})
    print(r,err)
    assert not err and not r['eksik'] and r['orta']==15 and r['renk']=='#bd5e5e' and r['tip']=='kesik' and r['obje']==1
