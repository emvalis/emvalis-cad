# 3B ağ okuma: polyface, dikdörtgen ağ, MESH. python3 test/dxf-ag.py (ezdxf gerekir)
import pathlib, io, ezdxf
from playwright.sync_api import sync_playwright
d = ezdxf.new('R2010'); m = d.modelspace()
f = m.add_polyface(dxfattribs={'layer': 'PF'})
f.append_face([(0,0,1),(1,0,2),(1,1,3),(0,1,4)])
a = m.add_polymesh(size=(3,3), dxfattribs={'layer': 'PM'})
for i in range(3):
    for j in range(3): a.set_mesh_vertex((i,j), (i,j,i+j))
with m.add_mesh(dxfattribs={'layer': 'MS'}).edit_data() as x:
    x.add_face([(0,0,0),(1,0,0),(0,1,5)])
s = io.StringIO(); d.write(s)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""t=>{D.e=[];D.blok={};const atla=readDxf(t);refresh();
    const k=n=>D.e.filter(e=>e.layer==n);
    return {atla:atla==0,
      polyface:k('PF').length==1&&k('PF')[0].p.length==4&&k('PF')[0].p[3][2]==4,
      ag:k('PM').length==4&&k('PM').every(e=>e.closed&&e.p.length==4),
      mesh:k('MS').length==1&&k('MS')[0].p.length==3&&k('MS')[0].p[2][2]==5}}""", s.getvalue())
    print(r, err); assert all(r.values()) and not err; b.close()
