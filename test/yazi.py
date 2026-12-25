# YZ yazı bul/değiştir ve yerinde düzenleme: python3 test/yazi.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("""()=>{window.bildir=m=>window.son=String(m);
    D={ly:[{n:'0',c:'#ffffff',v:true},{n:'K',c:'#ff0000',v:true,kilit:true}],e:[
    {t:'T',layer:'0',p:[[0,0,0]],text:'İSKELE SOKAK',h:2},
    {t:'L',layer:'0',p:[[0,10,0],[10,20,0]],lider:{yazi:'iskele',boy:2}},
    {t:'TB',layer:'0',p:[[0,-10,0]],satir:[['İskele','x'],['y','z']],h:2,rot:0},
    {t:'T',layer:'K',p:[[0,-30,0]],text:'İskele',h:2}]};
    refresh();view={y:10,x:0,k:8}}""")
    metin = lambda: g.evaluate("()=>[D.e[0].text,D.e[1].lider.yazi,D.e[2].satir[0][0],D.e[3].text]")
    def komut(aranan, yeni, islem):
        g.evaluate("()=>{[...document.querySelectorAll('button')].find(b=>b.textContent=='Yazı bul/değiştir').click()}")
        d = g.locator('dialog[open]')
        d.locator('input').nth(0).fill(aranan); d.locator('input').nth(1).fill(yeni)
        d.locator('select').nth(0).select_option(islem); d.locator('button[value=ok]').click(); g.wait_for_timeout(150)
    ilk = metin()
    komut('iskele', '', 'yalnız bul')
    assert g.evaluate('sel.size') == 3 and metin() == ilk
    komut('iskele', 'Liman', 'tümünü değiştir')
    assert metin() == ['Liman SOKAK', 'Liman', 'Liman', 'İskele'], metin()
    g.evaluate('step(hist,redo)'); assert metin() == ilk
    komut('iskele', '', 'tümünü değiştir')  # tamamen boşalan yazı ve lider korunur, hücre boşalır
    assert metin() == [' SOKAK', 'iskele', '', 'İskele'], metin()
    g.evaluate('step(hist,redo);view={y:10,x:0,k:8};sel.clear();draw()')
    def cift(n, dx=0, dy=0):
        x, y = g.evaluate('n=>{const[a,b]=S(n),r=cv.getBoundingClientRect();return[r.x+a,r.y+b]}', n)
        g.mouse.dblclick(x + dx, y + dy); g.wait_for_timeout(100)
    kutu = g.locator('#yerinde')
    cift([0, 0], 60, -5)  # ekleme noktasından uzakta, harflerin üstünde
    assert kutu.input_value() == 'İSKELE SOKAK'
    n = g.evaluate('D.e.length')
    g.keyboard.press('Delete'); g.keyboard.type('abc def'); g.keyboard.press('Shift+Enter'); g.keyboard.type('iki'); g.keyboard.press('Enter')
    assert metin()[0] == 'abc def\niki' and g.evaluate('D.e.length') == n and kutu.count() == 0
    g.evaluate('step(hist,redo)'); assert metin() == ilk
    cift([0, 0], 20, -5); g.keyboard.type('vazgec'); g.keyboard.press('Escape'); assert metin() == ilk and kutu.count() == 0
    q = g.evaluate("()=>liderObjeleri(D.e[1]).at(-1).p[0]")
    cift(q, 10, -5); assert kutu.input_value() == 'iskele'; g.keyboard.type('Rıhtım'); g.keyboard.press('Enter'); assert metin()[1] == 'Rıhtım'
    cift([1, -11]); assert kutu.input_value() == 'İskele'; g.keyboard.type('Ada'); g.mouse.click(5, 5); g.wait_for_timeout(100)
    assert metin()[2] == 'Ada' and kutu.count() == 0
    cift([0, -30], 10, -5); assert kutu.count() == 0  # kilitli tabaka
    assert not err, err
    print('yazı testi geçti')
