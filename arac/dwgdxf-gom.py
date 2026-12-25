# kutuphane/dwgdxf/dwgdxf.js üretir: python3 arac/dwgdxf-gom.py <açılmış npm paketi>/dist/wasm
import base64, pathlib, re, sys
kaynak = pathlib.Path(sys.argv[1])
js = (kaynak / 'dwgdxf.js').read_text()
# modül söz dizimi kaldırılır: file:// üzerinden import / fetch çalışmaz
js = js.replace('export function convertDwgToDxf', 'function convertDwgToDxf')
js = re.sub(r'export \{[^}]*\};?', '', js)
js = js.replace("new URL('dwgdxf_bg.wasm', import.meta.url)", 'undefined')
assert 'import.meta' not in js and not re.search(r'^export ', js, re.M)
b64 = base64.b64encode((kaynak / 'dwgdxf_bg.wasm').read_bytes()).decode()
hedef = pathlib.Path(__file__).parent.parent / 'kutuphane/dwgdxf/dwgdxf.js'
hedef.write_text('''// ÜRETİLMİŞ DOSYA, elle değiştirmeyin (arac/dwgdxf-gom.py).
// dwgdxf 2.1.0 (MIT) + acadrust (MPL-2.0). Lisanslar ve kaynak adresleri: OKUBENI.md
window.dwgCevirici = (() => {
''' + js + '''
  const WASM = "''' + b64 + '''";
  let hazir = false;
  return (bayt) => {
    if (!hazir) initSync({ module: Uint8Array.from(atob(WASM), (c) => c.charCodeAt(0)) });
    hazir = true;
    return convertDwgToDxf(bayt);
  };
})();
''')
