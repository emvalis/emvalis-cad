# VM-02 tarama denetimi: python3 test/tarama.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""async()=>{const K=(a,n)=>[[a,a,0],[a+n,a,0],[a+n,a+n,0],[a,a+n,0]],s={};window.bildir=()=>{};
    D.e=[{t:'L',closed:true,layer:'0',p:K(1000,100)}];refresh();sel=new Set(D.e);
    window.form=async()=>['çizgi','10','0'];await tara();
    const boy=()=>taramaCizgileri(D.e[0]).reduce((t,[a,b])=>t+dist(a,b),0),yakin=(a,b)=>Math.abs(a-b)<1e-6;
    s.tara=yakin(boy(),1000);D.e[0].delik=[K(1040,20)];s.delik=yakin(boy(),960);
    let metin;window.down=(n,t)=>metin=t;$('#dxf').click();s.dxf=(metin.match(/\\nPOLYLINE\\r?\\n/g)||[]).length==14;
    sel=new Set(D.e);taramaSil();s.sil=!D.e[0].tarama;step(hist,redo);s.geri=!!D.e[0].tarama;draw();return s}""")
    print(r,err); assert not err and all(r.values())
