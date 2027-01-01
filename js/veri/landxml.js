// VA-01 LandXML: noktalar (CgPoints) ve üçgen modeller (TIN). LandXML sırası kuzey doğu kot = X Y Z
function landXmlMetni(nesneler) {
  const k = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    nez = (p) => `${p[1].toFixed(3)} ${p[0].toFixed(3)} ${(p[2] || 0).toFixed(3)}`,
    noktalar = nesneler.filter((e) => e.t == 'P'),
    modeller = [...new Set(nesneler.filter((e) => e.ucgen).map((e) => e.layer))];
  const yuzey = (ad) => {
    const no = new Map(),
      yuzler = nesneler
        .filter((e) => e.ucgen && e.layer == ad)
        .map((e) => e.p.map((p) => no.get(nez(p)) || (no.set(nez(p), no.size + 1), no.size)).join(' '));
    return `<Surface name="${k(ad)}"><Definition surfType="TIN"><Pnts>${[...no].map(([p, i]) => `<P id="${i}">${p}</P>`).join('')}</Pnts><Faces>${yuzler.map((f) => `<F>${f}</F>`).join('')}</Faces></Definition></Surface>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>
<LandXML xmlns="http://www.landxml.org/schema/LandXML-1.2" version="1.2">
<Units><Metric linearUnit="meter" areaUnit="squareMeter" volumeUnit="cubicMeter" temperatureUnit="celsius" pressureUnit="HPA"/></Units>
<CgPoints>${noktalar.map((e, i) => `<CgPoint name="${k(e.name || i + 1)}"${e.kod ? ` code="${k(e.kod)}"` : ''}>${nez(e.p[0])}</CgPoint>`).join('\n')}</CgPoints>
<Surfaces>${modeller.map(yuzey).join('\n')}</Surfaces>
</LandXML>`;
}
function landXmlOku(metin) {
  const x = new DOMParser().parseFromString(metin, 'application/xml');
  if (x.getElementsByTagName('parsererror').length || x.documentElement.localName != 'LandXML') throw 'Geçerli bir LandXML dosyası değil';
  if (x.getElementsByTagNameNS('*', 'Imperial').length) throw 'Fit birimli LandXML desteklenmiyor';
  const tum = (u, ad) => [...u.getElementsByTagNameNS('*', ad)],
    yxz = (el) => {
      const [n, e, z = 0] = el.textContent.trim().split(/\s+/).map(Number);
      return isFinite(n + e + z) ? [e, n, z] : null;
    };
  const nesneler = [];
  let atlanan = 0;
  for (const c of tum(x, 'CgPoint')) {
    const p = yxz(c);
    if (!p) atlanan++;
    else nesneler.push({ t: 'P', name: c.getAttribute('name') || String(nesneler.length + 1), p: [p], ...(c.getAttribute('code') && { kod: c.getAttribute('code') }) });
  }
  for (const s of tum(x, 'Surface')) {
    const P = new Map(tum(s, 'P').map((e) => [e.getAttribute('id'), yxz(e)]));
    for (const f of tum(s, 'F')) {
      if (f.getAttribute('i') == '1') continue; // gizli yüz
      const p = f.textContent.trim().split(/\s+/).map((i) => P.get(i));
      if (p.length != 3 || !p.every(Boolean)) atlanan++;
      else nesneler.push({ t: 'L', closed: true, ucgen: true, layer: s.getAttribute('name') || 'MODEL', p: p.map((q) => [...q]) });
    }
  }
  return { nesneler, atlanan };
}
if (typeof komutEkle == 'function') {
  komutEkle('Proje', 'LandXML ver', async () => down('cizim.xml', landXmlMetni(sel.size ? [...sel] : D.e)), 'Proje', 'GIS');
  const girdi = el('input', { type: 'file', accept: '.xml,.landxml', hidden: true });
  document.body.append(girdi);
  girdi.onchange = async () => {
    const f = girdi.files[0];
    girdi.value = '';
    if (!f) return;
    try {
      const { nesneler, atlanan } = landXmlOku(await f.text());
      if (!nesneler.length) throw 'Dosyada nokta veya üçgen model bulunamadı';
      mark();
      for (const e of nesneler) {
        e.layer ||= cur;
        if (!D.ly.some((l) => l.n == e.layer)) D.ly.push({ n: e.layer, c: '#808080', v: true });
      }
      D.e.push(...nesneler);
      refresh();
      fit();
      bildir(`${nesneler.length} obje alındı${atlanan ? `, ${atlanan} kayıt atlandı` : ''}.`);
    } catch (x) {
      bildir(x.message || x);
    }
  };
  komutEkle('Proje', 'LandXML al', async () => girdi.click(), 'Proje', 'GIS');
}
