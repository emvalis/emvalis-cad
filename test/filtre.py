# SC-02..03 ayrıntılı filtre: python3 test/filtre.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{ensure('K');layer('K').kilit=true;const P=(a,b)=>[a,b,0];
    D.e=[{t:'L',p:[P(0,0),P(10,0)]},{t:'L',closed:true,p:[P(0,0),P(10,0),P(10,10),P(0,10)],oz:{ada:101}},
    {t:'C',p:[P(0,0)],r:1,renk:'#ff0000',tip:'kesik',kal:3},{t:'A',p:[P(0,0)],r:10,a0:0,a1:Math.PI},
    {t:'P',p:[P(1,1)],name:'İst1'},{t:'L',layer:'K',p:[P(0,0),P(5,0)]}].map(e=>({layer:'0',...e}));refresh();
    const f=(k,i)=>{filtreUygula(k,i);document.querySelectorAll('dialog[open]').forEach(d=>d.close());return D.e.map((e,n)=>sel.has(e)?n:-1).filter(n=>n>=0)};
    return {boy:f({boy:[10,32]}),alan:f({alan:[50,null]}),stil:f({renk:'#ff0000',tip:'kesik',kal:3}),oz:f({oz:'ADA=101'}),ad:f({ad:'ist'}),
    yeni:f({tur:'cizgi'}),ekle:f({tur:'C'},'ekle'),cikar:f({tur:'cizgi'},'cikar'),icinde:f({tur:'alan'},'icinde')}}""")
    # pencere: hatalı girişte açık kalır, düzeltilince seçer
    g.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent=='Filtreyle seç').click()")
    g.fill('#f-boy0','abc'); g.click('#f-ok'); r['hata']=g.inner_text('#f-hata')
    g.fill('#f-boy0','31,5'); g.click('#f-ok'); r['pencere']=g.evaluate("D.e.map((e,n)=>sel.has(e)?n:-1).filter(n=>n>=0)")
    print(r,err)
    assert not err
    assert r=={'boy':[0,3],'alan':[1],'stil':[2],'oz':[1],'ad':[4],'yeni':[0],'ekle':[0,2],'cikar':[2],'icinde':[],
      'hata':'Geçersiz sayı: abc','pencere':[1]}
