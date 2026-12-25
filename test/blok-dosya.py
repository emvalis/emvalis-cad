# Blok patlatma, güncelleme ve blok dosyası: python3 test/blok-dosya.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{const s={};window.bildir=()=>{};
    const ic=()=>({taban:[0,0,0],ic:[{t:'C',layer:'agac',p:[[1,0,0]],r:2,id:'x'}]});
    D.e=[];D.blok={ic:ic(),dis:{taban:[0,0,0],ic:[{t:'I',layer:'0',p:[[5,0,0]],blok:'ic',sx:1,sy:1,rot:0},{t:'L',layer:'0',p:[[0,0,0],[9,0,0]]}]}};
    add({t:'I',p:[[100,200,0]],blok:'dis',sx:2,sy:2,rot:0});
    sel=new Set(D.e);await patlat();
    const c=D.e.find(e=>e.t=='C');
    s.patlat=D.e.length==2&&c.r==4&&c.p[0][0]==112&&c.id!='x'&&!!D.blok.dis;
    step(hist,redo);s.geri=D.e.length==1&&D.e[0].t=='I';
    D.e[0].sy=1;sel=new Set(D.e);try{await patlat();s.red=false}catch(x){s.red=D.e.length==1}
    add({t:'L',p:[[0,0,0],[3,0,0]]});sel=new Set([D.e[1]]);window.form=async()=>['ic','0,0'];
    await blokGuncelle();s.guncelle=D.blok.ic.ic[0].t=='L'&&D.e.length==2;
    sel=new Set([D.e[0]]);try{await blokGuncelle();s.dongu=false}catch(x){s.dongu=D.blok.ic.ic[0].t=='L'}
    const m=blokDosyaMetni('dis');
    D.blok={};D.e=[];
    let a=blokDosyaAl(m);s.al=a.eklenen==2&&Object.keys(D.blok).length==2;
    a=blokDosyaAl(m);s.ayni=a.eklenen==0&&a.ayni==2;
    D.blok.ic=ic();a=blokDosyaAl(m);
    s.cakisma=!!D.blok.ic_2&&!!D.blok.dis_2&&D.blok.dis_2.ic[0].blok=='ic_2'&&D.blok.ic.ic[0].t=='C';
    const once=JSON.stringify(D),kotu=['x','{}',JSON.stringify({tur:'emvalis-blok',blok:{a:{taban:[0,0],ic:[{t:'I',layer:'0',p:[[0,0]],blok:'a'}]}}})];
    s.bozuk=kotu.every(k=>{try{blokDosyaAl(k);return false}catch(x){return JSON.stringify(D)==once}});
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
