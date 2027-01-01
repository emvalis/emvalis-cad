// VA-01 GML 3.2 alma ve verme (Point, LineString, Polygon)
function gmlMetni(liste) {
  const k = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    etiket = (s) => String(s).replace(/[^\p{L}\p{N}_.-]/gu, '_').replace(/^(?![\p{L}_])/u, '_'),
    dizi = (c) => c.map((p) => `${p[0].toFixed(8)} ${p[1].toFixed(8)} ${(p[2] || 0).toFixed(3)}`).join(' ');
  let no = 0;
  const kimlik = () => `gml:id="g${++no}"`,
    halka = (h, tur) => `<gml:${tur}><gml:LinearRing><gml:posList srsDimension="3">${dizi(h)}</gml:posList></gml:LinearRing></gml:${tur}>`,
    geo = ({ type, coordinates: c }) =>
      type == 'Point' ? `<gml:Point ${kimlik()}><gml:pos srsDimension="3">${dizi([c])}</gml:pos></gml:Point>`
      : type == 'LineString' ? `<gml:LineString ${kimlik()}><gml:posList srsDimension="3">${dizi(c)}</gml:posList></gml:LineString>`
      : `<gml:Polygon ${kimlik()}>${c.map((h, i) => halka(h, i ? 'interior' : 'exterior')).join('')}</gml:Polygon>`;
  const uyeler = liste.map(
    (f) =>
      `<gml:featureMember><em:Obje ${kimlik()}>${Object.entries(f.properties)
        .map(([a, d]) => `<em:${etiket(a)}>${k(d)}</em:${etiket(a)}>`)
        .join('')}<em:geometri>${geo(f.geometry)}</em:geometri></em:Obje></gml:featureMember>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:em="urn:emvalis">\n${uyeler.join('\n')}\n</gml:FeatureCollection>`;
}
function gmlOzellikleri(metin, tabaka) {
  const x = new DOMParser().parseFromString(metin, 'application/xml');
  if (x.getElementsByTagName('parsererror').length) throw 'Dosya okunamadı (bozuk XML)';
  const tum = (u, ad) => [...u.getElementsByTagNameNS('*', ad)];
  const noktalar = (g) => {
    let srs = '', boyut = 0;
    for (let u = g; u?.getAttribute; u = u.parentNode) {
      srs ||= u.getAttribute('srsName') || '';
      boyut ||= +u.getAttribute('srsDimension') || 0;
    }
    const cevir = /(urn:|def\/crs).*4326$/.test(srs); // bu yazımda sıra enlem, boylam
    const c = tum(g, 'coordinates')[0];
    let l;
    if (c) l = c.textContent.trim().split(/\s+/).map((s) => s.split(',').map(Number));
    else
      l = [...tum(g, 'posList'), ...tum(g, 'pos')].flatMap((e) => {
        const s = e.textContent.trim().split(/\s+/).map(Number),
          n = +e.getAttribute('srsDimension') || (e.localName == 'pos' ? s.length : boyut || 2);
        return Array.from({ length: s.length / n }, (_, i) => s.slice(i * n, i * n + n));
      });
    if (!l.every((p) => p.length > 1 && p.every(Number.isFinite))) throw 'GML koordinatları okunamadı';
    return cevir ? l.map(([a, b, z]) => [b, a, z || 0]) : l;
  };
  const sonuc = [];
  for (const g of ['Point', 'LineString', 'Polygon'].flatMap((t) => tum(x, t))) {
    // özellikler: geometriyi taşıyan üyenin yalın alt elemanları
    let oge = g;
    while (oge.parentNode?.parentNode && !/^(featureMember|featureMembers|member)$/.test(oge.parentNode.localName) && oge.parentNode != x.documentElement) oge = oge.parentNode;
    const properties = { tabaka };
    for (const a of oge.children) if (!a.children.length && a.namespaceURI != g.namespaceURI) properties[a.localName] = a.textContent.trim();
    let coordinates;
    if (g.localName == 'Point') coordinates = noktalar(g)[0];
    else if (g.localName == 'LineString') coordinates = noktalar(g);
    else coordinates = ['exterior', 'outerBoundaryIs', 'interior', 'innerBoundaryIs'].flatMap((s) => tum(g, s).map(noktalar));
    sonuc.push({ properties, geometry: { type: g.localName, coordinates } });
  }
  return sonuc;
}
if (typeof komutEkle == 'function') {
  komutEkle('Proje', 'GML ver', async () => down('cizim.gml', gmlMetni(geoNesneleri())), 'Proje', 'GIS');
  const girdi = el('input', { type: 'file', accept: '.gml,.xml', hidden: true, id: 'gmlGirdi' });
  document.body.append(girdi);
  girdi.onchange = async () => {
    const f = girdi.files[0];
    girdi.value = '';
    if (!f) return;
    try {
      const liste = gmlOzellikleri(await f.text(), f.name.replace(/\.[^.]+$/, ''));
      bildir(`${geoAl(liste, D.ayar?.sistem || 'ITRF/33/3', 'GML')} obje alındı.`);
    } catch (e) {
      bildir(e.message || e);
    }
  };
  komutEkle('Proje', 'GML al', async () => girdi.click(), 'Proje', 'GIS');
}
