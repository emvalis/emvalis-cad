# A5 ve A10 denetimi: python3 test/adim3a.py
import pathlib, base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(1000)
    r=g.evaluate("""async()=>{const Y=500000,X=4420000,q=(a,b,z)=>[Y+a,X+b,z];
    D={ly:[{n:'Yapı',c:'#ff0000',v:true}],e:[{t:'L',layer:'Yapı',closed:true,p:[q(0,0,1),q(10,0,2),q(10,10,3)],oz:{nitelik:'Bahçe'}},{t:'L',layer:'Yapı',p:[q(0,0,0),q(5,5,0)]},{t:'P',layer:'Yapı',name:'N1',p:[q(1,2,99.5)]}]};refresh();
    const asil=D.e,boz=()=>{D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]};refresh()},ozet=()=>({n:D.e.length,alan:+area(D.e.find(e=>e.closed).p).toFixed(2),oz:D.e.find(e=>e.closed).oz?.nitelik,ad:D.e.find(e=>e.t=='P').name,z:+D.e.find(e=>e.t=='P').p[0][2].toFixed(2),ly:D.e[0].layer});
    let cikti;down=(n,t)=>cikti=t;
    const gj=JSON.stringify({type:'FeatureCollection',features:geoNesneleri('ITRF/33/3')});boz();await gisDosyalari([['a.geojson',utf(gj)]],'ITRF/33/3');const geo=ozet();
    D={ly:[{n:'Yapı',c:'#f00',v:true}],e:asil};refresh();shpVer();const zip=cikti;boz();await gisDosyalari([['s.zip',zip]],'ITRF/33/3');const shp=ozet();
    await projeYaz('bir');const n1=D.e.length;await projeGec(null);add({t:'P',layer:'0',p:[[1,1,0]]});await projeYaz('iki');await projeGec('bir');step(hist,redo);
    return {geo,shp,proje:[D.ad,D.e.length==n1,(await projeAdlari()).sort()],zip:btoa(String.fromCharCode(...zip))}}""")
    open('/tmp/t.zip','wb').write(base64.b64decode(r.pop('zip')))
    print(r,err)
    bek={'n':3,'alan':50,'oz':'Bahçe','ad':'N1','z':99.5,'ly':'Yapı'}
    assert not err and r['geo']==bek and r['shp']==bek and r['proje']==['bir',True,['bir','iki']]
