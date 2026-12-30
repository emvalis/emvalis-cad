// Çizgi stili, semboller, KML alma, lejant
const DASH = { düz: [], kesik: [8, 5], noktalı: [2, 4] };
const SEM = {
  ağaç: 'M0-5a5 5 0 1 0 .1 0M0 5v3',
  direk: 'M-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M-4 0h8M0-4v8',
  rögar: 'M-5-5h10v10h-10zM-5-5l10 10',
  poligon: 'M-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M-1 0h2',
  nirengi: 'M0-6L6 5H-6zM-1 1h2',
};
async function stil() {
  const v = await form(`"${cur}" tabakasının çizgi stili`, [
    { ad: 'Tip', secenek: Object.keys(DASH), deger: layer(cur).tip || 'düz' },
    { ad: 'Kalınlık', secenek: [1, 2, 3, 4, 5, 6, 7, 8], deger: layer(cur).kal || 1 },
  ]);
  if (!v) return;
  const [t, k] = [v[0], num_(v[1])];
  mark();
  Object.assign(layer(cur), { tip: t, kal: k });
  refresh();
}
async function sembol() {
  const p = [...sel].filter((e) => e.t == 'P' && !kilitliNokta(e));
  if (!p.length) throw 'Önce kilitli olmayan nokta seçin';
  const v = await form(`${p.length} noktaya sembol`, [
    { ad: 'Sembol', secenek: [...Object.keys(SEM), 'yok'] },
  ]);
  if (!v) return;
  const s = v[0];
  mark();
  for (const e of p) {
    const o = D.e[D.e.indexOf(e)];
    s == 'yok' ? delete o.sem : (o.sem = s);
  }
  refresh();
}
const kf = document.createElement('input');
kf.type = 'file';
kf.accept = '.kml';
kf.onchange = async () => {
  const f = kf.files[0];
  kf.value = '';
  if (!f) return;
  try {
    const x = new DOMParser().parseFromString(await f.text(), 'text/xml');
    if (x.querySelector('parsererror')) throw 'KML okunamadı';
    const v = await form('KML al', [sistemAlani('Çizimin sistemi')]);
    if (!v) return;
    const [d, m, w] = sistem(v[0]),
      P = tm(d, m, w);
    const oku = (t) =>
      t
        .trim()
        .split(/\s+/)
        .map((c) => {
          const [lon, lat, h] = c.split(',').map(Number);
          return [...P.ileri(...datum(lat, lon, h || 0, 'ITRF', d)), h || 0];
        })
        .filter((p) => p.every(isFinite));
    const yeni = [];
    for (const pm of x.getElementsByTagName('Placemark')) {
      const ad = pm.getElementsByTagName('name')[0]?.textContent || '';
      for (const c of pm.getElementsByTagName('coordinates')) {
        const p = oku(c.textContent),
          tur = c.parentNode.localName;
        if (!p.length) continue;
        if (tur == 'Point') yeni.push({ t: 'P', name: ad, p: [p[0]] });
        else {
          const kapali = tur == 'LinearRing';
          if (kapali && p.length > 1 && dist(p[0], p.at(-1)) < 0.001) p.pop();
          yeni.push({ t: 'L', closed: kapali, p });
        }
      }
    }
    if (!yeni.length) throw 'Dosyada obje bulunamadı';
    mark();
    ensure('KML');
    D.e.push(...yeni.map((e) => ({ layer: 'KML', ...e })));
    refresh();
    fit();
  } catch (e) {
    bildir(e);
  }
};
const lejant = () =>
  '<h4>Lejant</h4>' +
  D.ly
    .filter((l) => l.v && l.yazdir !== false && D.e.some((e) => e.layer == l.n))
    .map(
      (l) =>
        `<div><svg width="14mm" height="3mm"><line x1="0" y1="5" x2="50" y2="5" stroke="#000" stroke-width="${l.kal || 1}" stroke-dasharray="${DASH[l.tip] || ''}"/></svg> ${xml(l.n)}</div>`,
    )
    .join('') +
  [...new Set(D.e.filter((e) => e.sem && layer(e.layer).v).map((e) => e.sem))]
    .map(
      (s) =>
        `<div><svg width="5mm" height="5mm" viewBox="-8 -8 16 16" style="fill:none;stroke:#000"><path d="${SEM[s]}"/></svg> ${s}</div>`,
    )
    .join('');
{
  const m = (ad) =>
    [...document.querySelectorAll('details')].find((d) => d.firstChild.textContent == ad).lastChild;
  for (const [n, f, y] of [
    ['Tabaka çizgi stili', stil, 'Tabaka / altlık'],
    ['Nokta sembolü', sembol, 'Çizim'],
    ['KML al', async () => kf.click(), 'Dosya'],
  ]) {
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => f().catch((x) => bildir(x));
    m(y).append(b);
  }
}
