# Nokta kodunun NCN, CSV ve Özellikler'de korunması: python3 test/d2.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""async()=>{const s={},bos=()=>{D={ly:[{n:'0',c:'#ffffff',v:true}],e:[]}};
    bos();readNcn('P1 100 200 5 DIREK\\nP2;101,5;201;6\\nP3 102 202 AGAC\\nP4 103 203');refresh();
    s.oku=D.e[0].kod=='DIREK'&&!D.e[1].kod&&D.e[1].p[0][0]==101.5&&D.e[2].kod=='AGAC'&&D.e[2].p[0][2]==0&&!('kod' in D.e[3]);
    let t;down=(n,x)=>t=x;$('#ncn').onclick();bos();readNcn(t);s.gidisDonus=D.e.map(e=>e.kod||'').join()=='DIREK,,AGAC,';
    dlg.innerHTML='<button value=ok></button>';bos();satirlariAl([['A',1,2,3,'ROGAR'],['B',4,5,6]]);s.csv=D.e[0].kod=='ROGAR'&&!D.e[1].kod;
    sel=new Set([D.e[0]]);form=async(a,F)=>F.map(f=>f.ad=='Kod'?'DUVAR':f.deger);await ozellikler();s.duzenle=D.e[0].kod=='DUVAR'&&D.e[0].p[0][2]==3;
    sel=new Set([D.e[0]]);form=async(a,F)=>F.map(f=>f.ad=='Kod'?'-':f.deger);await ozellikler();s.sil=!('kod' in D.e[0]);
    return s}""")
    print(r,err); assert not err and all(r.values())
