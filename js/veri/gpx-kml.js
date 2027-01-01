// IO-07..09 KML/KMZ alma, GPX alma/verme, ekran görüntüsü (PNG)
const xmlOku = (metin) => {
  const x = new DOMParser().parseFromString(metin, 'application/xml');
  if (x.getElementsByTagName('parsererror').length) throw 'Dosya okunamadı (bozuk XML)';
  return x;
};
const xmlBul = (k, ad) => [...k.getElementsByTagNameNS('*', ad)];
const xmlYazi = (k, ad) => [...k.children].find((c) => c.localName == ad)?.textContent.trim() || '';
const sistemAdi = () => D.ayar?.sistem || 'ITRF/33/3';

function kmlOzellikleri(metin, tabaka) {
  const koor = (g) =>
    (xmlBul(g, 'coordinates')[0]?.textContent.trim().split(/\s+/) || [])
      .map((s) => s.split(',').map(Number))
      .filter((c) => c.length > 1 && c.every(Number.isFinite));
  return xmlBul(xmlOku(metin), 'Placemark').flatMap((pm) => {
    const klasor = pm.parentElement?.localName == 'Folder' ? xmlYazi(pm.parentElement, 'name') : '',
      ozellik = { tabaka: klasor || tabaka, ad: xmlYazi(pm, 'name'), aciklama: xmlYazi(pm, 'description') },
      f = (type, coordinates) => ({ properties: ozellik, geometry: { type, coordinates } });
    for (const d of xmlBul(pm, 'Data')) ozellik[d.getAttribute('name')] ??= xmlYazi(d, 'value');
    for (const d of xmlBul(pm, 'SimpleData')) ozellik[d.getAttribute('name')] ??= d.textContent.trim();
    return [
      ...xmlBul(pm, 'Point').map((g) => koor(g)).filter((c) => c.length).map((c) => f('Point', c[0])),
      ...xmlBul(pm, 'LineString').map((g) => koor(g)).filter((c) => c.length > 1).map((c) => f('LineString', c)),
      ...xmlBul(pm, 'Polygon')
        .map((g) => ['outerBoundaryIs', 'innerBoundaryIs'].flatMap((s) => xmlBul(g, s).map(koor)).filter((c) => c.length > 3))
        .filter((h) => h.length)
        .map((h) => f('Polygon', h)),
    ];
  });
}

function gpxOzellikleri(metin, tabaka) {
  const x = xmlOku(metin),
    c = (n) => [+n.getAttribute('lon'), +n.getAttribute('lat'), +xmlYazi(n, 'ele') || 0],
    f = (type, coordinates, ad) => ({ properties: { tabaka, ad }, geometry: { type, coordinates } });
  return [
    ...xmlBul(x, 'wpt').map((w) => f('Point', c(w), xmlYazi(w, 'name'))),
    ...[...xmlBul(x, 'trkseg'), ...xmlBul(x, 'rte')]
      .map((s) => [...s.children].filter((n) => n.localName == 'trkpt' || n.localName == 'rtept').map(c))
      .filter((l) => l.length > 1)
      .map((l) => f('LineString', l)),
  ];
}

// dosyalar: [ad, bayt]; KMZ açılır
async function kmlGpxDosyalari(girdi, hedef) {
  const liste = [];
  for (const [ad, u] of girdi) {
    const icler = /\.kmz$/i.test(ad) ? (await zipOku(u)).filter(([a]) => /\.kml$/i.test(a)) : [[ad, u]];
    for (const [ic, bayt] of icler) {
      const metin = new TextDecoder().decode(bayt),
        tabaka = ad.replace(/\.[^.]+$/, '');
      liste.push(...(/\.gpx$/i.test(ic) ? gpxOzellikleri(metin, tabaka) : kmlOzellikleri(metin, tabaka)));
    }
  }
  return geoAl(liste, hedef, 'KML_GPX');
}

function kmlGpxAl() {
  const i = el('input', { type: 'file', multiple: true, accept: '.kml,.kmz,.gpx' });
  i.onchange = async () => {
    try {
      const girdi = await Promise.all([...i.files].map(async (f) => [f.name, new Uint8Array(await f.arrayBuffer())]));
      bildir(`${await kmlGpxDosyalari(girdi, sistemAdi())} obje alındı.`);
    } catch (e) {
      bildir(e);
    }
  };
  i.click();
}

// noktalar wpt, çizgi ve alan sınırları trk olur
function gpxMetni(hedef) {
  const kacis = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    nokta = (ad, c, ic = '') => `<${ad} lat="${c[1].toFixed(8)}" lon="${c[0].toFixed(8)}"><ele>${(c[2] || 0).toFixed(3)}</ele>${ic}</${ad}>`,
    ad = (p) => (p.ad || p.yazi ? `<name>${kacis(p.ad || p.yazi)}</name>` : ''),
    l = geoNesneleri(hedef),
    wpt = l.filter((f) => f.geometry.type == 'Point').map((f) => nokta('wpt', f.geometry.coordinates, ad(f.properties))),
    trk = l
      .filter((f) => f.geometry.type != 'Point')
      .flatMap((f) =>
        (f.geometry.type == 'Polygon' ? f.geometry.coordinates : [f.geometry.coordinates]).map(
          (h) => `<trk><name>${kacis(f.properties.tabaka)}</name><trkseg>${h.map((c) => nokta('trkpt', c)).join('')}</trkseg></trk>`,
        ),
      );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Emvalis CAD" xmlns="http://www.topografix.com/GPX/1/1">\n${[...wpt, ...trk].join('\n')}\n</gpx>`;
}

// ekranda görünen çizim, arka plan rengiyle birlikte
function pngVerisi() {
  draw();
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = cv.width;
  c.height = cv.height;
  const renk = getComputedStyle(cv).backgroundColor;
  g.fillStyle = renk == 'rgba(0, 0, 0, 0)' ? getComputedStyle(document.body).backgroundColor : renk;
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(cv, 0, 0);
  return c.toDataURL('image/png');
}
function pngVer() {
  try {
    down('cizim.png', Uint8Array.from(atob(pngVerisi().split(',')[1]), (c) => c.charCodeAt(0)));
  } catch {
    bildir('Görüntü alınamadı. Altlık haritayı kapatıp yeniden deneyin.');
  }
}

komutEkle('Proje', 'KML / KMZ / GPX al', async () => kmlGpxAl(), 'Proje', 'GIS');
komutEkle('Proje', 'GPX ver', async () => down('cizim.gpx', gpxMetni(sistemAdi())), 'Proje', 'GIS');
komutEkle('Proje', 'Ekran görüntüsü (PNG) ver', async () => pngVer(), 'Proje', 'GIS');
