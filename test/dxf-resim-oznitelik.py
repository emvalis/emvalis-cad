# IMAGE okuma, ATTRIB ve yazı stili verme. python3 test/dxf-resim-oznitelik.py (ezdxf gerekir)
import pathlib, io, ezdxf
from playwright.sync_api import sync_playwright
d = ezdxf.new('R2010'); m = d.modelspace()
img = d.add_image_def(filename='C:\\x\\Harita.png', size_in_pixel=(100, 50))
m.add_image(img, insert=(10, 20), size_in_units=(40, 20))
s = io.StringIO(); d.write(s)
PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""([t,png])=>{D.e=[];D.blok={};D.ystil={};readDxf(t);
    const n=dxfResimBagla([{ad:'harita.png',veri:png}]),e=D.e.find(e=>e.t=='R');
    const resim=n==1&&Math.abs(e.w-40)<1e-6&&Math.abs(e.yuk-20)<1e-6&&Math.abs(e.p[0][0]-30)<1e-6&&Math.abs(e.p[0][1]-30)<1e-6;
    D.ystil={baslik:{h:2,font:'serif',hiza:'sol',gen:1}};
    D.blok={K:{taban:[0,0,0],ic:[{t:'L',layer:'0',p:[[0,0,0],[1,0,0]]},{t:'T',layer:'0',p:[[0,1,0]],text:'{NO}',h:1}]}};
    D.e=[{t:'I',layer:'0',blok:'K',p:[[5,5,0]],oz:{NO:'42'}},{t:'T',layer:'0',p:[[0,0,0]],text:'a',h:2,stil:'baslik'}];
    return {resim,dxf:blokluDxfMetni(D.e)}}""", [s.getvalue(), PNG])
    x = ezdxf.read(io.StringIO(r['dxf'].replace('\r\n', '\n')))
    ins = x.modelspace().query('INSERT').first
    yazi = x.modelspace().query('TEXT').first
    s = {'resim': r['resim'],
         'attrib': [(a.dxf.tag, a.dxf.text, round(a.dxf.insert.y)) for a in ins.attribs] == [('NO', '42', 6)],
         'attdef': len(x.blocks['K'].query('ATTDEF')) == 1,
         'stil': yazi.dxf.style == 'baslik' and x.styles.get('baslik').dxf.font == 'times.ttf'}
    print(s, err); assert all(s.values()) and not err; b.close()
