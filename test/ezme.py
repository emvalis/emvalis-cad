# VM-06 (son kısım): ezmelerin yerine gelen olay ve kayıtlar: python3 test/ezme.py
import pathlib, re
from playwright.sync_api import sync_playwright
kok = pathlib.Path(__file__).parent.parent
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.on('console', lambda m: m.type == 'error' and err.append(m.text))
    g.goto((kok / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{const bekle=()=>new Promise(o=>setTimeout(o,500)),ly=D.ly[0].n,s={};
    D.e=[];sel.clear();refresh();
    setTool('mv'); s.bekler=tool=='sec'&&bekleyen=='mv';
    setTool('sec'); s.iptal=bekleyen===null;
    kirli.hidden=true; mark(); s.kirli=!kirli.hidden&&dosyayaKaydedilmedi;
    form('Deneme',['Başlangıç noktası']); s.sec=[...dlg.querySelectorAll('button')].some(x=>x.textContent=='Ekrandan seç'); dlg.close();
    view={y:0,x:0,k:5}; tool='sec'; pts=[]; cizimKotu=7; s.kot=snapped(10,10)[2]==7;
    pts=[[0,0,0]]; semtKilidi={semt:100,ref:pts[0]}; const q=snapped(W/2+50,H/2-40); s.semt=Math.abs(q[1])<1e-9&&q[2]==7;
    pts=[]; semtKilidi=null; cizimKotu=null;
    D.e=[{t:'C',layer:ly,p:[[0,0,0]],r:10}];refresh();YAK.ceyrek=true; const c=objeYakala(...S([0,10])); s.ceyrek=!!c&&Math.abs(c[1]-10)<1e-6; YAK.ceyrek=false;
    s.disarida=!disarida({t:'E',p:[[0,0]],rx:5,ry:2})&&disarida({t:'E',p:[[9999,9999]],rx:5,ry:2});
    D.e=[{t:'E',layer:ly,p:[[10,10,0]],rx:4,ry:2,rot:0}];refresh();uygula(p=>p,2,0);s.donustur=D.e[0].rx==8&&D.e[0].ry==4;
    await bekle();let n=0;olay.dinle('altlik-cizildi',()=>n++);draw();draw();draw();await bekle();s.tekKare=n==1;
    D.e=[{t:'L',layer:ly,p:[[1000,1000],[1100,1100]]}];refresh();ayar.animasyon=true;view={y:0,x:0,k:5};fit();s.yumusak=view.y==0;await bekle();s.sigdi=Math.abs(view.y-1050)<1e-6;
    return s}""")
    print(r, err)
    assert not err and all(r.values()), r
# çekirdek fonksiyonlar bir daha ezilmesin
adlar = 'setTool|mark|form|draw|fit|uygula|renk|snapped|objeYakala|disarida|altlikCiz|cross|budaObje|uzatObje'
ezme = [f'{f.name}: {s}' for f in (kok / 'js').rglob('*.js') for s in re.findall(rf'^(?:window\.)?(?:{adlar}) = .*', f.read_text(encoding='utf-8'), re.M) if f.name != 'tema.js']
print(ezme); assert not ezme
