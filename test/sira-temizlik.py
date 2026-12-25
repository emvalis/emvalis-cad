# DZ çizim sırası ve temizlik: python3 test/sira-temizlik.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const L=(n,y)=>({t:'L',layer:'0',n,p:[[y,0,0],[y+10,0,0]]});
    D.e=[L('a',0),L('uzak',100),L('b',5),L('c',8)];refresh();const ad=()=>D.e.map(e=>e.n).join(',');
    const yap=y=>{sel=new Set(D.e.filter(e=>e.n=='a'));cizimSirasi(y);return ad()};
    const s={on:yap('on'),enon:yap('en-on'),arka:yap('arka'),enarka:yap('en-arka'),degismez:cizimSirasi('en-arka'),secili:sel.size};
    step(hist,redo);s.geri=ad();return s}""")
    r['temiz']=g.evaluate("""()=>{ensure('K');layer('K').kilit=true;ensure('BOS');const P=(a,b,z=0)=>[a,b,z],L=(p,o={})=>({t:'L',layer:'0',p,...o});
    D.e=[L([P(0,0),P(0,0),P(5,0)]),L([P(0,0),P(5,0)]),L([P(1,1),P(1,1.0004)]),L([P(2,2),P(2,2,3)]),
      L([P(0,0),P(9,0),P(9,9),P(0,0)],{closed:true}),{t:'C',layer:'0',p:[P(0,0)],r:0},{t:'T',layer:'0',p:[P(0,0)],text:'  '},L([P(3,3),P(3,3)],{layer:'K'})];
    refresh();const once=JSON.stringify(D.e),q=temizlikPlani();
    return [q.cift,q.bozuk,q.kose,q.bos.map(l=>l.n),q.kalan.map(e=>e.p.length),once==JSON.stringify(D.e)]}""")
    g.evaluate("()=>{temizle()}"); g.wait_for_selector('dialog[open]')
    g.locator('dialog[open] button').first.click(); g.wait_for_timeout(300); r['sonra']=g.evaluate("D.e.length")
    print(r,err)
    assert not err
    assert r=={'on':'uzak,b,a,c','enon':'uzak,b,c,a','arka':'uzak,b,a,c','enarka':'a,uzak,b,c','degismez':False,'secili':1,
      'geri':'uzak,b,a,c','temiz':[1,3,2,['BOS'],[2,2,3,2],True],'sonra':4}
