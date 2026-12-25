# XLINE, RAY, MLINE okuma. python3 test/dxf-xline-mline.py (ezdxf gerekir)
import pathlib, io, ezdxf
from playwright.sync_api import sync_playwright
d = ezdxf.new('R2010', setup=True); m = d.modelspace()
m.add_xline((5,5),(1,0)); m.add_ray((0,0),(0,1))
m.add_mline([(0,0),(10,0),(10,10)], dxfattribs={'scale_factor': 2, 'justification': 1})
s = io.StringIO(); d.write(s)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""t=>{D.e=[];D.blok={};const atla=readDxf(t);refresh();
    const y=D.e.filter(e=>e.layer=='0_YARDIMCI'),ml=D.e.filter(e=>e.layer=='0');
    const yakin=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<0.001;
    return {atla:atla==0,
      xline:yakin(y[0].p[0],[-995,5])&&yakin(y[0].p[1],[1005,5]),
      ray:yakin(y[1].p[0],[0,0])&&yakin(y[1].p[1],[0,1000]),
      mline:ml.length==2&&ml.every(e=>e.p.length==3&&!e.closed),
      aralik:Math.abs(Math.abs(ml[0].p[0][1]-ml[1].p[0][1])-2)<0.001}}""", s.getvalue())
    print(r, err); assert all(r.values()) and not err; b.close()
