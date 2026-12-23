# Adım 2 denetimi: python3 test/adim2.py
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(); err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    g.goto((pathlib.Path(__file__).parent.parent/'index.html').resolve().as_uri()); g.wait_for_timeout(800)
    # yazı aracı: çok satırlı metin
    g.evaluate("()=>{view={y:0,x:0,k:5};setTool('T');point([1,2,0])}"); g.fill('dialog[open] textarea','bir\niki'); g.click('dialog[open] button[value=ok]'); g.wait_for_function('D.e.length==1')
    g.evaluate("()=>{D.e.push({t:'L',layer:'0',p:[[0,0,0],[9,9,0]]});sel=new Set([D.e[1]]);objeStili()}")
    s=g.locator('dialog[open] select'); s.nth(0).select_option('mavi'); s.nth(1).select_option('kesik'); g.click('dialog[open] button[value=ok]'); g.wait_for_function("D.e[1].renk=='#0000ff'")
    r=g.evaluate("""()=>{let dxf;down=(n,t)=>dxf=t;$('#dxf').onclick();D={ly:D.ly,e:[]};readDxf(dxf);
    const l=D.e.find(e=>e.t=='L');return {yazi:D.e.filter(e=>e.t=='T').map(e=>e.text),renk:l.renk,tip:l.tip}}""")
    g.evaluate("()=>{noktaGorunumu()}"); g.click('dialog[open] button[value=ok]'); g.wait_for_timeout(200)
    print(r,err); assert not err and r=={'yazi':['bir','iki'],'renk':'#0000ff','tip':'kesik'}
