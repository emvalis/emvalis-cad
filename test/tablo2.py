# VM-02 tablo biçimi denetimi: python3 test/tablo2.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("()=>{D={ly:[{n:'0',c:'#ffffff',v:true}],e:[{layer:'0',t:'TB',p:[[0,0,0]],h:1,rot:0,satir:tabloAyristir('Başlık;;\\na;b\\\\nc;12\\nd;e;f')}]};view={y:5,x:-5,k:20};refresh();sel=new Set(D.e);ozellikler()}")
    # gerçek özellik penceresi
    alan = g.locator('dialog[open] label')
    def yaz(ad, v): alan.filter(has_text=ad).locator('input').fill(v)
    yaz('Sütun genişlikleri', 'oto;2;8'); yaz('Sütun hizaları', 'sol;orta;sağ'); yaz('Birleşik', '1:1-1:3')
    g.click('dialog[open] button[value=ok]'); g.wait_for_timeout(100)
    r = g.evaluate("""async()=>{const s={},e=D.e[0],o=tabloObjeleri(e),T=o.filter(x=>x.t=='T'),{x,y}=tabloOlcu(e);
    s.alanlar=JSON.stringify(e.birlesik)=='[[0,0,1,3]]'&&e.en[1]==2&&e.hiza[2]=='sağ';
    s.genislik=Math.abs(x[2]-x[1]-2)<1e-9&&Math.abs(x[3]-x[2]-8)<1e-9;
    s.cokSatir=Math.abs(y[2]-y[1]-3.2)<1e-9&&T.some(t=>t.text=='c');
    // birleşik başlığın içinden dikey çizgi geçmez
    s.birlesik=o.filter(l=>l.t=='L'&&Math.abs(l.p[0][0]-l.p[1][0])<1e-9&&Math.abs(l.p[0][0]-x[1])<1e-9).every(l=>l.p[0][1]<=-y[1]+1e-9);
    s.sag=T.find(t=>t.text=='12').hiza=='sağ'&&Math.abs(T.find(t=>t.text=='12').p[0][0]-(x[3]-.5))<1e-9;
    let hata='';try{tabloBirlesikOku('2:1-2:2',e.satir)}catch(z){hata=z}s.veriKorunur=hata.includes('yazı var');
    try{tabloBirlesikOku('1:1-1:2,1:2-1:3',e.satir);s.cakisma=false}catch(z){s.cakisma=true}
    s.metin=tabloAyristir(tabloMetni(e.satir))[1][1]=='b\\nc';
    sel=new Set([e]);transform(q=>q,2);s.olcek=e.en[1]==4&&e.h==2;draw();
    sel=new Set([e]);const n=tabloObjeleri(e).length;await patlat();s.patlat=D.e.length==n&&D.e.every(z=>z.t=='L'||z.t=='T');
    step(hist,redo);s.geriAl=D.e.length==1&&D.e[0].t=='TB';
    D.e=[{layer:'0',t:'P',name:'10',p:[[500010,4420000,5]]},{layer:'0',t:'P',name:'2',p:[[500000,4420000,0]]}];refresh();
    sel=new Set(D.e);await koordinatTablosu();await point([0,0,0]);
    const k=D.e[2];s.koordinat=k.t=='TB'&&k.satir[1][0]=='2'&&k.satir[2][1]=='500010.000'&&k.hiza[1]=='sağ';
    return s}""")
    print(r, err); assert not err and all(r.values())
