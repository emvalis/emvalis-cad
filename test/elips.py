# VM-02 elips nesnesi denetimi: python3 test/elips.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];refresh();setTool('EL');
    for(const q of [[10,10,0],[40,10,0],[10,15,0]])ARAC.EL(q);
    const e=D.e[0],yakin=(a,b)=>Math.abs(a-b)<1e-6,s={};
    s.olustu=D.e.length==1&&e.t=='E'&&yakin(e.rx,30)&&yakin(e.ry,5)&&yakin(e.rot,0);
    sel=new Set([e]);
    transform(q=>[q[0]+5,q[1],q[2]],1,x=>x,false,false);
    s.tasi=yakin(e.p[0][0],15)&&yakin(e.rx,30)&&yakin(e.ry,5);
    transform(q=>q,2,x=>x+Math.PI/2,false,false);
    s.olcekDondur=yakin(e.rx,60)&&yakin(e.ry,10)&&yakin(e.rot,100);
    dlg.innerHTML='<button value=ok></button>';
    window.form=async(a,F)=>F.map(f=>({'Büyük yarı eksen (m)':'75','Küçük yarı eksen (m)':'25','Açı (grad, saat yönünün tersine)':'50'}[f.ad]??f.deger));
    await ozellikler();
    const e2=D.e[0];
    s.ozellik=yakin(e2.rx,75)&&yakin(e2.ry,25)&&yakin(e2.rot,50);
    sel=new Set([e2]);
    let m;window.down=(n,t)=>m=t;$('#dxf').click();
    s.dxf=m.includes('\\nELLIPSE\\r\\n')&&yakin(+m.match(/\\nELLIPSE\\r\\n[\\s\\S]*?\\n40\\r\\n([\\d.]+)/)[1],25/75);
    step(hist,redo);step(hist,redo);step(hist,redo);step(hist,redo);
    s.geri=D.e.length==0;
    draw();return s}""")
    print(r, err); assert not err and all(r.values())
