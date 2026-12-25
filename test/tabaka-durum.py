# TB tabaka durumları ve liste alışverişi: python3 test/tabaka-durum.py
import pathlib, tempfile
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1366,'height':768}); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    js=g.evaluate
    js("""()=>{D.ly=[{n:'0',c:'#ffffff',v:true},{n:'yol;"A"',c:'#ff0000',v:true,tip:'kesik',kal:3,grp:'Şehir'}];cur='0';D.e=[];refresh()}""")
    g.click('#tyonac')
    def bas(ad): g.locator('#tyon .tdurum button',has_text=ad).click(); g.wait_for_timeout(100)
    def yanit(deger=None):
        d=g.locator('dialog.soru')
        if deger is not None: d.locator('input').fill(deger)
        # bu pencere kapanmadan işlem sürmez (ardından hata penceresi açılabilir)
        h=d.element_handle(); d.locator('button[value=ok]').click()
        g.wait_for_function("x=>!x.isConnected",arg=h); g.wait_for_timeout(50)
    durum=lambda:js("D.ly.map(l=>[l.n,l.v,!!l.kilit,!!l.don,l.c,l.kal||1])")
    once=durum()
    bas('Durumu kaydet'); yanit('ölçüm')
    js("""()=>{Object.assign(D.ly[1],{don:true,c:'#000000',kal:1});D.ly[0].kilit=true;D.ly.push({n:'yeni',c:'#00ff00',v:true});refresh()}""")
    bas('Durumu yükle'); assert durum()[:2]==once and len(durum())==3
    js("step(hist,redo)"); assert durum()[1][3] is True
    js("step(redo,hist)"); assert durum()[:2]==once
    # ad değişimi kayıtlı durumu da günceller; kayıt proje dosyasında kalır
    js("tabakaYenidenAdlandir('0','zemin')")
    assert js("[D.tdurum[0].ly[0].n,D.tdurum[0].etkin,JSON.parse(JSON.stringify(D)).tdurum.length,D.surum]")==['zemin','zemin',1,15]
    # dışa aktar -> değiştir -> içe aktar
    with g.expect_download() as d: bas('Listeyi dışa aktar')
    yol=pathlib.Path(d.value.path()); metin=yol.read_text(encoding='utf-8-sig')
    assert metin.startswith('Tabaka;Renk;') and '"yol;""A""";#ff0000;kesik;3;evet;hayır;hayır;Şehir' in metin, metin
    once=durum()
    js("()=>{D.ly=[{n:'zemin',c:'#123456',v:false}];cur='zemin';refresh();yoneticiCiz()}")
    def yukle(veri):
        f=pathlib.Path(tempfile.mkdtemp())/'t.csv'; f.write_bytes(veri)
        g.locator('#tyon .tdurum input[type=file]').set_input_files(str(f)); g.wait_for_timeout(200)
    yukle(yol.read_bytes()); yanit(); assert sorted(durum())==sorted(once), durum()
    # Excel'in Windows-1254 çıktısı
    yukle('Tabaka;Renk;Çizgi tipi;Kalınlık\r\nağaç;#00ff00;düz;2\r\n'.encode('cp1254')); yanit()
    assert 'ağaç' in js("D.ly.map(l=>l.n)")
    # hatalı dosya hiçbir şeyi değiştirmez
    once=durum()
    for veri in ['a;b\n1;2','Tabaka;Renk;Çizgi tipi;Kalınlık\nx;#00ff00;düz;2\ny;kırmızı;düz;1']:
        yukle(veri.encode()); assert g.locator('dialog.soru').count()==1; yanit(); assert durum()==once
    g.screenshot(path='/tmp/td.png')
    bas('Durumu sil'); yanit(); g.wait_for_function("D.tdurum.length==0",timeout=5000)
    js("step(hist,redo)"); assert js("D.tdurum.length")==1
    assert not err,err
    print('tabaka durumu testi geçti')
