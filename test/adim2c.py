# E4, E5, B1 denetimi: python3 test/adim2c.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const L=(...p)=>({t:'L',layer:'0',p:p.map(q=>[...q,0])});
    D.e=[L([0,0],[10,0]),L([3,-1],[3,1]),L([7,0],[7,5])];refresh();sel=new Set([D.e[0]]);kesisimBol();
    const boy=D.e.slice(0,3).map(e=>+dist(...e.p).toFixed(3)),n=D.e.length;
    D.e=[L([0,0],[1,0])];refresh();sel=new Set(D.e);return {boy,n}}""")
    g.evaluate("()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())"); g.wait_for_timeout(200)
    g.evaluate("async()=>{hizala();for(const q of [[0,0,0],[10,10,0],[1,0,0],[10,12,0]])point(q)}")
    g.click('dialog[open] button[value=ok]'); g.wait_for_timeout(200)
    g.evaluate("0")
    r['hiza']=g.evaluate("D.e[0].p.map(q=>q.slice(0,2).map(v=>+v.toFixed(6)))")
    g.evaluate("()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());projeAyar()}"); g.locator('dialog[open] select').select_option('ED50/30/3'); g.click('dialog[open] button[value=ok]'); g.wait_for_function('!!D.ayar')
    r['ayar']=g.evaluate("()=>{add({t:'P',p:[[0,0,0]]});step(hist,redo);return D.ayar.sistem}")
    print(r,err); assert not err and r=={'boy':[3,4,3],'n':5,'hiza':[[10,10],[10,12]],'ayar':'ED50/30/3'}
