# DZ-06 daire, yay, elips tutamakları (gerçek fareyle): python3 test/tutamak.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    def surukle(obje,a,c):
        g.evaluate("o=>{D.e=[{layer:'0',...o}];refresh();view={y:0,x:0,k:10};snap=false;setTool('sec');sel=new Set(D.e);draw()}",obje)
        g.wait_for_timeout(100)
        box=g.locator('#cv').bounding_box()
        def git(q):
            x,y=g.evaluate("q=>S(q)",q); g.mouse.move(box['x']+x,box['y']+y)
        git(a); g.mouse.down(); git(c); g.mouse.up()
        return g.evaluate("(()=>{const e=D.e[0],f=v=>+v.toFixed(1);return {p:e.p[0].slice(0,2).map(f),r:e.r&&f(e.r),a0:e.a0===undefined?undefined:f(e.a0),a1:e.a1===undefined?undefined:f(e.a1),rx:e.rx&&f(e.rx),ry:e.ry&&f(e.ry)}})()")
    C={'t':'C','p':[[0,0,0]],'r':5}; A={'t':'A','p':[[0,0,0]],'r':10,'a0':0,'a1':1.5708}; E={'t':'E','p':[[0,0,0]],'rx':10,'ry':5,'rot':0}
    r={'daire':surukle(C,[5,0],[8,0]),'yayUc':surukle(A,[10,0],[0,-10]),'yayOrta':surukle(A,[7.07,7.07],[4,4]),
       'elipsX':surukle(E,[10,0],[14,0]),'elipsY':surukle(E,[0,5],[0,8]),
       'elipsUc':surukle({**E,'a0':0,'a1':1.5708},[0,5],[-10,0])}
    n=g.evaluate("(()=>{step(hist,redo);return D.e[0].a1})()")
    print(r,n,err)
    assert not err
    assert r['daire']['r']==8 and r['daire']['p']==[0,0]
    assert r['yayUc']['a0']==4.7 and r['yayUc']['a1']==1.6 and r['yayUc']['r']==10
    assert r['yayOrta']['r']==18.4 and r['yayOrta']['p']==[17,17]
    assert r['elipsX']['rx']==14 and r['elipsY']['ry']==8 and r['elipsUc']['a1']==3.1 and abs(n-1.5708)<1e-6
