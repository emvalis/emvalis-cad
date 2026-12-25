# Kırıklı/çok satırlı lider, tablo satır/sütun ve CSV: python3 test/lider-tablo.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("()=>{window.bildir=m=>window.son=String(m);D.e=[];refresh();view={y:30,x:30,k:6};snap=false;setTool('LDK')}")
    def tik(n, **k):
        x, y = g.evaluate('n=>{const[a,b]=S(n),r=cv.getBoundingClientRect();return[r.x+a,r.y+b]}', n)
        g.mouse.click(x, y, **k); g.wait_for_timeout(80)
    for n in ([10, 10], [20, 30], [35, 35]): tik(n)
    g.keyboard.press('Control+z'); assert g.evaluate('pts.length') == 2
    tik([40, 40]); tik([40, 40], button='right')
    g.locator('dialog[open] textarea').fill('Rögar\nkapağı'); g.locator('dialog[open] button[value=ok]').click(); g.wait_for_timeout(150)
    assert g.evaluate('D.e.length==1&&D.e[0].p.length==3&&D.e[0].lider.yazi') == 'Rögar\nkapağı'
    m = g.evaluate("()=>{let m;window.down=(n,t)=>m=t;$('#dxf').click();return m}")
    assert m.count('\r\nTEXT\r\n') == 2
    # kilitli tabakaya lider ve tablo eklenmez
    assert g.evaluate("""async()=>{D.ly[0].kilit=true;setTool('LDK');await point([0,0]);setTool('TBL');await point([0,0]);
    const ok=D.e.length==1&&!pts.length;delete D.ly[0].kilit;setTool('sec');return ok}""")
    g.evaluate("""()=>{D.e=[{t:'TB',layer:'0',p:[[0,50,0]],h:2,rot:0,satir:[['Başlık',''],['a','-5.000'],['=1+1','d;e']],
    birlesik:[[0,0,1,2]],en:[10,0],hiza:['sol','sağ']}];refresh();sel=new Set(D.e)}""")
    def islem(ad, i, j):
        g.evaluate("()=>[...document.querySelectorAll('button')].find(b=>b.textContent=='Tablo satır/sütun').click()")
        d = g.locator('dialog[open]')
        d.locator('select').select_option(ad); d.locator('input').nth(0).fill(str(i)); d.locator('input').nth(1).fill(str(j))
        d.locator('button[value=ok]').click(); g.wait_for_timeout(150)
    t = lambda: g.evaluate('()=>{const e=D.e[0];return[e.satir,e.birlesik||null,e.en||null,e.hiza||null]}')
    ilk = t()
    islem('üstüne satır ekle', 1, 1); assert t()[0][0] == ['', ''] and t()[1] == [[1, 0, 1, 2]]
    g.evaluate('step(hist,redo);sel=new Set(D.e)'); assert t() == ilk
    islem('soluna sütun ekle', 1, 2)  # birleşik başlığın içine: genişler
    assert t()[1] == [[0, 0, 1, 3]] and t()[2] == [10, 0, 0] and t()[3] == ['sol', 'sol', 'sağ']
    islem('sütunu sil', 1, 2); assert t()[0] == ilk[0] and t()[1] == ilk[1]
    islem('sütunu sil', 1, 1)  # birleşik hücrenin ilk sütunu: başlık korunur
    assert t()[0] == [['Başlık'], ['-5.000'], ['d;e']] and t()[1] is None
    g.evaluate('step(hist,redo);sel=new Set(D.e)')
    islem('sağına sütun ekle', 1, 1); assert t()[0][0] == ['Başlık', '', ''] and t()[1] == [[0, 0, 1, 2]]
    g.evaluate('step(hist,redo);sel=new Set(D.e)')
    islem('satırı sil', 9, 1); assert t() == ilk and 'dışında' in g.evaluate('window.son')
    csv = g.evaluate("""()=>{let m;window.down=(n,t)=>m=t;[...document.querySelectorAll('button')].find(b=>b.textContent=='Tablo CSV ver').click();return m}""")
    assert csv == '\ufeffBaşlık;\r\na;-5.000\r\n\'=1+1;"d;e"', repr(csv)
    # sağ tık menüsü tıklanan hücreyi hatırlar
    g.evaluate('view={y:10,x:40,k:8};sel.clear();draw()')
    q = g.evaluate("()=>{const e=D.e[0],{x,y}=tabloOlcu(e);return tabloNokta(e,x[1]+1,-(y[2]+1))}")
    tik(q, button='right'); assert g.evaluate('tabloSonHucre') | {} and g.evaluate('[tabloSonHucre.i,tabloSonHucre.j]') == [2, 1]
    assert g.locator('#sag button', has_text='Tablo satır/sütun').count() == 1
    assert not err, err
    print('lider ve tablo testi geçti')
