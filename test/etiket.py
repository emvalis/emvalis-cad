# YZ otomatik etiket: python3 test/etiket.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1366,'height':768}); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.on('console',lambda m:m.type=='error' and err.append(m.text))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    js=g.evaluate
    KARE=[[0,0,0],[20,0,0],[20,10,0],[0,10,0]]
    def etiketle(objeler,**degis):
        js("o=>{D.ly=[{n:'0',c:'#ffffff',v:true}];cur='0';D.e=o;refresh();setTool('sec');sel=new Set(D.e);draw()}",objeler)
        g.wait_for_timeout(100)
        g.get_by_text('Otomatik etiket',exact=True).first.evaluate('b=>b.click()')
        d=g.locator('dialog[open]:has(label)'); d.wait_for()
        for ad,deger in degis.items():
            ad={'semt':'Kenar semti','nokta':'Noktalara','boy':'Yazı yüksekliği','hane':'Ondalık','tabaka':'Etiket tabakası'}[ad]
            i=d.locator('label',has_text=ad).locator('input,select')
            i.select_option(deger) if i.evaluate("x=>x.tagName=='SELECT'") else i.fill(deger)
        d.locator('button[value=ok]').click(); g.wait_for_timeout(200)
        return js("D.e.filter(e=>e.t=='T')")
    alan={'t':'L','layer':'0','closed':True,'p':KARE}
    # her iki dönüş yönünde de boylar alanın dışında, semt içinde kalır
    for halka in (KARE,KARE[::-1]):
        t=etiketle([{**alan,'p':halka}],semt='evet',boy='1')
        assert sorted(x['text'] for x in t if 'g' not in x['text'])==['10.00','10.00','20.00','20.00','200.00 m²'],t
        for x in t:
            y,z=x['p'][0][:2]
            # yazının orta yüksekliği
            a=x['rot']*3.141592653589793/200
            import math
            y,z=y-0.5*math.sin(a),z+0.5*math.cos(a)
            dis=not(0<y<20 and 0<z<10)
            assert dis==(x['text'] in ('10.00','20.00')),(halka,x)
            assert -100<x['rot']<=100
    # delikte boy deliğin içine; alan yazısı deliğe denk gelmez
    t=etiketle([{**alan,'delik':[[[5,2,0],[15,2,0],[15,8,0],[5,8,0]]]}],boy='0.5')
    m=[x for x in t if 'm²' in x['text']][0]
    assert m['text']=='140.00 m²' and not(5<m['p'][0][0]<15 and 2<m['p'][0][1]<8),m
    ic=[x for x in t if x['text']=='6.00']
    assert len(ic)==2 and all(5<x['p'][0][0]<15 for x in ic),ic
    # yay, daire, nokta
    t=etiketle([{'t':'A','layer':'0','p':[[0,0,0]],'r':10,'a0':0,'a1':1.5707963267948966},{'t':'C','layer':'0','p':[[50,0,0]],'r':3},
                {'t':'P','layer':'0','name':'1','p':[[100,5,12.345]]}],nokta='kot',hane='3')
    assert sorted(x['text'] for x in t)==['12.345','R=10.000  L=15.708','R=3.000'],t
    assert js("[sel.size,D.ly.map(l=>l.n),D.e.at(-1).layer]")==[3,['0','ETIKET'],'ETIKET']
    js("step(hist,redo)"); assert js("D.e.length")==3 and js("D.ly.length")==1
    # hatalı giriş ve kilitli tabaka hiçbir şey eklemez
    for k in [dict(boy='-1'),dict(hane='9')]:
        assert etiketle([alan],**k)==[]; g.locator('dialog.soru button[value=ok]').click()
    js("()=>{window.bildir=m=>window.son=m}")
    js("()=>{D.ly.push({n:'K',c:'#fff000',v:true,kilit:true});D.e=[{t:'C',layer:'0',p:[[0,0,0]],r:1}];sel=new Set(D.e);draw()}")
    g.get_by_text('Otomatik etiket',exact=True).first.evaluate('b=>b.click()')
    d=g.locator('dialog[open]:has(label)'); d.locator('label',has_text='Etiket tabakası').locator('input').fill('K')
    d.locator('button[value=ok]').click(); g.wait_for_timeout(200)
    assert 'kilitli' in js('window.son') and js('D.e.length')==1
    etiketle([alan,{**alan,'closed':False,'p':[[30,0,0],[45,12,0]]}],semt='evet',boy='0.9')
    js("()=>{sel.clear();view={y:22,x:6,k:22};draw()}"); g.wait_for_timeout(300)
    g.screenshot(path='/tmp/et.png')
    assert not err,err
    print('etiket testi geçti')
