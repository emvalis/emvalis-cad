# OL-01 ölçü stili: python3 test/olcu-stil.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    js = g.evaluate
    js("()=>{window.bildir=m=>window.son=String(m);D.e=[];refresh();setTool('OL');for(const q of [[0,0,0],[30,0,0],[10,5,0]])ARAC.OL(q);view={y:15,x:3,k:15};sel=new Set(D.e)}")
    parca = lambda: js('()=>olcuObjeleri(D.e[0])')
    eski = parca()
    assert len(eski) == 4 and eski[-1]['text'] == '30.00' and 'h' not in eski[-1] and 'rot' not in eski[-1]
    def komut(stil, islem):
        js("()=>[...document.querySelectorAll('button')].find(b=>b.textContent=='Ölçü stili').click()")
        d = g.locator('dialog[open]')
        d.locator('select').nth(0).select_option(stil)
        d.locator('select').nth(1).select_option(label=next(t for t in d.locator('select').nth(1).locator('option').all_inner_texts() if islem in t))
        d.locator('button[value=ok]').click(); g.wait_for_timeout(150)
    def doldur(ad, son, ok):
        d = g.locator('dialog[open]')
        for i, v in {0: ad, 1: '2', 2: '1', 5: son, 6: '1', 7: '0,5', 8: '1'}.items(): d.locator('input').nth(i).fill(v)
        d.locator('select').nth(0).select_option('hizalı'); d.locator('select').nth(1).select_option(ok)
        d.locator('button[value=ok]').click(); g.wait_for_timeout(150)
    komut('Standart', 'yeni'); doldur('Kadastro', ' m', 'ok')
    assert js('D.ostilEtkin') == 'Kadastro' and parca() == eski  # yeni stil eski ölçüyü değiştirmez
    komut('Kadastro', 'uygula')
    n = parca()
    assert len(n) == 8 and n[-1]['text'] == '30.0 m' and n[-1]['h'] == 2 and n[-1]['hiza'] == 'orta'
    assert n[0]['p'][0][1] == 0.5 and n[0]['p'][1][1] == 6, n[0]
    js('step(hist,redo)'); assert parca() == eski
    js('step(redo,hist);draw()'); assert parca() == n
    # yeni ölçü etkin stille oluşur, dikey ölçünün yazısı baş aşağı gelmez
    js("()=>{setTool('OL');for(const q of [[40,30,0],[40,0,0],[45,10,0]])ARAC.OL(q)}")
    assert js('D.e[1].stil') == 'Kadastro' and js('olcuObjeleri(D.e[1]).at(-1).rot') == 100
    # düzenleme ve ad değiştirme bağlı ölçülere yansır
    komut('Kadastro', 'düzenle'); doldur('İmar', '', 'eğik')
    assert js('[D.e[0].stil,D.e[1].stil,D.ostilEtkin]') == ['İmar'] * 3 and len(parca()) == 6 and parca()[-1]['text'] == '30.0'
    for ok, adet in (('nokta', 6), ('yok', 4)):
        komut('İmar', 'düzenle'); doldur('İmar', '', ok); assert len(parca()) == adet
    m = js("()=>{let m;window.down=(n,t)=>m=t;$('#dxf').click();return m}")
    assert m.count('\r\nTEXT\r\n') == 2 and '30.0' in m
    assert js("JSON.parse(JSON.stringify(D)).ostil['İmar'].h") == 2
    komut('İmar', 'sil'); g.locator('dialog[open] button[value=ok]').click(); g.wait_for_timeout(150)
    assert js('!D.e.some(e=>e.stil)') and parca() == eski
    # açı/yarıçap ölçüsü etkin stilin boyunu alır; kilitli OLCU tabakasına ölçü yazılmaz
    assert js("""()=>{D.ostil={Standart:{h:3,hane:1}};const n=D.e.length;D.e.push({t:'C',layer:'0',p:[[80,0,0]],r:5});
    const o=yaricapOlcu(D.e.at(-1),[90,0,0]);D.ly.find(l=>l.n=='OLCU').kilit=true;
    setTool('OL');for(const q of [[0,0,0],[30,0,0],[10,5,0]])ARAC.OL(q);return o[1].text=='R=5.0'&&D.e.length==n+1}""")
    assert not err, err
    print('ölçü stili testi geçti')
