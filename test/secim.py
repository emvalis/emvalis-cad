# SC-01 pencere, çokgen ve çit seçimi: python3 test/secim.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const P=(a,b)=>[500000+a,4400000+b,0];ensure('K');layer('K').kilit=true;
    D.blok={B:{taban:[0,0],ic:[{t:'L',layer:'0',p:[[-2,0],[2,0]]}]}};
    const o={ic:{t:'L',p:[P(1,1),P(4,4)]},kesen:{t:'L',p:[P(-20,5),P(30,5)]},dis:{t:'L',p:[P(20,20),P(30,30)]},
      nokta:{t:'P',p:[P(2,8)]},daire:{t:'C',p:[P(10,5)],r:2},buyuk:{t:'C',p:[P(5,5)],r:100},
      blok:{t:'I',blok:'B',p:[P(11,2)],sx:1,sy:1,rot:0},kilitli:{t:'L',layer:'K',p:[P(1,2),P(3,2)]}};
    D.e=Object.values(o).map(e=>({layer:'0',...e}));refresh();
    const ad=()=>Object.keys(o).filter((k,i)=>sel.has(D.e[i]));
    const sec=(t,q)=>{sel.clear();setTool(t);q.forEach(x=>point(P(...x)));finish();return ad()};
    const kare=[[0,0],[10,0],[10,10],[0,10]];
    const s={ic:sec('SCI',kare),kesen:sec('SCK',kare),cit:sec('CIT',[[2,0],[2,6]]),
      icbukey:(sel.clear(),alanSecilir({t:'L',p:[P(1,9),P(9,9)]},[[0,0],[10,0],[10,10],[5,2],[0,10]].map(x=>P(...x)),true))};
    sel.clear();setTool('SCK');point(P(0,0));point(P(5,0));finish();s.az=[tool,sel.size];
    step(hist,redo);s.geri=pts.length;setTool('sec');
    view={y:500005,x:4400005,k:10};draw();return s}""")
    def surukle(a,c):
        box=g.locator('#cv').bounding_box()
        xy=lambda q:g.evaluate("q=>S([500000+q[0],4400000+q[1]])",q)
        g.mouse.move(*[v+box[k] for v,k in zip(xy(a),('x','y'))]); g.mouse.down()
        g.mouse.move(*[v+box[k] for v,k in zip(xy(c),('x','y'))]); g.mouse.up()
        return g.evaluate("D.e.map((e,i)=>sel.has(e)?i:-1).filter(i=>i>=0)")
    r['sagdanSola']=surukle([9,9],[-1,4])
    r['soldanSaga']=surukle([-1,9.5],[9,-1])
    print(r,err)
    assert not err
    assert r['ic']==['ic','nokta']
    assert r['kesen']==['ic','kesen','nokta','daire','blok']
    assert r['cit']==['ic','kesen']
    assert r['icbukey'] is False and r['az']==['SCK',0] and r['geri']==1
    assert r['sagdanSola']==[0,1,3,4] and r['soldanSaga']==[0,3]
