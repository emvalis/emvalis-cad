# GA-08 Giriş sekmesi: python3 test/giris-sekmesi.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1366,'height':700}); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    ad=g.locator('#serit .grup').first.locator('button[data-buyuk] > span').all_inner_texts()
    gruplar=g.locator('#serit .grup > small').all_inner_texts()
    g.locator('#serit .alt-ok[title^="Daire"]').click()
    g.locator('#tasma button',has_text='Daire (2 nokta)').click()
    secili=g.evaluate("()=>[TOOLS[tool][0],document.querySelector('#serit button.on > span').textContent]")
    print(ad,gruplar,secili,err)
    assert not err and ad==['Çizgi','Çoklu doğru','Alan','Nokta','Daire','Yay','Yazı','Sembol','Resim','Blok','Excel']
    assert gruplar==['Çizim Araçları','Sorgu','Düzenleme','Görüntü'] and secili==['Daire (2 nokta)','Daire']
