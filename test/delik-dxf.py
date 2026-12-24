# VM-02 delikli alanın DXF'e verilip geri alınması: python3 test/delik-dxf.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    g.evaluate("""()=>{const k=(a,b,c,d,z=7)=>[[500000+a,4420000+b,z],[500000+c,4420000+b,z],[500000+c,4420000+d,z],[500000+a,4420000+d,z]];
    D={ly:[{n:'0',c:'#ffffff',v:true}],e:[
      {t:'L',layer:'0',closed:true,p:k(0,0,100,100),delik:[k(30,30,70,70),k(5,5,15,15)]},
      {t:'L',layer:'0',closed:true,p:k(200,0,300,100),delik:[k(230,30,270,70)]},
      {t:'L',layer:'0',closed:true,p:k(400,0,500,100)},{t:'L',layer:'0',closed:true,p:k(420,20,440,40)}]};refresh();
    window.alan=D.e.map(netAlan);window.down=(n,t)=>window.dxf=t;$('#dxf').onclick();D={ly:D.ly,e:[]};refresh()}""")
    # gerçek dosya açma yolu
    g.set_input_files('#file', {'name': 'a.dxf', 'mimeType': 'application/dxf', 'buffer': g.evaluate("window.dxf").encode()})
    g.wait_for_function("()=>D.e.length")
    r = g.evaluate("""()=>{const s={},dxf=window.dxf;
    s.sayi=D.e.length==4;s.delik=D.e.map(e=>e.delik?.length||0).join()=='2,1,0,0';
    s.alan=D.e.every((e,i)=>Math.abs(netAlan(e)-alan[i])<0.001);s.kot=D.e[0].delik[0][0][2]==7;
    s.temiz=!JSON.stringify(D).includes('halka');s.appid=dxf.includes('APPID')&&dxf.includes('HALKA:');
    // aynı dosya ikinci kez: gruplar karışmaz
    readDxf(dxf);s.iki=D.e.length==8&&D.e[4].delik.length==2&&D.e[5].delik.length==1;
    // işaretli halkalar kopyalanmış bir dosya (aynı grup iki kez)
    const kopya=dxf.split('\\r\\n'),bas=kopya.indexOf('ENTITIES')+1,son=kopya.lastIndexOf('ENDSEC')-1;
    const govde=kopya.slice(bas,son),kay=govde.map((v,i)=>i%2&&govde[i-1]=='10'?String(+v+1000):v);
    D={ly:D.ly,e:[]};readDxf([...kopya.slice(0,son),...kay,...kopya.slice(son)].join('\\r\\n'));
    s.kopya=D.e.length==8&&D.e.filter(e=>e.delik).length==4;
    D={ly:D.ly,e:D.e.filter(e=>!e.delik).slice(0,1)};$('#dxf').onclick();s.deliksiz=!window.dxf.includes('APPID')&&!window.dxf.includes('EMVALIS');
    return s}""")
    print(r, err); assert not err and all(r.values())
