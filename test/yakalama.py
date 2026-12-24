# Eski ve yeni yakalamayı karşılaştırır: python3 test/yakalama.py ESKI_KLASOR YENI_KLASOR
import sys,os
from playwright.sync_api import sync_playwright
J='''()=>{let s=7;const r=n=>(s=s*48271%2147483647)/2147483647*n,P=()=>[r(100),r(100),0];D.e=[];
for(let i=0;i<150;i++){const t=i%5,e={layer:'0'};D.e.push(t<2?{...e,t:'L',p:[P(),P(),P()],closed:!!t}:t==2?{...e,t:'C',p:[P()],r:1+r(9)}:t==3?{...e,t:'A',p:[P()],r:1+r(9),a0:r(3),a1:3+r(3)}:{...e,t:'P',p:[P()]})}
refresh();view={y:50,x:50,k:6};const out=[];let n=0;
for(const arac of['sec','L','AL','ES','ZW'])for(const son of[0,1])for(const dik of[false,true])for(const hepsi of[true,false]){
tool=arac;pts=son?[[40,60,0]]:[];ayar.dik=dik;for(const k in YAK)YAK[k]=hepsi||r(1)<.5;
for(let i=0;i<150;i++){const q=snapped(r(W),r(H));if(q.s)n++;out.push(q.map(v=>v.toFixed(6)).join()+(q.s||''))}}return{out,n}}'''
if len(sys.argv)<3: print('atlandı: eski ve yeni klasör verilmeli'); sys.exit(0)
with sync_playwright() as p:
    br=p.chromium.launch();res=[]
    for d in sys.argv[1:3]:
        pg=br.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.goto('file://'+os.path.abspath(d)+'/index.html');pg.wait_for_timeout(800)
        x=pg.evaluate(J);pg.mouse.move(600,400);pg.mouse.click(600,400);pg.wait_for_timeout(200);assert not err,err;res.append(x)
a,b=res;fark=sum(i!=j for i,j in zip(a['out'],b['out']))
print(len(a['out']),'deneme,',a['n'],'yakalama,',fark,'fark');assert fark==0
