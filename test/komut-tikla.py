# Yeni komutların düğmeleri boş ve dolu çizimde sayfa hatası vermemeli. python3 test/komut-tikla.py
import pathlib
from playwright.sync_api import sync_playwright
ADLAR = ['DXF resimlerini bağla', 'KML / KMZ / GPX al', 'GPX ver', 'Ekran görüntüsü (PNG) ver', 'Referans bağla',
         'Referans yöneticisi', 'WMS katmanı ekle', 'Kenar kestirme', 'Doğru–daire kesişimi', 'İki nokta bilgisi',
         'Mesafelerle nokta dengeleme', 'Hesap defteri ver', 'Önceki görünüm', 'Adlı görünümler', '3B bakış']
TIKLA = """ad=>{const b=[...cubuk.querySelectorAll('button')].find(b=>b.textContent==ad);if(!b)return false;b.click();return true}"""
with sync_playwright() as p:
    b = p.chromium.launch(); hatalar = []
    for dolu in (False, True):
        for ad in ADLAR:
            g = b.new_page(); g.on('pageerror', lambda e, a=ad: hatalar.append((a, str(e))))
            g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(300)
            g.evaluate("dolu=>{D.e=dolu?[{t:'L',layer:D.ly[0].n,p:[[0,0,0],[5,5,1]]}]:[];if(dolu)dxfResimBekleyen=[{ad:'a.png'}]}", dolu)
            if not g.evaluate(TIKLA, ad): hatalar.append((ad, 'düğme yok'))
            g.wait_for_timeout(150); g.close()
    print(hatalar or 'tamam'); assert not hatalar; b.close()
