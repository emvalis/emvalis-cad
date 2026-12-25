# DZ-09 kenara sabitlenen özellik paneli: python3 test/ozellik-paneli.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1366,'height':768}); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    js=g.evaluate
    def kur(objeler,n):
        js("([o,n])=>{D.e=o;refresh();snap=false;setTool('sec');sel=new Set(D.e.slice(0,n));draw()}",[objeler,n]); g.wait_for_timeout(100)
    alan=lambda ad:g.locator('#ozgovde label',has_text=ad).locator('input,select,textarea').first
    uygula=lambda:(g.locator('#ozgovde button',has_text='Uygula').click(),g.wait_for_timeout(150))
    daire={'t':'C','layer':'0','p':[[0,0,0]],'r':5}
    kur([daire],1)
    assert alan('Yarıçap').input_value()=='5.000'
    alan('Yarıçap').fill('8'); uygula()
    assert js("D.e[0].r")==8 and alan('Yarıçap').input_value()=='8.000'
    # panelde Delete ve Ctrl+Z çizime dokunmaz
    alan('Yarıçap').click(); g.keyboard.press('Delete'); g.keyboard.press('Control+z')
    assert js("D.e.length")==1 and js("D.e[0].r")==8
    # yeniden çizim yazılmakta olan değeri silmez
    alan('Yarıçap').fill('12'); js("draw()"); g.wait_for_timeout(100)
    assert alan('Yarıçap').input_value()=='12'
    # Sıfırla ve hatalı giriş objeyi değiştirmez
    g.locator('#ozgovde button',has_text='Sıfırla').click(); g.wait_for_timeout(100)
    assert alan('Yarıçap').input_value()=='8.000'
    alan('Yarıçap').fill('-1'); uygula()
    assert js("D.e[0].r")==8
    g.locator('dialog.soru button[value=ok]').click()
    # geri al
    js("step(hist,redo)"); g.wait_for_timeout(100)
    assert js("D.e[0].r")==5
    # kısayollar panel açıkken çalışır
    kur([daire],1); js("document.activeElement.blur()"); g.keyboard.press('Delete')
    assert js("D.e.length")==0
    # kilitli tabaka
    kur([daire],1); js("()=>{D.ly[0].kilit=true;refresh()}"); g.wait_for_timeout(100)
    assert g.locator('#ozgovde input').count()==0
    js("()=>{D.ly[0].kilit=false;D.ly.push({n:'yeni',c:'#ff0000',v:true});refresh()}")
    # çoklu seçim: tabaka değiştirme
    kur([daire,{**daire,'r':2}],2)
    alan('Tabaka').select_option('yeni'); uygula()
    assert js("D.e.map(e=>e.layer)")==['yeni','yeni']
    # kapat / aç; çift tık penceresi eskisi gibi çalışır
    g.click('#ozbaslik'); assert g.locator('#ozgovde').is_hidden()
    g.click('#ozbaslik'); assert g.locator('#ozgovde').is_visible()
    kur([daire],1); js("()=>{ozellikler()}"); g.wait_for_timeout(100)
    assert g.locator('dialog[open] input').count()>0
    g.locator('dialog[open] button[value=no]').click()
    # her obje türü panelde hata vermeden açılır
    for o in [{'t':'P','p':[[1,2,3]],'name':'1'},{'t':'T','p':[[0,0,0]],'text':'a'},{'t':'L','p':[[0,0,0],[5,5,0]]},
              {'t':'E','p':[[0,0,0]],'rx':10,'ry':5,'rot':0},{'t':'TB','p':[[0,0,0]],'satir':[['a','b']],'h':2}]:
        kur([{'layer':'0',**o}],1)
        assert g.locator('#ozgovde select').count()>0,o['t']
    kur([{'t':'P','layer':'0','p':[[1,2,3]],'name':'1'}],1)
    g.screenshot(path='/tmp/panel.png')
    assert not err,err
    print('özellik paneli testi geçti')
# panel, tuvalin çizim işlevini ezmemeli
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page()
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("()=>{D.e=[{t:'C',layer:'0',p:[[0,0,0]],r:5}];view={y:0,x:0,k:20};refresh();sel=new Set(D.e);draw()}"); g.wait_for_timeout(300)
    assert g.evaluate("(()=>{const [x,y]=S([5,0]);return g.getImageData(x-2,y-2,5,5).data.some((v,i)=>i%4==3&&v>0)})()")
    print('tuval çizimi testi geçti')
