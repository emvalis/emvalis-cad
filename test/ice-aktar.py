# Nokta içe aktarma penceresi (metin, Excel): python3 test/ice-aktar.py  (openpyxl gerekir)
import pathlib, tempfile, openpyxl
from playwright.sync_api import sync_playwright
t = pathlib.Path(tempfile.mkdtemp())
(t/'a.csv').write_bytes('Nokta;X;Y;Kot;Açıklama\r\nP1;4500000,125;500000,5;12,3;"ağaç; büyük"\r\nP2;abc;1;0;\r\nP3;1.234,5;2;;\r\n'.encode('cp1254'))
wb = openpyxl.Workbook(); wb.active.title = 'boş'; s = wb.create_sheet('veri')
s.append(['A1', 500001.25, 4500001.5, 10, 'DIREK']); s.append(['A2', 500002, 4500002]); wb.save(t/'b.xlsx')
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []; ag = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.on('request', lambda q: q.url.startswith('http') and ag.append(q.url))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("D.e=[]")
    def al(f):
        g.locator('#ia-dosya').set_input_files(str(f)); g.locator('dialog.ice-aktar').wait_for()
        durum = g.locator('dialog.ice-aktar p').inner_text()
        g.locator('dialog.ice-aktar button[value=ok]').click(); g.wait_for_timeout(200)
        g.locator('dialog.soru button[value=ok]').click(); g.wait_for_timeout(100)
        return durum
    d = al(t/'a.csv'); assert '2 nokta' in d and 'satır 3' in d, d
    r = g.evaluate("D.e.map(e=>[e.name,...e.p[0],e.acik||''])")
    assert r == [['P1', 500000.5, 4500000.125, 12.3, 'ağaç; büyük'], ['P3', 2, 1234.5, 0, '']], r
    al(t/'b.xlsx')
    r = g.evaluate("D.e.slice(2).map(e=>[e.name,...e.p[0],e.kod||''])")
    assert r == [['A1', 500001.25, 4500001.5, 10, 'DIREK'], ['A2', 500002, 4500002, 0, '']], r
    g.evaluate("step(hist,redo)"); assert g.evaluate("D.e.length") == 2
    assert g.evaluate("metinAyir('P1 100,5 200,5','')[0].length") == 3
    assert g.evaluate("metinAyir('P1, 100, 200\\nP2, 1, 2','')[1].join('|')") == 'P2|1|2'
    assert g.evaluate("iaEkle([{t:'P',name:'P1',p:[[0,0,0]]}],'0',true).alinan") == 0
    g.evaluate("D.ly[0].kilit=true")
    assert g.evaluate("(()=>{try{iaEkle([{t:'P',name:'z',p:[[0,0,0]]}],D.ly[0].n);return false}catch{return D.e.length==2}})()")
    assert not err and not ag, (err, ag)
    print('içe aktarma testi geçti')
