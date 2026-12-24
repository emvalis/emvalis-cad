# VM-02 delikli alanda ifraz, tevhit, yola terk ve buda: python3 test/delik-kes.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("""()=>{window.M=[];window.cevap=[];
    const DK_=(x,y,w,h)=>[[x,y,0],[x+w,y,0],[x+w,y+h,0],[x,y+h,0]];
    window.DK_=DK_;
    window.kur=(...e)=>{D={ly:[{n:'0',c:'#ffffff',v:true}],e:e};view={y:50,x:25,k:6};sel=new Set([D.e[0]]);setTool('sec');refresh()};
    // 100 x 50 alan, ortasında 20 x 20 delik: net 4600
    window.A=(oz)=>({t:'L',closed:true,layer:'0',p:DK_(0,0,100,50),delik:[DK_(40,15,20,20)],oz:oz});
    window.bildir=m=>M.push(String(m));window.form=async()=>cevap}""")
    tikla = lambda q: g.mouse.click(*g.evaluate("q=>{const[a,b]=S(q),r=cv.getBoundingClientRect();return[r.x+a,r.y+b]}", q))
    komut = lambda ad: g.evaluate("k=>[...document.querySelectorAll('details button')].find(b=>b.textContent==k).click()", ad)
    say = lambda: g.evaluate("()=>D.e.map(e=>[+netAlan(e).toFixed(2),e.delik?.length||0,e.p.length])")
    r = {}
    # alana göre ifraz, hat deliğin içinden geçer (sol kenardan 2300 m² = tam yarı)
    g.evaluate("()=>{kur(A({ada:'1',parsel:'2'}));cevap=['2300']}"); komut('İfraz (alana göre)'); tikla([0, 25, 0]); g.wait_for_timeout(200)
    s = say(); r['ifraz'] = [x[0] for x in s] == [2300, 2300] and [x[1] for x in s] == [0, 0] and [x[2] for x in s] == [8, 8]
    r['parselNo'] = g.evaluate("()=>D.e.every(e=>e.oz.ada=='1'&&!e.oz.parsel)")
    # hat deliğe değmez: delik tek parçada kalır
    g.evaluate("()=>{kur(A());cevap=['1000']}"); komut('İfraz (alana göre)'); tikla([0, 25, 0]); g.wait_for_timeout(200)
    s = say(); r['ifrazDelikKalir'] = sorted((x[0], x[1]) for x in s) == [(1000, 0), (3600, 1)]
    # yönlü ifraz (fareyle): 3 eşit parça
    g.evaluate("()=>{kur(A());cevap=['kenara dik','eşit parça','3','-']}"); komut('İfraz (yönlü / çok parçalı)'); r['yonluArac'] = g.evaluate("()=>tool") == 'YI'
    tikla([2, 0, 0]); g.wait_for_timeout(200)
    s = say(); r['yonlu'] = len(s) == 3 and all(abs(x[0] - 4600 / 3) < 0.02 for x in s)
    # yola terk: hat delikten geçer, x<50 tarafı yol
    g.evaluate("""()=>{kur(A({tapu_alani:4600}));setTool('YT');point([50,-10,0]);point([50,60,0]);point([0,0,0])}""")
    r['terk'] = g.evaluate("()=>D.e.length==2&&netAlan(D.e[0])==2300&&netAlan(D.e[1])==2300&&D.e[0].oz.tapu_alani==2300&&D.e[1].layer=='YOLA TERK'&&!D.e[0].delik")
    # tevhit: komşu parselin ve delikli parselin birleşimi; delik korunur
    g.evaluate("()=>{kur(A(),{t:'L',closed:true,layer:'0',p:DK_(100,0,10,50)});sel=new Set(D.e);cokluTevhit()}")
    r['tevhit'] = say() == [[5100, 1, g.evaluate("()=>D.e[0].p.length")]]
    # deliği tam dolduran parsel deliği kapatır
    g.evaluate("()=>{kur(A(),{t:'L',closed:true,layer:'0',p:DK_(40,15,20,20).reverse()});sel=new Set(D.e);cokluTevhit()}")
    r['dolgu'] = say() == [[5000, 0, 4]]
    # deliğe kısmen giren parsel reddedilir, çizim değişmez
    r['red'] = g.evaluate("()=>{kur(A(),{t:'L',closed:true,layer:'0',p:DK_(40,15,10,20)});sel=new Set(D.e);try{cokluTevhit();return false}catch{return D.e.length==2}}")
    # buda: delik kenarı iki çizgiyle kesilir, yalnız delik açılır
    g.evaluate("()=>{kur(A(),{t:'L',layer:'0',p:[[45,10,0],[45,40,0]]},{t:'L',layer:'0',p:[[55,10,0],[55,40,0]]});setTool('TR')}")
    tikla([50, 15, 0]); g.wait_for_timeout(150)
    r['budaDelik'] = g.evaluate("()=>{const a=D.e.find(e=>e.closed),c=D.e.filter(e=>!e.closed&&e.p.length>2);return D.e.length==4&&!a.delik&&netAlan(a)==5000&&c.length==1}")
    # buda: dış sınır; delik kapalı çizgi olarak kalır
    g.evaluate("()=>{kur(A(),{t:'L',layer:'0',p:[[20,-10,0],[20,10,0]]},{t:'L',layer:'0',p:[[80,-10,0],[80,10,0]]});setTool('TR')}")
    tikla([50, 0, 0]); g.wait_for_timeout(150)
    r['budaDis'] = g.evaluate("()=>D.e.length==4&&!D.e.some(e=>e.delik)&&D.e.filter(e=>e.closed).length==1&&netAlan(D.e.find(e=>e.closed))==400")
    g.evaluate("()=>step(hist,redo)"); r['geriAl'] = g.evaluate("()=>D.e.length==3&&D.e[0].delik.length==1")
    # delik kenarı kesişimde sınır sayılır
    r['sinir'] = g.evaluate("()=>cross([0,25,0],[100,25,0],A()).length==4")
    # rastgele 3000 hat: iki yanın net alanları toplamı değişmemeli (girintili şekil, iki delik, gerçek koordinat büyüklüğü)
    r['rastgele'] = g.evaluate('''()=>{const K=q=>q.map(([x,y])=>[500000+x,4400000+y,0]);let s=7;const z=()=>(s=s*48271%2147483647)/2147483647;
    const dis=K([[0,0],[100,0],[100,80],[60,80],[60,30],[40,30],[40,80],[0,80]]),H=[K([[10,10],[30,10],[30,60],[10,60]]),K([[70,40],[90,40],[80,70]])];
    let kotu=0;for(let i=0;i<3000;i++){const H2=i%2?[[...dis].reverse(),...H]:[dis,...H],t=z()*Math.PI,n=i%5?[Math.cos(t),Math.sin(t)]:[1,0],o=i%5?K([[z()*100,z()*80]])[0]:K([[[10,30,40,60,70][i%25/5|0],0]])[0],
      top=netAlan({p:dis,delik:H}),a=yariAlan(H2,n,o,0),b=yariAlan(H2,[-n[0],-n[1]],o,0);if(Math.abs(a+b-top)>0.01)kotu++}return kotu==0}''')
    print(r, err); assert not err and all(r.values())
