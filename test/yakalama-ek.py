# Çeyrek, ağırlık merkezi, çizim kotu: python3 test/yakalama-ek.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); err = []
    g.on('pageerror', lambda e: err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent / 'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{D.e=[];const s={};view={y:0,x:0,k:6};snap=true;for(const k in YAK)YAK[k]=false;
    add({t:'C',p:[[0,0,0]],r:10});add({t:'L',closed:true,p:[[20,0,0],[30,0,0],[30,10,0],[20,10,0]]});
    YAK.ceyrek=YAK.agirlik=true;
    let q=snapped(...S([0,10]));s.ceyrek=q.s&&Math.abs(q[1]-10)<1e-9;
    q=snapped(...S([25,5]));s.merkez=q.s&&Math.abs(q[0]-25)<1e-9&&Math.abs(q[1]-5)<1e-9;
    window.form=async()=>['105.5'];await cizimKotuSor();s.kot=snapped(...S([-20,-20]))[2]==105.5;
    return s}""")
    print(r, err); assert all(r.values()) and not err; b.close()
