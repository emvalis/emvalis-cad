# VM-02 resim koordinatlandırma (world file, ortak nokta) denetimi: python3 test/resim3.py
import pathlib, base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    # 5000 piksellik resim: eklerken küçültülür, world file yine özgün piksele göre uygulanmalı
    png = g.evaluate("()=>{const c=document.createElement('canvas');c.width=5000;c.height=2500;c.getContext('2d').fillRect(0,0,10,10);window.bildir=()=>{};return c.toDataURL().split(',')[1]}")
    with g.expect_file_chooser() as fc:
        g.evaluate("()=>resimBaslat()")
    fc.value.set_files({'name': 'a.png', 'mimeType': 'image/png', 'buffer': base64.b64decode(png)})
    g.wait_for_function("()=>tool=='RS'")
    g.evaluate("async()=>{await point([0,0,0]);await point([100,0,0]);sel=new Set([D.e[0]]);window.cevap='ok';window.mesaj='';new MutationObserver(()=>{const d=document.querySelector('dialog.soru[open]');if(d){window.mesaj=d.textContent;d.querySelector(`button[value=${window.cevap}]`).click()}}).observe(document.body,{childList:true,subtree:true,attributes:true})}")
    with g.expect_file_chooser() as fc:
        g.evaluate("()=>resimWorldFile()")
    # 0.2 m piksel, kuzey yukarı; sol üst piksel merkezi 500000.1, 4420499.9
    fc.value.set_files({'name': 'a.pgw', 'mimeType': 'text/plain', 'buffer': b'0.2\r\n0\r\n0\r\n-0.2\r\n500000.1\r\n4420499.9\r\n'})
    g.wait_for_function("()=>D.e[0].p[0][0]>1000")
    r = g.evaluate("""async()=>{const s={};const yakin=(a,b)=>Math.abs(a-b)<1e-6;
    let e=D.e[0];
    s.world=e.kpx.join()=='5000,2500'&&yakin(e.w,1000)&&yakin(e.yuk,500)&&yakin(e.p[0][0],500500)&&yakin(e.p[0][1],4420250)&&e.rot==0&&!e.ayna;
    s.ekran=view.y==e.p[0][0]&&view.x==e.p[0][1];
    step(hist,redo);s.geriAl=D.e[0].w==100;step(redo,hist);e=D.e[0];
    // 100 grad döndürülmüş world file: sütun kuzeye, satır doğuya
    let y=worldKonum(e,'0\\n0,2\\n0.2\\n0\\n100\\n200');s.donuk=yakin(y.rot,100)&&!y.ayna&&yakin(y.p[0][0],100+0.2*1249.5)&&yakin(y.p[0][1],200+0.2*2499.5);
    s.ayna=worldKonum(e,'0.2\\n0\\n0\\n0.2\\n0\\n0').ayna===true;
    y=worldKonum({...e,kirp:[0.5,0,1,1]},'0.2\\n0\\n0\\n-0.2\\n0.1\\n499.9');s.kirpik=yakin(y.w,500)&&yakin(y.p[0][0],750)&&yakin(y.p[0][1],250);
    const hata=m=>{try{worldKonum(e,m);return ''}catch(x){return String(x)}};
    s.red=!!hata('1\\n0\\n0.5\\n-1\\n0\\n0')&&!!hata('1\\n2')&&!!hata('0\\n0\\n0\\n0\\n0\\n0');
    // ortak nokta: gerçek komut akışı, 3 çift (ölçek 2, 100 grad)
    D.e[0].p=[[10,5,0]];D.e[0].w=20;D.e[0].yuk=10;D.e[0].rot=0;refresh();sel=new Set([D.e[0]]);
    const T=q=>[1000-2*q[1],2000+2*q[0],0];
    
    resimOturtBaslat();for(const q of [[0,0,0],[20,0,0],[20,10,0]]){await point(q);await point(T(q))}
    await finish();e=D.e[0];
    s.oturt=tool=='sec'&&yakin(e.w,40)&&yakin(e.yuk,20)&&yakin(e.rot,100)&&yakin(e.p[0][0],990)&&yakin(e.p[0][1],2020)&&mesaj.includes('m0 = 0.000');
    let u='';window.bildir=m=>u=String(m);sel=new Set([e]);resimOturtBaslat();await point([0,0,0]);await finish();s.eksik=!!u&&tool=='RG';
    setTool('sec');window.cevap='no';sel=new Set([e]);resimOturtBaslat();for(const q of [[0,0,0],[9,9,0],[1,0,0],[50,50,0]])await point(q);
    await finish();s.vazgec=yakin(D.e[0].w,40);
    return s}""")
    print(r, err); assert not err and all(r.values())
