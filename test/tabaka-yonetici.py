# TB tabaka yöneticisi (1. kısım): python3 test/tabaka-yonetici.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1366,'height':768}); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    js=g.evaluate
    js("""()=>{D.ly=[{n:'0',c:'#ffffff',v:true},{n:'yol',c:'#ff0000',v:true},{n:'bina',c:'#00ff00',v:true}];cur='0';
      D.blok={B:{taban:[0,0,0],ic:[{t:'C',layer:'yol',p:[[0,0,0]],r:1}]}};
      D.e=[{t:'C',layer:'yol',p:[[0,0,0]],r:5},{t:'C',layer:'bina',p:[[20,0,0]],r:5}];refresh()}""")
    g.click('#tyonac')
    def sec(*adlar):
        js("()=>{tSecim.clear();yoneticiCiz()}")
        for a in adlar:
            g.locator('#tyon tr',has=g.locator('td',has_text=a)).locator('input[type=checkbox]').check()
    def bas(ad): g.locator('#tyon .arac button',has_text=ad).click(); g.wait_for_timeout(100)
    def yanit(deger=None):
        d=g.locator('dialog.soru')
        if deger is not None: d.locator('input').fill(deger)
        # bu pencere kapanmadan işlem sürmez (ardından hata penceresi açılabilir)
        h=d.element_handle(); d.locator('button[value=ok]').click()
        g.wait_for_function("x=>!x.isConnected",arg=h); g.wait_for_timeout(50)
    ly=lambda:js("D.ly.map(l=>l.n)")
    bas('Yeni tabaka'); yanit('parsel'); assert ly()==['0','yol','bina','parsel'] and js('cur')=='parsel'
    bas('Yeni tabaka'); yanit('yol'); assert len(ly())==4; yanit()
    # ad değişimi blok içini de günceller, geri alınır
    sec('yol'); bas('Adını değiştir'); yanit('cadde')
    assert js("[D.e[0].layer,D.blok.B.ic[0].layer]")==['cadde','cadde']
    js("step(hist,redo)"); assert js("[D.e[0].layer,D.blok.B.ic[0].layer]")==['yol','yol']
    js("yoneticiCiz()")
    sec('bina'); bas('Etkin yap'); assert js('cur')=='bina'
    sec('yol'); bas('Yalnız bunları göster'); assert js("D.ly.map(l=>l.v)")==[False,True,False,False] and js('cur')=='yol'
    bas('Tümünü göster'); assert js("D.ly.every(l=>l.v)")
    # görünüm alanları
    satir=g.locator('#tyon tr',has=g.locator('td',has_text='bina'))
    satir.locator('[data-alan=tip]').select_option('kesik')
    satir.locator('[data-alan=kal]').select_option('3')
    assert js("[D.ly[2].tip,D.ly[2].kal]")==['kesik',3]
    # arama: "tümünü seç" yalnız görünenleri seçer
    g.fill('#tyon input[type=search]','bin')
    g.locator('#tyon th input').check(); assert js("[...tSecim]")==['bina']
    g.fill('#tyon input[type=search]','')
    # birleştirme: kilitliyse reddedilir
    js("()=>{D.ly[2].kilit=true}"); sec('yol','bina'); bas('Birleştir'); yanit('yol'); assert len(ly())==4; yanit()
    js("()=>{D.ly[2].kilit=false}"); bas('Birleştir'); yanit('yol')
    assert ly()==['0','yol','parsel'] and js("D.e.map(e=>e.layer)")==['yol','yol']
    sec('yol'); bas('Objeleri seç'); assert js("sel.size")==2 and not g.locator('#tyon').is_visible()
    # kilitli etkin tabaka “Tabaka sil” ile silinmez
    m=js("async()=>{cur='yol';layer('yol').kilit=true;try{await tabakaSil()}catch(x){return x}}")
    assert m=='Kilitli tabaka silinemez' and js("D.e.length")==2
    js("()=>{layer('yol').kilit=false;refresh()}"); g.click('#tyonac'); g.screenshot(path='/tmp/tb.png')
    assert not err,err
    print('tabaka yöneticisi testi geçti')
