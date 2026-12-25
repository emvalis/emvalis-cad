# Teğet daire yöntemleri (CZ-05..08): python3 test/teget-daire.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 1300, 'height': 800}); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.on('console', lambda m: m.type == 'error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    j = g.evaluate
    # hesap: rastgele öğelerde her çözüm gerçekten teğet olmalı
    s = j("""()=>{let k=7;const rs=()=>(k=(k*16807)%2147483647)/2147483647,s={};
    const O=[500000,4420000],nk=()=>[O[0]+rs()*200,O[1]+rs()*200,0];
    const sec=()=>{if(rs()<.5){const a=nk(),b=nk();return tegetOgesi({t:'L',p:[a,b]},a.map((v,i)=>(v+b[i])/2))}
      const m=nk(),R=5+rs()*40;return tegetOgesi({t:'C',p:[m],r:R},[m[0]+R,m[1],0])};
    const teget=(c,q)=>{if(q.R){const d=dist(c.p[0],q.m);return Math.min(Math.abs(d-q.R-c.r),Math.abs(d-Math.abs(q.R-c.r)))<1e-4}
      const dx=q.b[0]-q.a[0],dy=q.b[1]-q.a[1];return Math.abs(Math.abs((c.p[0][0]-q.a[0])*dy-(c.p[0][1]-q.a[1])*dx)/Math.hypot(dx,dy)-c.r)<1e-4};
    for(const [ad,n,sec2] of [['tty',2,{r:30}],['ttt',3,{}]]){let bulunan=0,dogru=true;
      for(let i=0;i<300;i++){const q=[...Array(n)].map(sec),c=tegetDaire(q,sec2);if(c){bulunan++;dogru&&=q.every(x=>teget(c,x))}}
      s[ad+'_dogru']=dogru;s[ad+'_bulunan']=bulunan>100}
    // 6-8-10 üçgeni: iç teğet r=2, hipotenüs dışındaki dış teğet r=12
    const A=[O[0],O[1],0],B=[O[0]+8,O[1],0],C=[O[0],O[1]+6,0],kn=(a,b,t)=>tegetOgesi({t:'L',p:[a,b]},[a[0]+(b[0]-a[0])*t[0]+t[1],a[1]+(b[1]-a[1])*t[0]+t[2],0]);
    let c=tegetDaire([kn(A,B,[.25,0,0]),kn(A,C,[.33,0,0]),kn(B,C,[.5,0,0])]);s.ic_teget=Math.abs(c.r-2)<1e-6&&Math.abs(c.p[0][0]-O[0]-2)<1e-6;
    c=tegetDaire([kn(A,B,[1.5,0,0]),kn(A,C,[2,0,0]),kn(B,C,[.5,0,0])]);s.dis_teget=Math.abs(c.r-12)<1e-6;
    s.paralel_yok=!tegetDaire([kn(A,B,[.5,0,0]),kn(C,[O[0]+8,O[1]+6,0],[.5,0,0])],{r:1});
    return s}""")
    def kur(t):
        j("""t=>{D.e=[{t:'L',p:[[0,0,0],[100,0,0]],layer:D.ly[0].n},{t:'L',p:[[0,0,0],[0,100,0]],layer:D.ly[0].n},
        {t:'L',p:[[100,0,0],[0,100,0]],layer:D.ly[0].n}];D.ly[0].kilit=false;hist=[];redo=[];cur=D.ly[0].n;refresh();view.x=45;view.y=45;view.k=5;setTool(t)}""", t)
        g.wait_for_timeout(100)
    def tikla(y, x):
        a, c = j('q=>{const r=cv.getBoundingClientRect(),s=S(q);return [s[0]+r.left,s[1]+r.top]}', [y, x])
        g.mouse.move(a, c); g.mouse.click(a, c)
    def yaz(t):
        g.fill('#in', t); g.press('#in', 'Enter')
    kur('TTY'); tikla(30, 0); tikla(0, 30); yaz('-5')
    s['eksi_yaricap'] = j('D.e.length') == 3
    yaz('10')
    s['tty_tiklama'] = j('D.e.length==4 && Math.abs(D.e[3].p[0][0]-10)<1e-6 && Math.abs(D.e[3].p[0][1]-10)<1e-6')
    j('step(hist,redo)'); s['geri_al'] = j('D.e.length') == 3
    kur('TTT'); tikla(30, 0); tikla(30, 0)
    s['ayni_nesne'] = 'zaten' in g.inner_text('#hint')
    tikla(0, 30); tikla(50, 50)
    s['ttt_tiklama'] = j('D.e.length==4 && Math.abs(D.e[3].r-(200-Math.hypot(100,100))/2)<1e-6')
    kur('MT'); yaz('20,30'); tikla(60, 0)
    s['merkez_teget'] = j('D.e.length==4 && Math.abs(D.e[3].r-30)<1e-9')
    kur('TTY'); j('D.ly[0].kilit=true'); tikla(30, 0)
    s['kilitli'] = 'kilitli' in g.inner_text('#hint') and j('D.e.length') == 3
    kur('TTY'); tikla(30, 0); g.keyboard.press('Escape'); j("setTool('TTY')"); tikla(0, 30); yaz('10')
    s['esc_sifirlar'] = j('D.e.length') == 3
    kur('TTT'); tikla(30, 0); tikla(0, 30)
    a, c = j('()=>{const r=cv.getBoundingClientRect(),s=S([50,50]);return [s[0]+r.left,s[1]+r.top]}'); g.mouse.move(a, c)
    g.wait_for_timeout(200); g.screenshot(path='/tmp/onizleme.png')
    print(s, err); assert all(s.values()) and not err; b.close()
