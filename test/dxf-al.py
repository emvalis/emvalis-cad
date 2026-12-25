# Başka programların DXF'i: tarama, öznitelik, özel karakter, 3DFACE, TRACE, LEADER. python3 test/dxf-al.py (ezdxf gerekir)
import pathlib, io, math, ezdxf
from playwright.sync_api import sync_playwright
d = ezdxf.new('R2010'); m = d.modelspace()
h = m.add_hatch(color=1)
h.paths.add_polyline_path([(0,0),(10,0),(10,10),(0,10)], is_closed=True)
h.paths.add_polyline_path([(2,2),(4,2),(4,4),(2,4)], is_closed=True)
h = m.add_hatch(); h.set_pattern_fill('ANSI31', scale=1); h.paths.add_polyline_path([(20,0),(30,0),(30,10)], is_closed=True)
e = m.add_hatch().paths.add_edge_path(); e.add_line((40,0),(45,0)); e.add_arc((42.5,0), 2.5, 0, 180)
m.add_text('%%c5 45%%d %%p1 %%u a').set_placement((1,1))
m.add_mtext('%%d\\Pb')
m.add_3dface([(0,0,0),(1,0,0),(1,1,1)])
m.add_trace([(0,0),(1,0),(0,1),(1,1)])
m.add_leader([(0,0),(5,5),(8,5)])
k = d.blocks.new('K'); k.add_line((0,0),(1,0)); k.add_attdef('NO', (0,1))
m.add_blockref('K', (3,3)).add_auto_attribs({'NO': '42'})
m.add_shape('X')
s = io.StringIO(); d.write(s)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""t=>{D.e=[];D.blok={};const s={},atla=readDxf(t);refresh();
    const tar=D.e.filter(e=>e.layer=='0_TARAMA'),yazi=D.e.filter(e=>e.t=='T').map(e=>e.text);
    s.atla=atla==1&&dxfAtlanan.SHAPE==1;
    s.delik=tar.length==3&&tar[0].delik?.length==1&&tar[0].tarama.desen=='dolu'&&Math.abs(netAlan(tar[0])-96)<1e-6;
    s.desen=tar[1].tarama.desen=='çizgi'&&Math.abs(tar[1].tarama.ara-3.175)<0.01&&Math.abs(tar[1].tarama.aci-45)<0.1&&taramaCizgileri(tar[1]).length>0;
    s.yay=Math.abs(netAlan(tar[2])-Math.PI*6.25/2)<0.05;
    s.sembol=yazi.includes('Ø5 45° ±1  a')&&yazi.includes('°');
    const i=D.e.find(e=>e.t=='I');
    s.oz=i.oz.NO=='42'&&blokObjeleri(i).some(n=>n.text=='42');
    const l=D.e.find(e=>e.lider);s.lider=l.p.length==3&&liderObjeleri(l).length==2;
    s.yuz=D.e.some(e=>e.closed&&e.p.length==3&&e.p[2][2]==1);
    s.trace=D.e.filter(e=>e.layer=='0'&&e.tarama?.desen=='dolu').length==1;
    s.geri=(()=>{const x=dxfMetni(D.e.filter(e=>e.t!='I'));return x.includes('EOF')})();
    return s}""", s.getvalue())
    print(r, err); assert all(r.values()) and not err; b.close()
