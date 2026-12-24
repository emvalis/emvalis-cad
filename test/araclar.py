# Araçlara gerçek tıklama yapıp eski/yeni sonucu karşılaştırır: python3 test/araclar.py ESKI YENI
import sys,os,json
from playwright.sync_api import sync_playwright
SAHNE='''()=>{window.log=[];window.alert=window.bildir=m=>log.push(String(m));D.e=[{t:'L',layer:'0',closed:true,p:[[10,10,0],[40,10,0],[40,40,0],[10,40,0]]},{t:'C',layer:'0',p:[[70,30,0]],r:10}];refresh();view={y:50,x:40,k:6};snap=false}'''
SENARYO={'L':[(5,5),(50,8)],'C':[(20,60),(30,60)],'A':[(5,60),(10,70),(20,60)],'DK':[(45,45),(60,60)],'OL':[(10,10),(40,10),(25,0)],
'ES':[(35,5),(45,45),(40,40),(50,50)],'SP':[(5,5),(20,20),(30,5)],'OA':[(10,10),(40,10),(10,40),(25,25)],'OR':[(80,30),(90,45)],'OC':[(80,30),(90,45)],
'AL':[(25,25)],'AR':[(0,0),(30,0),(30,30)],'AC':[(30,0),(0,0),(0,30)],'ZW':[(0,0),(30,30)]}
if len(sys.argv)<3: print('atlandı: eski ve yeni klasör verilmeli'); sys.exit(0)
with sync_playwright() as p:
    br=p.chromium.launch();res=[]
    for d in sys.argv[1:3]:
        out={}
        for t,noktalar in SENARYO.items():
            pg=br.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.goto('file://'+os.path.abspath(d)+'/index.html');pg.wait_for_timeout(500)
            pg.evaluate(SAHNE);pg.evaluate('t=>setTool(t)',t)
            for n in noktalar:
                x,y=pg.evaluate('n=>{const[a,b]=S(n),r=cv.getBoundingClientRect();return[r.x+a,r.y+b]}',list(n));pg.mouse.click(x,y);pg.wait_for_timeout(60)
            pg.evaluate('()=>finish()')
            out[t]=pg.evaluate('()=>JSON.stringify([D,log,pts,sel.size,view,tool],(k,v)=>k=="id"||k=="surum"?undefined:v)');assert not err,(d,t,err);pg.close()
        res.append(out)
fark=[t for t in SENARYO if res[0][t]!=res[1][t]]
bos=[t for t,v in res[1].items() if json.loads(v)[0]['e'][0]['p'][2]==[40,40,0] and len(json.loads(v)[0]['e'])==2 and not json.loads(v)[1] and json.loads(v)[4]=={'y':50,'x':40,'k':6} and not json.loads(v)[3]]
print(len(SENARYO),'araç, fark:',fark,'| etkisi görülmeyen:',bos);assert not fark
