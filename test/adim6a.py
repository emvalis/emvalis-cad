# H1-H4 denetimi: python3 test/adim6a.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    r=g.evaluate("""()=>{const P=(a,b,z)=>[500000+a,4400000+b,z],K=[P(0,0,0),P(100,0,10),P(100,100,10),P(0,100,0)],f=v=>Math.round(v);
    const T=modelKur(K,[]),h=hacimHesap(T,5),iki=hacimHesap(T,modelKur(K.map(p=>[p[0],p[1],5]),[[P(0,100,5),P(100,0,5)]]));
    const e=egriUret(T,2).filter(c=>c.n>0);
    const var_=(t,a,b)=>t.some(u=>u.some(p=>dist(p,a)<.01)&&u.some(p=>dist(p,b)<.01));
    const k=[var_(modelKur(K,[[K[0],K[2]]]),K[0],K[2]),var_(modelKur(K,[[K[1],K[3]]]),K[1],K[3])];
    const s=modelKur([...K,P(200,200,3)],[],K);
    D.e=[];layer('MODEL');D.e=T.map(p=>({t:'L',closed:true,ucgen:true,layer:'MODEL',p:p.map(q=>[...q])}));refresh();
    const ort=D.e[0].p.filter(a=>D.e[1].p.some(b=>dist(a,b)<.01));ARAC.UC(lerp(ort[0],ort[1],.5));
    return {h:[f(h.kazi),f(h.dolgu),f(h.alan)],iki:[f(iki.kazi),f(iki.dolgu),f(iki.alan)],egri:[e.length,e.map(c=>c.h).sort((a,b)=>a-b)],k,sinir:s.length,cevir:D.e[0].p.filter(a=>D.e[1].p.some(b=>dist(a,b)<.01)).some(a=>ort.every(o=>dist(o,a)>1))}}""")
    print(r,err)
    assert not err and r=={'h':[12500,12500,10000],'iki':[12500,12500,10000],'egri':[4,[2,4,6,8]],'k':[True,True],'sinir':2,'cevir':True}
