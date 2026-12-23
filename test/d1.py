# Ada/parsel etiketinin DXF ve paftaya yazılması: python3 test/d1.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""async()=>{const s={};
    D={ly:[{n:'0',c:'#ffffff',v:true}],ayar:{olcek:500},e:[{t:'L',layer:'0',closed:true,p:[[0,0,0],[20,0,0],[20,10,0],[0,10,0]],oz:{ada:'101',parsel:'5'}}]};refresh();fit();
    const et=etiket(D.e[0]);s.merkez=et.p[0]==10&&et.p[1]==5;
    let dxf;down=(n,t)=>dxf=t;$('#dxf').onclick();s.dxf=dxf.includes('101/5')&&dxf.includes(['40','1.25','1','101/5','72','1','11','10'].join('\\r\\n'));
    print=()=>{};form=async()=>['500','A4','deneme'];await pafta();
    s.pafta=[...document.querySelectorAll('#pafta svg text')].some(t=>t.textContent=='101/5');
    D.ly[0].v=false;await pafta();s.gizli=!document.querySelector('#pafta svg').textContent.includes('101/5');
    D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]};readDxf(dxf);s.geriAl=D.e.some(e=>e.t=='T'&&e.text=='101/5');
    return s}""")
    print(r,err); assert not err and all(r.values())
