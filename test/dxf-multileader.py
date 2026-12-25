# MULTILEADER okuma. python3 test/dxf-multileader.py (ezdxf gerekir)
import pathlib, io, ezdxf
from ezdxf.math import Vec2
from ezdxf.render import mleader
from playwright.sync_api import sync_playwright
d = ezdxf.new('R2010', setup=True); m = d.modelspace()
b = m.add_multileader_mtext('Standard'); b.set_content('PARSEL 5', char_height=1)
b.add_leader_line(mleader.ConnectionSide.left, [Vec2(0, 0)])
b.build(insert=Vec2(10, 10))
s = io.StringIO(); d.write(s)
with sync_playwright() as p:
    br = p.chromium.launch(); g = br.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""t=>{D.e=[];D.blok={};const atla=readDxf(t);refresh();
    const l=D.e.find(e=>e.lider),y=D.e.find(e=>e.t=='T');
    return {atla:atla==0,
      ok:!!l&&Math.hypot(l.p[0][0],l.p[0][1])<0.001&&l.p.length>=2,
      yazi:y?.text=='PARSEL 5'&&y.h==1,
      yer:!!y&&Math.hypot(y.p[0][0]-10,y.p[0][1]-10)<3}}""", s.getvalue())
    print(r, err); assert all(r.values()) and not err; br.close()
