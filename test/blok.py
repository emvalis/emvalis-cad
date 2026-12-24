# VM-02 blok nesnesi denetimi: python3 test/blok.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];D.blok={};refresh();const s={};
    add({t:'L',p:[[0,0,0],[10,0,0],[10,10,0],[0,10,0]],closed:true});
    add({t:'T',p:[[5,5,0]],text:'A',h:2});
    sel=new Set(D.e);
    window.form=async()=>['kapi','0,0,0'];
    await blokYap();
    s.tanim=!!D.blok.kapi&&D.blok.kapi.ic.length==2&&D.e.length==1&&D.e[0].t=='I';
    const e=D.e[0];
    s.coz=blokObjeleri(e).length==2;
    sel=new Set([e]);
    transform(q=>[q[0]+100,q[1]+50,q[2]],1,x=>x,false,false);
    s.tasi=e.p[0][0]==100&&e.p[0][1]==50;
    transform(q=>q,2,x=>x+Math.PI/4,false,false);
    s.olcekDondur=e.sx==2&&e.sy==2&&Math.abs(e.rot-50)<1e-6;
    const alt=blokObjeleri(e);
    s.altKonum=Math.abs(alt[0].p[1][0]-(100+20*Math.cos(Math.PI/4)))<1e-6;
    s.hit=hit(...S(e.p[0]))===e;
    window.form=async(a,F)=>F.map(f=>({'Ölçek X':'3','Ölçek Y':'3','Açı (grad, saat yönünün tersine)':'0'}[f.ad]??f.deger));
    dlg.innerHTML='<button value=ok></button>';
    sel=new Set([e]);
    await ozellikler();
    const e2=D.e[0];
    s.ozellik=e2.sx==3&&e2.sy==3;
    let m;window.down=(n,t)=>m=t;$('#dxf').click();
    s.dxfBlok=m.includes('\\nBLOCKS\\r\\n')&&m.includes('\\nINSERT\\r\\n')&&m.includes('\\nPOLYLINE\\r\\n')&&m.includes('\\nTEXT\\r\\n');
    blokEkleParam={blok:'kapi',sx:1,sy:1,rot:0};setTool('BI');ARAC.BI([200,200,0]);
    s.ekle=D.e.length==2&&D.e[1].blok=='kapi';
    step(hist,redo);step(hist,redo);step(hist,redo);step(hist,redo);step(hist,redo);step(hist,redo);step(hist,redo);
    s.geriAl=D.e.length==0&&!D.blok.kapi;
    D.e=[];D.blok={};
    const dxf='0\\nSECTION\\n2\\nTABLES\\n0\\nENDSEC\\n0\\nSECTION\\n2\\nBLOCKS\\n0\\nBLOCK\\n8\\n0\\n2\\nKAPI\\n10\\n0\\n20\\n0\\n30\\n0\\n0\\nLINE\\n8\\n0\\n10\\n0\\n20\\n0\\n30\\n0\\n11\\n10\\n21\\n0\\n31\\n0\\n0\\nLINE\\n8\\n0\\n10\\n10\\n20\\n0\\n30\\n0\\n11\\n10\\n21\\n10\\n31\\n0\\n0\\nENDBLK\\n0\\nENDSEC\\n0\\nSECTION\\n2\\nENTITIES\\n0\\nINSERT\\n8\\n0\\n2\\nKAPI\\n10\\n100\\n20\\n50\\n30\\n0\\n41\\n2\\n42\\n2\\n50\\n45\\n0\\nENDSEC\\n0\\nEOF\\n';
    readDxf(dxf);
    const e3=D.e.find(x=>x.t=='I');
    s.dxfAl=!!e3&&!!D.blok.KAPI&&D.blok.KAPI.ic.length==2&&e3.sx==2&&e3.sy==2&&e3.rot==50&&blokObjeleri(e3).length==2;
    draw();return s}""")
    print(r, err); assert not err and all(r.values())
