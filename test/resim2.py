# VM-02 resim kırpma ve aynalama denetimi: python3 test/resim2.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{const s={};
    // 200x100 resim: sol üst mavi, sağ üst yeşil, sol alt sarı, sağ alt kırmızı
    const c=document.createElement('canvas');c.width=200;c.height=100;const x=c.getContext('2d');
    [['#00f',0,0],['#0f0',100,0],['#ff0',0,50],['#f00',100,50]].forEach(([r,a,b])=>{x.fillStyle=r;x.fillRect(a,b,100,50)});
    D={ly:[{n:'0',c:'#ffffff',v:true}],e:[],resim:{r1:c.toDataURL()}};view={y:10,x:5,k:10};
    add({t:'R',layer:'0',p:[[10,5,0]],rid:'r1',w:20,yuk:10,rot:0,saydam:100});refresh();
    await new Promise(r=>{resimYukle('r1');setTimeout(r,300)});
    const renk=async q=>{draw();await new Promise(r=>setTimeout(r,120));const [a,b]=S(q),d=devicePixelRatio;return [...g.getImageData(a*d,b*d,1,1).data].slice(0,3).join()};
    const MAVI='0,0,255',YESIL='0,255,0',SARI='255,255,0',KIRMIZI='255,0,0';
    const dort=async()=>{const o=[];for(const q of [[5,7.5],[15,7.5],[5,2.5],[15,2.5]])o.push(await renk(q));return o.join(';')};
    s.ilk=(await dort())==[MAVI,YESIL,SARI,KIRMIZI].join(';');
    // yatay eksene göre ayna (y=5): üst ile alt yer değiştirir
    sel=new Set([D.e[0]]);tool='mr';pts=[[0,5,0],[20,5,0]];await modify();
    s.aynaYatay=D.e[0].ayna===true&&(await dort())==[SARI,KIRMIZI,MAVI,YESIL].join(';');
    // aynalı resmi kırp: sağ üst çeyrek kalsın (ekranda kırmızı)
    sel=new Set([D.e[0]]);resimKirpBaslat();await point([10,5,0]);await point([25,20,0]);
    let e=D.e[0];
    s.kirp=e.w==10&&e.yuk==5&&e.p[0][0]==15&&e.p[0][1]==7.5&&(await renk([17,8.5]))==KIRMIZI&&(await renk([12,9]))==KIRMIZI&&(await renk([5,7.5]))!=MAVI;
    step(hist,redo);s.geriAl=D.e[0].w==20&&!D.e[0].kirp;step(redo,hist);e=D.e[0];s.yinele=e.w==10&&!!e.kirp;
    // döndürülmüş ve ölçekli halde kırpmayı kaldır: merkez doğru yere dönmeli
    sel=new Set([e]);transform(q=>[10-(q[1]-5)*2+0,5+(q[0]-10)*2,q[2]],2,a=>a+Math.PI/2);
    e=D.e[0];sel=new Set([e]);resimKirpKaldir();
    s.kaldir=!e.kirp&&Math.abs(e.w-40)<1e-9&&Math.abs(e.yuk-20)<1e-9&&Math.abs(e.p[0][0]-10)<1e-9&&Math.abs(e.p[0][1]-5)<1e-9;
    step(hist,redo);step(hist,redo);
    window.print=()=>{};window.form=async()=>['1000','A4','x'];await pafta();
    const im=document.querySelector('#pafta svg svg');
    s.pafta=!!im&&im.getAttribute('viewBox')=='0.5 0.5 0.5 0.5'&&/scale\\(1 -1\\)/.test(im.parentNode.getAttribute('transform'));
    s.bozuk=resimKirpim({kirp:['"><img>',0,1,1]}).join()=='0,0,1,1';
    let hata='';sel=new Set([D.e[0]]);resimKirpBaslat();try{await point([100,100,0]);await point([110,110,0])}catch(x){hata=String(x)}
    s.disari=D.e[0].w==10;setTool('sec');
    return s}""")
    print(r, err); assert not err and all(r.values())
