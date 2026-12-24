# VM-02 tablo nesnesi denetimi: python3 test/tablo.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    # gerçek form penceresi ve gerçek tıklama ile ekleme
    g.evaluate("()=>{D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]};view={y:0,x:0,k:20};refresh();tabloBaslat()}")
    g.fill('dialog[open] textarea', 'Nokta;Y;X\n1;500000.00;4420000.00\n2;500010.00')
    g.click('dialog[open] button[value=ok]')
    g.wait_for_timeout(100)
    g.mouse.click(*g.evaluate("()=>{const r=cv.getBoundingClientRect();return [r.left+100,r.top+100]}"))
    r = g.evaluate("""async()=>{const s={},e=D.e[0];
    s.ekle=D.e.length==1&&e.t=='TB'&&e.satir.length==3&&e.satir[2].length==3&&e.satir[2][2]=='';
    s.parca=tabloObjeleri(e).filter(o=>o.t=='L').length==8&&tabloObjeleri(e).filter(o=>o.t=='T').length==8;
    const k=tabloKoseleri(e),orta=[(k[0][0]+k[2][0])/2,(k[0][1]+k[2][1])/2];
    s.icTik=hit(...S(orta))===e;
    sel=new Set([e]);const h=e.h,y=e.p[0][0];
    transform(q=>[q[0]+10,q[1],q[2]]);s.tasi=Math.abs(e.p[0][0]-y-10)<1e-9;
    sel=new Set([e]);transform(q=>q,2,a=>a+Math.PI/2);s.olcekDondur=e.h==2*h&&Math.abs(e.rot-100)<1e-9;
    let m;window.down=(n,t)=>m=t;$('#dxf').onclick();
    s.dxf=m.split('POLYLINE').length-1==8&&m.includes('500000.00');
    fit();draw();
    sel=new Set([e]);window.form=async(a,F)=>F.map(f=>f.cok?'a\\tb;c':f.deger);
    dlg.innerHTML='<button value=ok></button>';await ozellikler();
    s.ozellik=D.e[0].satir[0].length==2&&D.e[0].satir[0][1]=='b;c';
    step(hist,redo);s.geriAl=D.e[0].satir.length==3;
    s.kayit=JSON.parse(JSON.stringify(D)).e[0].satir.length==3&&D.surum>=3;
    sel=new Set([D.e[0]]);window.form=async()=>['tbl','0,0,0'];await blokYap();
    s.blok=blokObjeleri(D.e[0]).length==16;draw();
    s.geo=geoNesneleri().length==0; // tablo, blok içinde de GIS çıktısına girmez
    return s}""")
    print(r, err); assert not err and all(r.values())
