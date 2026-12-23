# Kalıcı kimlik ve proje sürümü denetimi: python3 test/vm1.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""async()=>{const ids=()=>D.e.map(e=>e.id),tek=()=>ids().every(Boolean)&&new Set(ids()).size==D.e.length,s={};
    D={ly:[{n:'0',c:'#ffffff',v:true}],e:[{t:'L',layer:'0',p:[[0,0,0],[10,0,0],[10,10,0]]}]};refresh();
    s.eski=tek()&&D.surum==SURUM;const ilk=D.e[0].id;
    sel=new Set(D.e);transform(q=>[q[0]+5,q[1],q[2]],1,x=>x,false,true);s.kopya=tek()&&D.e[0].id==ilk;
    sel=new Set([D.e[0]]);await patlat();s.patlat=tek()&&D.e.length==3&&D.e[0].id==ilk;
    const once=ids().join();mark();D.e[0].p[0]=[1,1,0];refresh();step(hist,redo);s.geri=ids().join()==once&&D.surum==SURUM;
    step(redo,hist);s.yinele=ids().join()==once;
    const metin=JSON.stringify(D);D=JSON.parse(metin);refresh();s.kayit=ids().join()==once;
    bildir=async()=>{};const f=new File([JSON.stringify({surum:99,ly:D.ly,e:[]})],'yeni.emv');
    await $('#file').onchange({target:{files:[f],value:''}});s.yeniSurum=ids().join()==once;
    return s}""")
    print(r,err); assert not err and all(r.values())
