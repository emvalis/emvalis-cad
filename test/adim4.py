# G1, G2, G3 denetimi: python3 test/adim4.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const f=p=>p.map(v=>+v.toFixed(3)+0);
    const t=takeometriHesap([0,0,10],1.5,[0,100,0],10,'1 110 100 50 2,0 bina\\n2;310;300;50;2').map(n=>f(n.p[0]));
    const y=yanNoktaHesap([0,0,0],[0,100,0],0,'a 20 5\\nb 30 -5').map(n=>f(n.p[0]));
    const a=aplikasyonHesap([0,0,0],[0,100,0],[['1',[50,0,0]]])[0];
    return {t,y,a:[a.aci,a.yatay]}}""")
    # pencereden uçtan uca karne
    g.evaluate("()=>{D.e=[{t:'P',layer:'0',name:'P1',p:[[0,0,10]]},{t:'P',layer:'0',name:'P2',p:[[0,100,10]]}];refresh();takeometri()}")
    d=g.locator('dialog[open]'); i=d.locator('input'); i.nth(0).fill('P1'); i.nth(2).fill('P2'); d.locator('textarea').fill('5 100 100 25 1.5'); d.locator('button[value=ok]').click()
    g.wait_for_function('D.e.length==3'); g.evaluate("()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close())}"); g.wait_for_timeout(200)
    g.evaluate("()=>{aplikasyonKrokisi()}"); i=g.locator('dialog[open] input'); i.nth(0).fill('P1'); i.nth(1).fill('P2'); g.fill('dialog[open] textarea','5'); 
    g.evaluate("()=>{down=(n,t)=>window.csv=t}"); g.click('dialog[open] button[value=ok]'); g.wait_for_function('window.csv')
    r['csv']=g.evaluate("window.csv").split('\r\n')[2]
    print(r,err)
    assert not err and r=={'t':[[50,0,9.5],[50,0,9.5]],'y':[[5,20,0],[-5,30,0]],'a':[100,50],'csv':'5;25,000;0,000;100,0000;100,0000;25,000'}
