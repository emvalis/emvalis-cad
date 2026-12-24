# VM-02 delikli alanda sabit noktadan ifraz ve delikli sınırla hacim: python3 test/delik-hacim.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{const s={},M=[];window.bildir=m=>M.push(String(m));let cevap;window.form=async()=>cevap;
    const K=(q,z=0)=>q.map(([x,y])=>[500000+x,4400000+y,z]),Dd=(x,y,w,h)=>K([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
    const A=()=>({t:'L',closed:true,layer:'0',p:Dd(0,0,100,50),delik:[Dd(40,15,20,20)],oz:{ada:'7',parsel:'1'}});
    const kur=(...e)=>{D={ly:[{n:'0',c:'#ffffff',v:true}],e};sel=new Set([D.e[0]]);view={y:500050,x:4400025,k:6};refresh()};
    const dugme=ad=>[...document.querySelectorAll('button')].find(b=>b.textContent==ad).click();
    // gerçek komut: sol alt köşeden yarı alan
    kur(A());cevap=['500000,4400000','2300'];dugme('İfraz (sabit noktadan)');await new Promise(r=>setTimeout(r,200));
    s.sabit=D.e.length==2&&D.e.every(e=>Math.abs(netAlan(e)-2300)<0.01&&e.oz.ada=='7'&&!e.oz.parsel);
    // kenar ortasından, farklı alanlar ve iki dönüş yönü: toplam korunmalı
    let kotu=0,olan=0;for(const ters of [0,1])for(const S0 of [[50,0],[0,25],[100,0],[20,50]])for(let al=200;al<4600;al+=300){const e=A();if(ters)e.p.reverse();
      const q=delikliSabitIfraz(e,K([S0])[0],al);if(!q)continue;olan++;if(Math.abs(netAlan(q[0])-al)>0.01||Math.abs(netAlan(q[0])+netAlan(q[1])-4600)>0.01)kotu++}
    s.tarama=kotu==0&&olan>100;
    // hacim: z=10 düz zemin, 100x50 sınır, 20x20 delik, referans 0
    const nokta=[[0,0],[100,0],[100,50],[0,50],[50,25],[30,10],[70,40]].map(q=>({t:'P',layer:'0',p:K([q],10)}));
    const sinir={...A(),p:Dd(0,0,100,50)};
    kur(sinir,...nokta);sel=new Set([D.e[0]]);cevap=['MODEL'];await modelOlustur();
    let T=ucgenler('MODEL').map(e=>e.p),h=hacimHesap(T,0);s.hacim=Math.abs(h.alan-4600)<0.01&&Math.abs(h.kazi-46000)<0.1&&h.dolgu<1e-6;
    s.bos=!T.some(t=>icinde([0,1].map(k=>(t[0][k]+t[1][k]+t[2][k])/3),sinir.delik[0]));
    // eğimli zemin z = x/10, girintili (L) ve iki delik: kalan hacim = tam - delikler
    const P=[[0,0],[100,0],[100,50],[0,50]].map(([x,y])=>K([[x,y]],x/10)[0]),
      L=K([[10,10],[35,10],[35,20],[20,20],[20,40],[10,40]]),U2=Dd(60,5,13,7).reverse();
    h=hacimHesap(modelKur(P,[],null,[L,U2]),0);
    const ml=(q)=>{let A=0,Mx=0;q.forEach((a,i)=>{const b=q[(i+1)%q.length],x0=a[0]-500000,y0=a[1]-4400000,x1=b[0]-500000,y1=b[1]-4400000,c=x0*y1-x1*y0;A+=c/2;Mx+=(x0+x1)*c/6});return[Math.abs(A),Math.abs(Mx)]};
    const [a1,m1]=ml(L),[a2,m2]=ml(U2);
    s.egimli=Math.abs(h.alan-(5000-a1-a2))<0.01&&Math.abs(h.kazi-(25000-(m1+m2)/10))<0.1;
    return s}""")
    print(r, err); assert not err and all(r.values())
