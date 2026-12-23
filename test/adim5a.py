# J1, J2 denetimi: python3 test/adim5a.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const f=v=>+v.toFixed(2),K=[[500000,4400000,0],[500100,4400000,0],[500100,4400100,0],[500000,4400100,0]];
    D.e=[{t:'L',layer:'0',closed:true,p:K}];refresh();sel=new Set(D.e);
    return {arsiv:[10,50,1000,10000,30000].map(a=>f(sinirArsiv(a))),gecici:sinirGecici(K,0.21).map(f),ters:sinirGecici([...K].reverse(),0.21).map(f)}}""")
    g.evaluate("()=>{parselBilgi()}"); i=g.locator('dialog[open] input')
    i.nth(2).fill('101'); i.nth(3).fill('5'); i.nth(5).fill('10035'); g.click('dialog[open] button[value=ok]'); g.wait_for_function('D.e[0].oz')
    r.update(g.evaluate("()=>{const k=alanKontrolHesap(D.e,0)[0],y=yeniParsel(D.e[0]).oz;return {oz:D.e[0].oz,uygun:k.uygun,y}}"))
    print(r,err)
    assert not err and r=={'arsiv':[0.5,1.3,8.8,39.8,92.3],'gecici':[9940.69,10059.49],'ters':[9940.69,10059.49],'oz':{'ada':'101','parsel':'5','tapu_alani':10035},'uygun':True,'y':{'ada':'101'}}
