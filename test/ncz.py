# NCZ okuma: uydurma kayıtlarla dosya kurup açar. python3 test/ncz.py
import pathlib, struct
from playwright.sync_api import sync_playwright

def blok(tur, veri): return bytes([tur]) + struct.pack('<I', len(veri)) + veri
def kayit(tip, boy, tabaka=1, tur=21, **alan):
    b = bytearray(boy); b[0] = tur; struct.pack_into('<I', b, 1, boy - 5); b[6] = tip; b[7] = tabaka
    for konum, (bicim, deger) in alan.items():
        struct.pack_into('<' + bicim, b, int(konum[1:]), *deger)
    return bytes(b)
def ad(s): x = s.encode('cp1254'); return bytes([len(x)]) + x

tablo = bytearray(13 + 2 * 29); struct.pack_into('<H', tablo, 11, 2)
for i, a in enumerate(['0', 'PARSEL_Ş']):
    tablo[13 + i * 29 + 4:13 + i * 29 + 5 + len(a)] = ad(a)
yer = dict(a8=('dd', (4000.0, 500.0)))  # X kuzey, Y doğu
dosya = blok(1, bytes(80)) + blok(6, bytes(tablo))
dosya += kayit(1, 130, a8=yer['a8'], a24=('f', (12.5,)), a86=(f'{len(ad("N1"))}s', (ad('N1'),)))
dosya += kayit(2, 106, **yer, a86=('dd', (4010.0, 520.0)))
dosya += kayit(2, 134, tur=22, **yer, a114=('dd', (4020.0, 530.0)))
dosya += kayit(3, 94, **yer, a86=('d', (3.5,)))
dosya += kayit(5, 130, **yer, a86=('ff', (2.0, 1.5707963)), a97=(f'{len(ad("Çeşme"))}s', (ad('Çeşme'),)))
kose = [(0, 0, 1), (0, 10, 2), (10, 10, 3), (0, 0, 1)]
dosya += kayit(7, 113 + 24 * 4, **{f'a{113 + 24 * i}': ('ddd', k) for i, k in enumerate(kose)})
dosya += kayit(1, 130, a8=('dd', (-1e30, 1e30)))   # şablon artığı
dosya += kayit(6, 97, **yer)                        # desteklenmeyen

with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async(d)=>{window.bildir=m=>window.son=String(m);const s={};
    const ac=async v=>{window.son='';await $('#file').onchange({target:{files:[new File([new Uint8Array(v)],'a.ncz')],value:''}});return window.son};
    D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]};const ileti=await ac(d);
    const [n,c1,c2,c,t,l]=D.e;
    s.sayi=D.e.length==6&&ileti.startsWith('1 ')&&ileti.includes('tip 6');
    s.nokta=n.name=='N1'&&n.p[0].join()=='500,4000,12.5'&&n.layer=='PARSEL_Ş';
    s.cizgi=c1.p[1].join()=='520,4010,0'&&c2.p[1].join()=='530,4020,0';
    s.daire=c.r==3.5;
    s.yazi=t.text=='Çeşme'&&t.h==2&&Math.abs(t.rot-100)<0.001;
    s.alan=l.closed&&l.p.length==3&&l.p[1].join()=='10,0,2';
    const once=D.e.length;s.bozuk=(await ac([9,9,9,9,9,9])).includes('NCZ')&&D.e.length==once;
    return s}""", list(dosya))
    print(r, err); assert all(r.values()) and not err; b.close()
