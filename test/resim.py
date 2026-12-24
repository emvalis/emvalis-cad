# VM-02 resim nesnesi denetimi: python3 test/resim.py
import pathlib, base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    png = g.evaluate("()=>{const c=document.createElement('canvas');c.width=200;c.height=100;const x=c.getContext('2d');x.fillStyle='#f00';x.fillRect(0,0,200,100);x.fillStyle='#00f';x.fillRect(0,0,100,50);D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]};view={y:0,x:0,k:10};refresh();return c.toDataURL().split(',')[1]}")
    # gerçek dosya seçimi ve gerçek komut
    with g.expect_file_chooser() as fc:
        g.evaluate("()=>resimBaslat()")
    fc.value.set_files({'name': 'a.png', 'mimeType': 'image/png', 'buffer': base64.b64decode(png)})
    g.wait_for_function("()=>tool=='RS'")
    r = g.evaluate("""async()=>{const s={};
    await point([0,0,0]);await point([20,0,0]);
    const e=D.e[0];
    s.ekle=D.e.length==1&&e.t=='R'&&e.w==20&&e.yuk==10&&e.p[0][0]==10&&e.p[0][1]==5&&!!D.resim[e.rid];
    await resimYukle(e.rid);await new Promise(r=>setTimeout(r,200));draw();
    const renk=q=>{const [a,b]=S(q),d=devicePixelRatio;return [...g.getImageData(a*d,b*d,1,1).data].slice(0,3).join()};
    s.cizim=renk([2,8])=='0,0,255'&&renk([15,2])=='255,0,0';
    s.icTik=hit(...S([10,5]))===e;
    sel=new Set([e]);transform(q=>[q[0]+1,q[1],q[2]]);s.tasi=e.p[0][0]==11;
    sel=new Set([e]);transform(q=>q,2,a=>a+Math.PI/2);s.olcek=e.w==40&&e.yuk==20&&Math.abs(e.rot-100)<1e-9;
    step(hist,redo);step(hist,redo);step(hist,redo);s.geriAl=D.e.length==0&&!Object.keys(D.resim).length;
    step(redo,hist);s.yinele=D.e.length==1&&!!D.resim[D.e[0].rid];
    let m;window.down=(n,t)=>m=t;$('#save').onclick();s.kayit=!!JSON.parse(m).resim[D.e[0].rid]&&JSON.parse(m).surum>=4;
    $('#dxf').onclick();s.dxf=m instanceof Uint8Array&&m[0]==80&&m[1]==75;document.querySelectorAll('dialog').forEach(d=>d.close());
    sel=new Set([D.e[0]]);del();$('#save').onclick();s.temiz=!Object.keys(JSON.parse(m).resim).length;
    step(hist,redo);s.silGeri=D.e.length==1&&!!D.resim[D.e[0].rid];
    sel=new Set([D.e[0]]);window.form=async()=>['res','0,0,0'];await blokYap();
    s.blok=blokObjeleri(D.e[0])[0].w==20;draw();
    window.print=()=>{};view={y:10,x:5,k:10};window.form=async()=>['1000','A4','x'];await pafta();
    s.pafta=!!document.querySelector('#pafta image');
    s.guvenli=!resimGecerli('http://x/a.png')&&!resimGecerli('data:image/png;base64,AA"><img>');
    return s}""")
    print(r, err); assert not err and all(r.values())
