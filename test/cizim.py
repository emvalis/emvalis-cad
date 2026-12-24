# CZ-01..04 kabul ölçütleri (nokta, doğru, çoklu çizgi, alan): python3 test/cizim.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("()=>{window.bildir=async()=>{};window.sor=async()=>'7'}")
    def yaz(t):
        g.fill('#in', str(t)); g.press('#in', 'Enter')
    def arac(t):
        g.evaluate("t=>{D.e=[];D.ly[0].kilit=false;hist=[];redo=[];refresh();setTool(t)}", t)
    j = g.evaluate
    s = {}
    for t, girdi in [('P', ['1,1']), ('L', ['0,0', '10,0']), ('PL', ['0,0', '10,0', '']), ('PG', ['0,0', '10,0', '10,10', ''])]:
        arac(t); j('D.ly[0].kilit=true')
        for x in girdi: yaz(x)
        s['kilitli_' + t] = j('D.e.length') == 0
    arac('L'); yaz('5,5'); yaz('5,5')
    s['sifir_boy'] = j('D.e.length==0 && pts.length==1')
    arac('PL'); yaz('0,0'); yaz('10,0'); yaz('10,0'); yaz('')
    s['cift_nokta'] = j('D.e[0].p.length') == 2
    arac('PG'); yaz('0,0'); yaz('10,0'); yaz('')
    s['eksik_alan_korunur'] = j('D.e.length==0 && pts.length==2')
    yaz('20,0'); yaz('')
    s['sifir_alan'] = j('D.e.length==0 && pts.length==3')
    arac('PL'); yaz('0,0'); yaz('10,0'); yaz('10,10')
    j('step(hist,redo)')
    s['son_noktayi_geri_al'] = j('pts.length==2 && tool=="PL"')
    for ad, kotu in [('bos_parca', '100,'), ('fazla_parca', '500000,5,4420000,1'), ('eksik_semt', '10<')]:
        arac('PL'); yaz('0,0'); yaz(kotu)
        s[ad] = j('pts.length') == 1
    arac('PL'); yaz('0,0,100'); yaz('@10,0,2.5')
    s['bagil_kot'] = j('pts.at(-1)[2]') == 102.5
    arac('L'); yaz('500000.001,4420000.002'); yaz('500010.003,4420000.004')
    s['hassasiyet'] = j('D.e[0].p[0][0]===500000.001 && D.e[0].p[1][1]===4420000.004')
    j('step(hist,redo)'); a = j('D.e.length'); j('step(redo,hist)')
    s['geri_yinele'] = a == 0 and j('D.e.length') == 1
    arac('PL'); yaz('0,0'); j('yayDegis()'); yaz('5,5'); yaz('10,0'); j('step(hist,redo)')
    s['yay_tek_adim'] = j('pts.length') == 1
    j('yayDegis()')
    def adla(koord, ad):
        yaz(koord); g.wait_for_timeout(100)
        acik = g.locator('dialog.soru[open]').count() == 1
        if acik:
            g.fill('dialog.soru input', ad); g.click('dialog.soru button[value=ok]'); g.wait_for_timeout(100)
        return acik
    arac('P')
    s['ad_penceresi'] = adla('0,0', 'A1') and adla('1,1', 'A1') and j('D.e.length==2 && D.e[0].name=="A1"')
    s['ayni_ad_uyarisi'] = 'başka nokta' in g.inner_text('#hint')
    print(s, err); assert all(s.values()) and not err; b.close()
