# VM-03 nokta açıklama, sınıf, kilit denetimi: python3 test/nokta.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("()=>{D={ly:[{n:'0',c:'#ffffff',v:true},{n:'N',c:'#ff0000',v:true}],e:[{t:'P',layer:'N',name:'1',p:[[10.12345,20,5]]},{t:'P',layer:'N',name:'2',p:[[30,20,0]]}]};cur='0';view={y:20,x:20,k:10};refresh();sel=new Set([D.e[0]]);ozellikler()}")
    # gerçek özellik penceresi
    alan = g.locator('dialog[open] label')
    alan.filter(has_text='Açıklama').locator('input').fill('Beton pilye')
    alan.filter(has_text='Sınıf').locator('select').select_option('Poligon')
    alan.filter(has_text='Kilit').locator('select').select_option('kilitli')
    g.click('dialog[open] button[value=ok]'); g.wait_for_timeout(100)
    r = g.evaluate("""async()=>{const s={};window.bildir=()=>{};let e=D.e[0];
    const ayni=()=>D.e.includes(e)&&e.p[0][0]==10.12345&&e.p[0][1]==20&&e.layer=='N';
    s.alanlar=e.acik=='Beton pilye'&&e.sinif=='Poligon'&&e.kilit===true&&ayni();
    sel=new Set(D.e);transform(q=>[q[0]+1,q[1],q[2]]);s.tasi=ayni()&&D.e[1].p[0][0]==31;
    sel=new Set([e]);transform(q=>[q[0]+100,q[1],q[2]],1,x=>x,false,true);
    s.kopya=D.e.length==3&&!D.e[2].kilit&&D.e[2].acik=='Beton pilye';
    sel=new Set(D.e);del();s.sil=D.e.length==1&&ayni();
    cur='N';window.onay=async()=>true;let h='';try{await tabakaSil()}catch(x){h=x}s.tabaka=h.includes('kilitli')&&ayni();
    cur='0';sel=new Set([e]);[...document.querySelectorAll('button')].find(b=>b.textContent=='Seçileni aktif tabakaya al').click();await new Promise(r=>setTimeout(r,50));s.tabakaTasi=ayni();
    sel=new Set([e]);h='';try{await blokYap()}catch(x){h=x}s.blok=h.includes('kilitli')&&ayni();
    const gj=geoNesneleri()[0].properties;s.geo=gj.aciklama=='Beton pilye'&&gj.sinif=='Poligon'&&gj.kilit==1;
    window.form=async()=>['değiştirme','Detay','yeni'];sel=new Set([e]);await noktaBilgi();s.topluKilitli=e.sinif=='Poligon'&&e.acik=='Beton pilye';
    window.form=async()=>['kilidi aç','Detay','yeni'];sel=new Set([e]);await noktaBilgi();s.ac=!e.kilit&&e.sinif=='Detay'&&e.acik=='yeni';
    step(hist,redo);s.geriAl=D.e[0].kilit===true&&D.e[0].sinif=='Poligon'&&D.surum>=6;
    return s}""")
    # sürükleme: kilitli nokta fareyle taşınamaz
    g.evaluate("()=>{sel.clear();setTool('sec');view={y:10.12345,x:20,k:10};draw()}")
    bx = g.evaluate("()=>{const r=cv.getBoundingClientRect(),[a,b]=S(D.e[0].p[0]);return [r.left+a,r.top+b]}")
    g.mouse.move(*bx); g.mouse.down(); g.mouse.move(bx[0]+80, bx[1]+40, steps=4); g.mouse.up()
    r['surukle'] = g.evaluate("()=>D.e[0].p[0][0]==10.12345&&D.e[0].p[0][1]==20")
    # nokta editörü: kilitli satır kapalı, kilit kutusu açık
    g.get_by_text('Nokta editörü', exact=True).first.evaluate("b=>b.click()")
    r['editor'] = g.evaluate("()=>{const i=[...document.querySelectorAll('dialog[open] tbody tr input')];return i[1].disabled&&!i.at(-1).disabled&&i.at(-1).checked}")
    g.screenshot(path='/tmp/ne.png')
    r['cizimEkiYok'] = g.evaluate("""()=>{
    D.e=[{layer:'0',t:'TB',p:[[0,0,0]],h:1,satir:[['a']]},{layer:'0',t:'R',p:[[0,0,0]],rid:'x',w:1,yuk:1},{layer:'0',t:'E',p:[[0,0,0]],rx:2,ry:1,rot:0}];
    const l=geoNesneleri();return l.length==1&&l[0].geometry.type=='Polygon'}""")
    print(r, err); assert not err and all(r.values())
