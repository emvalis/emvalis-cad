# WMS altlığı (ağ yanıtı taklit edilir). python3 test/wms.py
import pathlib, base64
from playwright.sync_api import sync_playwright
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []; istek = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.route('https://ornek.test/**', lambda r: (istek.append(r.request.url), r.fulfill(body=PNG, content_type='image/png')))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{window.form=async()=>['https://ornek.test/wms?key=1&bbox=0','parsel','ITRF/33/3'];
    await wmsEkle();const k=wmsKutu(0,0,0).split(',').map(Number);
    return {kutu:k[0]<0&&k[2]==-k[0]&&k[3]==-k[1]}}""")
    g.wait_for_timeout(800)
    u = istek[0] if istek else ''
    r.update(istek=all(s in u for s in ('key=1', 'LAYERS=parsel', 'SRS=EPSG%3A3857', '&BBOX=')) and u.lower().count('bbox=') == 1)
    print(r, err); assert all(r.values()) and not err; b.close()
