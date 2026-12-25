# DWG açma. python3 test/dwg.py [dosya.dwg ...]  (dosya verilmezse yalnız hata ve yükleme denetimi)
import pathlib, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{window.bildir=m=>window.son=String(m);const s={};
    const ac=async(ad,v)=>{window.son='';await $('#file').onchange({target:{files:[new File([v],ad)],value:''}});return window.son};
    D.e=[{t:'C',layer:'0',p:[[1,1,0]],r:2}];
    s.degil=(await ac('a.dwg','merhaba')).includes('DWG değil')&&D.e.length==1;
    s.eski=(await ac('a.dwg','AC1009xxxx')).includes('eski')&&D.e.length==1;
    s.bozuk=(await ac('a.dwg','AC1015'+'x'.repeat(200))).includes('DWG')&&D.e.length==1;
    s.kutuphane=typeof (await dwgKutuphane())=='function';
    return s}""")
    for f in sys.argv[1:]:
        g.evaluate("()=>{D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]}}")
        g.set_input_files('#file', f); g.wait_for_timeout(3000)
        n = g.evaluate('D.e.length'); r[pathlib.Path(f).name] = n > 0; print(f, n, 'nesne')
    print(r, err); assert all(r.values()) and not err; b.close()
