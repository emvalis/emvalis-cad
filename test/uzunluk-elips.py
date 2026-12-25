# DZ uzunluk değiştirme ve elips buda/uzat: python3 test/uzunluk-elips.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const f=v=>+v.toFixed(3),P=(a,b,z=0)=>[a,b,z];
    const L={t:'L',layer:'0',p:[P(0,0),P(10,0),P(10,10,5)]},A={t:'A',layer:'0',p:[P(0,0)],r:10,a0:0,a1:1};
    const u=(e,p,m)=>{const s=uzunlukDegistir(e,p,m);return typeof s=='string'?'hata':s.t=='A'?[f(s.a0),f(s.a1)]:s.p.map(q=>q.map(f))};
    const uz={ekle:u(L,P(10,9),'+5'),toplam:u(L,P(10,9),'15'),bas:u(L,P(1,0),'-2,5'),fazla:u(L,P(10,9),'-11'),bos:u(L,P(10,9),''),
      yay:u(A,P(Math.cos(.9)*10,Math.sin(.9)*10),'+5'),yaybas:u(A,P(10,0),'5'),cok:u(A,P(10,0),'100')};
    const E={t:'E',layer:'0',p:[P(0,0)],rx:10,ry:5,rot:0},X={t:'L',layer:'0',p:[P(0,-20),P(0,20)]};
    const yay=TUR.E.buda(E,P(10,0),[X]),uc=e=>[elipsNokta(e,e.a0),elipsNokta(e,e.a1)].map(q=>[f(q[0])+0,f(q[1])+0]);
    const kisa={...E,a0:2,a1:4},uzun=TUR.E.uzat(kisa,elipsNokta(E,3.9),[X]);
    const el={buda:uc(yay[0]),tek:typeof TUR.E.buda(E,P(10,0),[]),uzat:uc(uzun[0])[1],tam:typeof TUR.E.uzat(E,P(10,0),[X])};
    // elips, çizgi ve daire için sınır; çit ile elips budama
    D.e=[E,{t:'L',layer:'0',p:[P(0,0),P(20,0)]},{t:'C',layer:'0',p:[P(10,0)],r:3}];refresh();
    const s=budaObje(D.e[1],P(15,0),[E]);el.cizgi=s[0].p.map(q=>q.map(f));el.daire=budaObje(D.e[2],P(13,0),[E])[0].t;
    D.e=[E,X];refresh();el.cit=[citUygula(P(8,-1),P(12,1),budaObje),D.e[0].a0!==undefined];step(hist,redo);el.geri=D.e[0].a0===undefined;
    return {uz,el}}""")
    g.evaluate("()=>{D.e=[{t:'L',layer:'0',p:[[0,0,0],[10,0,0]]}];refresh();view={y:5,x:0,k:20};setTool('UD');draw()}")
    box=g.locator('#cv').bounding_box(); x,y=g.evaluate("S([9,0])")
    g.mouse.click(box['x']+x,box['y']+y); g.wait_for_selector('dialog[open] input'); g.fill('dialog[open] input','+2'); g.keyboard.press('Enter'); g.wait_for_timeout(300)
    r['tik']=g.evaluate("D.e[0].p[1][0]")
    print(r,err)
    assert not err and r['tik']==12
    assert r['uz']=={'ekle':[[0,0,0],[10,0,0],[10,15,5]],'toplam':[[0,0,0],[10,0,0],[10,5,2.5]],'bas':[[2.5,0,0],[10,0,0],[10,10,5]],
      'fazla':'hata','bos':'hata','yay':[0,1.5],'yaybas':[0.5,1],'cok':'hata'}
    assert r['el']=={'buda':[[0,5],[0,-5]],'tek':'string','uzat':[0,-5],'tam':'string','cizgi':[[0,0,0],[10,0,0]],'daire':'A','cit':[1,True],'geri':True}
