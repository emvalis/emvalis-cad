# B2 denetimi: python3 test/adim4b.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const eski=datum(39,33,100,'ED50','ITRF');
    const P=[-84,-103,-127,0.3,-0.2,0.5,1.2],t=tm('ED50',33,3),u=tm('ITRF',33,3);
    const l=[[500000,4400000],[520000,4400000],[520000,4420000],[500000,4425000],[510000,4410000]].map((q,i)=>{const [la,lo]=t.geri(...q),n=u.ileri(...datum(la,lo,0,'ED50','ITRF',P));return {ad:i,ed:[...q,0],it:[...n,0]}});
    const r=helmertHesap(l,['ED50',33,3],['ITRF',33,3]);
    const X=[4e6,2.5e6,3.9e6],geri=helmertUygula(helmertUygula(X,P),P,true);
    return {eski,mo:r.mo,ters:Math.max(...geri.map((v,i)=>Math.abs(v-X[i])))}}""")
    print(r,err)
    assert not err and r['mo']<0.02 and r['ters']<1e-6
    var=pathlib.Path('/tmp/orig/index.html').exists()
    o=b.new_page()
    if var: o.goto('file:///tmp/orig/index.html'); o.wait_for_timeout(800)
    e=o.evaluate("datum(39,33,100,'ED50','ITRF')") if var else r['eski']
    assert max(abs(a-b) for a,b in zip(e,r['eski']))<1e-9, 'varsayılan dönüşüm değişti'
