# DXF çıktısını bağımsız okuyucuyla (ezdxf) denetler. python3 test/dxf-denetim.py
import pathlib, ezdxf
from ezdxf import recover
import tempfile
from playwright.sync_api import sync_playwright

KUR = """([egri, blok])=>{D.blok={};D.e=[];
['BİNA','ada/parsel: <1>','ada_parsel_ _1_'].forEach(ensure);
D.e=[{t:'L',layer:'BİNA',p:[[0,0,0],[10,0,0]]},{t:'L',layer:'ada/parsel: <1>',p:[[0,0,1],[5,5,2],[9,0,3]],closed:true,tip:'kesik'},
 {t:'L',layer:'ada_parsel_ _1_',p:[[0,0,0],[1,1,0]]},{t:'C',layer:'0',p:[[1,1,0]],r:2},{t:'A',layer:'0',p:[[1,1,0]],r:3,a0:0,a1:1.5},
 {t:'P',layer:'0',p:[[2,2,5]],name:'N1'},{t:'T',layer:'0',p:[[0,0,0]],text:'Şğİ\\nikinci',h:2,hiza:'orta'},
 {t:'SOLID',layer:'0',p:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]]}];
if(egri)D.e.push({t:'E',layer:'0',p:[[3,3,0]],rx:2,ry:1,rot:0},{t:'SP',layer:'0',p:[[0,0,0],[2,3,0],[5,1,0],[7,4,0]]});
if(blok){D.blok={'K/1':{taban:[0,0,0],ic:[{t:'L',layer:'0',p:[[0,0,0],[1,0,0]]},{t:'T',layer:'0',p:[[0,1,0]],text:'{NO}',h:1}]}};
 D.e.push({t:'I',layer:'0',blok:'K/1',p:[[5,5,0]],oz:{NO:'42'}});}
let m;const d=window.down;window.down=(a,t)=>m=t;$('#dxf').onclick();window.down=d;return m}"""

with sync_playwright() as p, tempfile.TemporaryDirectory() as klasor:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    s = {}
    for egri in (False, True):
        for blok in (False, True):
            m = g.evaluate(KUR, [egri, blok])
            f = pathlib.Path(klasor) / 'c.dxf'; f.write_bytes(m.encode())
            d, a = recover.readfile(f)
            ms = d.modelspace()
            ad = f'egri={egri} blok={blok}'
            s[ad] = (not a.errors and not a.fixes and d.dxfversion == ('AC1015' if egri else 'AC1009')
                     and len({e.dxf.layer for e in ms.query('POLYLINE')}) == 3
                     and len(ms.query('ELLIPSE SPLINE')) == (2 if egri else 0))
            if blok:
                i = ms.query('INSERT').first
                s[ad] = s[ad] and i.dxf.name == 'K_1' and [x.dxf.text for x in i.attribs] == ['42'] and len(d.blocks['K_1'].query('LINE POLYLINE')) == 1
            # programın kendisi de geri okuyabilmeli
            s[ad + ' geri'] = g.evaluate("([t,n])=>{D.e=[];D.blok={};readDxf(t);return D.e.filter(e=>e.t=='E'||e.t=='SP').length==n}", [m, 2 if egri else 0])
    s['resimli+solid'] = g.evaluate("()=>dxfR2000(blokluDxfMetni([{t:'SOLID',layer:'0',p:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]]}]),[],[]).includes('AcDbTrace')")
    print(s, err); assert all(s.values()) and not err; b.close()
