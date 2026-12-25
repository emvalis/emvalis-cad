# TR-01 dolu ve sembol taramalar: python3 test/tarama-desen.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{const K=(a,n)=>[[a,a,0],[a+n,a,0],[a+n,a+n,0],[a,a+n,0]],s={};window.bildir=m=>window.son=m;
    D.e=[{t:'L',closed:true,layer:'0',p:K(1000,100),delik:[K(1040,20)]}];refresh();sel=new Set(D.e);view={y:1050,x:1050,k:4};
    const uygula=async(...v)=>{window.form=async()=>v;sel=new Set(D.e);await tara()};
    await uygula('dolu','2','45','0');
    const alan=()=>taramaDortgenleri(D.e[0]).reduce((t,q)=>t+area(q),0);
    s.dolu=D.e[0].tarama.desen=='dolu'&&Math.abs(alan()-9600)<1e-6&&!taramaCizgileri(D.e[0]).length;
    ciz();const piksel=q=>{const[a,c]=S(q);return g.getImageData(a*devicePixelRatio,c*devicePixelRatio,1,1).data[3]};
    s.ekran=piksel([1010,1013])>0&&piksel([1050,1053])==0;
    let m;window.down=(n,t)=>m=t;$('#dxf').click();s.dxf=(m.match(/\\r\\nSOLID\\r\\n/g)||[]).length==taramaDortgenleri(D.e[0]).length;
    // DXF geri okuma: dolu parçalar aynı alanı verir
    const asil=D.e;D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]};const atlanan=readDxf(m);
    const geri=D.e.filter(e=>e.tarama?.desen=='dolu');s.oku=!atlanan&&Math.abs(geri.reduce((t,e)=>t+area(e.p),0)-9600)<1e-6;
    D.e=asil;refresh();
    for(const d of Object.keys(TARAMA_SEMBOL)){await uygula(d,'10','0','4');
      const l=taramaCizgileri(D.e[0]),n=TARAMA_SEMBOL[d].length;
      s[d]=D.e[0].tarama.desen==d&&l.length==96*n&&l.flat().every(q=>q[0]>999&&q[0]<1101&&!(q[0]>1040&&q[0]<1060&&q[1]>1040&&q[1]<1060))}
    step(hist,redo);s.geri=D.e[0].tarama.desen=='çim'||D.e[0].tarama.desen=='bataklık';
    const t=JSON.stringify(D.e[0].tarama);await uygula('nokta','0,01','0','0');s.sik=JSON.stringify(D.e[0].tarama)==t&&/üretilemedi/.test(window.son);
    return s}""")
    print(r, err); assert not err and all(r.values())
    print('tarama deseni testi geçti')
