# KML al, GPX ver/al, PNG. python3 test/gpx-kml.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];D.blok={};
    const kml='<kml xmlns="http://www.opengis.net/kml/2.2"><Folder><name>K</name><Placemark><name>P1</name><Point><coordinates>33,39,100</coordinates></Point></Placemark><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>33,39 33.001,39 33.001,39.001 33,39</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Folder></kml>';
    const n=await kmlGpxDosyalari([['a.kml',new TextEncoder().encode(kml)]],'ITRF/33/3');
    const a=D.e.find(e=>e.t=='P'),k=n==2&&a.name=='P1'&&a.layer=='K'&&Math.abs(a.p[0][0]-500000)<1&&D.e.some(e=>e.closed&&e.p.length==3);
    const x=gpxMetni('ITRF/33/3'),once=a.p[0].slice();D.e=[];
    const m=await kmlGpxDosyalari([['a.gpx',new TextEncoder().encode(x)]],'ITRF/33/3'),s=D.e.find(e=>e.t=='P').p[0];
    return {kml:k,gpx:m==2&&Math.hypot(s[0]-once[0],s[1]-once[1])<0.01&&s[2]==100,png:pngVerisi().startsWith('data:image/png')}}""")
    print(r, err); assert all(r.values()) and not err; b.close()
