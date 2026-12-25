# GA-09 Düzenle sekmesi: python3 test/duzenle-sekmesi.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1366,'height':700}); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.locator('#sekmeler button',has_text='Düzenle').click(); g.wait_for_timeout(500)
    arac=g.locator('#serit .grup').nth(1).locator('.kucukler button > span').all_inner_texts()
    g.locator('#serit .alt-ok[title^="Uzat"]').click()
    secenek=g.locator('#tasma button').all_inner_texts()
    print(arac,secenek,err)
    assert not err and len(arac)==14 and {'Tabaka değiştir','Bul-değiştir','Ayrıştır','Uzat','Kes (buda)','Kır','Paralel','Birleştir','Böl','Köşe yuvarlat'}<=set(arac)
    assert secenek==['Çitle uzat','Uzunluk değiştir']
