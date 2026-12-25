# VM-02 resimli DXF denetimi (ezdxf gerekir: pip install ezdxf): python3 test/resim4.py
import pathlib, base64, io, zipfile, tempfile, ezdxf
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{window.bildir=m=>window.son=String(m);
    const c=document.createElement('canvas');c.width=200;c.height=100;c.getContext('2d').fillRect(0,0,50,50);
    D={ly:[{n:'0',c:'#ffffff',v:true},{n:'Yapı',c:'#ff0000',v:true,tip:'kesik'}],e:[],resim:{r1:c.toDataURL(),r2:c.toDataURL('image/webp')}};
    add({t:'R',layer:'0',p:[[500000,4400000,5]],rid:'r1',w:20,yuk:10,rot:0,saydam:100});
    add({t:'R',layer:'Yapı',p:[[500100,4400000,0]],rid:'r1',w:10,yuk:5,rot:100,saydam:40,kirp:[0.5,0,1,0.5],ayna:true});
    add({t:'R',layer:'0',p:[[500200,4400000,0]],rid:'r2',w:20,yuk:10,rot:0,saydam:100});
    add({t:'L',layer:'Yapı',p:[[500000,4400000,1],[500010,4400000,2],[500010,4400010,3]],closed:true});
    add({t:'L',layer:'0',p:[[500000,4400020,0],[500010,4400020,0]]});
    add({t:'C',layer:'0',p:[[500050,4400050,0]],r:5});add({t:'A',layer:'0',p:[[500060,4400050,0]],r:5,a0:0,a1:1});
    add({t:'P',layer:'0',p:[[500070,4400050,7]],name:'N1'});add({t:'T',layer:'Yapı',p:[[500080,4400050,0]],text:'Çeşme',h:2});
    add({t:'E',layer:'0',p:[[500090,4400050,0]],rx:5,ry:2,rot:0});add({t:'SP',layer:'0',p:[[500000,4400090,0],[500005,4400095,0],[500010,4400090,0]]});
    // delikli alan (XDATA) ve yaylı (2B) çoklu çizgi
    add({t:'L',layer:'0',closed:true,p:[[500000,4400100,0],[500030,4400100,0],[500030,4400130,0],[500000,4400130,0]],delik:[[[500010,4400110,0],[500020,4400110,0],[500020,4400120,0]]]});
    add({t:'L',layer:'0',p:Array.from({length:40},(_, i)=>[500100+10*Math.cos(i*Math.PI/39),4400100+10*Math.sin(i*Math.PI/39),0])});
    for(const k of ['r1','r2'])resimYukle(k);await new Promise(r=>setTimeout(r,400));
    const once=JSON.stringify(D);const gercek=down;let ad,veri;window.down=(a,v)=>{ad=a;veri=v};
    $('#dxf').onclick();window.down=gercek;
    const degismedi=JSON.stringify(D)==once;
    let s='';for(const x of veri)s+=String.fromCharCode(x);
    // resimsiz proje tek DXF iner (elips / spline olduğu için AutoCAD 2000 biçiminde)
    D.e=D.e.filter(e=>e.t!='R');let eski;window.down=(a,v)=>eski=[a,v];$('#dxf').onclick();window.down=gercek;
    return {ad,zip:btoa(s),degismedi,eski:eski[0],eskiMetin:eski[1]}}""")
    assert not err, err
    assert r['ad'] == 'emvalis-dxf.zip' and r['degismedi'] and r['eski'] == 'cizim.dxf' and 'AC1015' in r['eskiMetin']
    z = zipfile.ZipFile(io.BytesIO(base64.b64decode(r['zip'])))
    assert z.testzip() is None and sorted(z.namelist()) == ['cizim.dxf', 'resim1.png', 'resim2.png']
    with tempfile.TemporaryDirectory() as d:
        z.extractall(d)
        doc = ezdxf.readfile(d + '/cizim.dxf')
        denet = doc.audit()
        assert not denet.errors and not denet.fixes, [x.message for x in denet.errors + denet.fixes]
        msp = doc.modelspace()
        tur = sorted(e.dxftype() for e in msp)
        assert tur == sorted(['IMAGE']*3 + ['POLYLINE']*5 + ['CIRCLE', 'ARC', 'POINT', 'TEXT', 'TEXT', 'ELLIPSE', 'SPLINE']), tur
        assert any(e.dxftype() == 'POLYLINE' and e.is_2d_polyline and any(v.dxf.bulge for v in e.vertices) for e in msp)
        a, k, w = msp.query('IMAGE')
        def yakin(v, q): return all(abs(i - j) < 1e-6 for i, j in zip(v, q))
        def kose(e): return [tuple(v)[:2] for v in e.boundary_path_wcs()]
        def kutu(e):
            q = kose(e); return [min(x for x, y in q), min(y for x, y in q), max(x for x, y in q), max(y for x, y in q)]
        assert yakin(kutu(a), [499990, 4399995, 500010, 4400005]), kutu(a)
        # 100 grad dönük, aynalı, kırpık: görünen dikdörtgen programdaki ile aynı yerde
        assert yakin(kutu(k), [500097.5, 4399995, 500102.5, 4400005]), kutu(k)
        assert a.image_def.dxf.handle == k.image_def.dxf.handle != w.image_def.dxf.handle
        assert k.dxf.fade == 60 and a.image_def.dxf.filename == 'resim1.png'
    # programın kendisi de bu DXF’in çizim nesnelerini geri okuyabilmeli
    # programın kendisi de okuyabilmeli: eski biçimle aynı sonuç
    oku = "t=>{D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]};readDxf(t);return D.e.map(e=>[e.t,e.layer,e.text||e.name||'',JSON.stringify(e.p.map(q=>q.map(v=>+v.toFixed(4))))].join(' ')).sort()}"
    yeni, eski = g.evaluate(oku, z.read('cizim.dxf').decode()), g.evaluate(oku, r['eskiMetin'])
    assert yeni == eski and len(yeni) == 10, (yeni, eski)
    print('resimli DXF testi geçti', err)
