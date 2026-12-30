// OL-01..03 zincir / baz, yatay-düşey, yay uzunluğu, koordinat ölçüsü ve kenar yazıları
const olcuHane = () => olcuStili(D.ostilEtkin).hane;
const olcuBoy = () => olcuStili(D.ostilEtkin).h || 12 / view.k;
function olcuEkle(parcalar) {
  if (olcuKilitli()) return;
  mark();
  ensure('OLCU');
  const grup = yeniKimlik();
  D.e.push(...parcalar.map((x) => ({ layer: 'OLCU', grup, ...x })));
  refresh();
}
// a–b ölçüsü, ölçü hattı h kadar solda (eksi: sağda)
function olcuNesnesi(a, b, h) {
  const l = dist(a, b),
    n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
    q = (v) => [v[0] + n[0] * h, v[1] + n[1] * h, 0];
  return { t: 'L', p: [[...a], [...b], q(b), q(a)], olcu: true, ...olcuStilAlani() };
}
// OL-01: önce mevcut ölçü, sonra ardışık noktalar
let seriOlcu = null;
for (const [kod, ad] of [
  ['ZO', 'Zincir ölçü'],
  ['BO', 'Baz çizgisinden ölçü'],
]) {
  TOOLS[kod] = [ad, 'Başlangıç ölçüsünü, sonra sıradaki noktaları tıklayın (Enter / Esc: bitir)'];
  ARAC[kod] = (p) => {
    if (!seriOlcu) {
      const e = hit(...S(p));
      if (!e?.olcu) return void ($('#hint').textContent = 'Önce mevcut bir doğrusal ölçüyü tıklayın');
      const [a, b, , d] = e.p,
        l = dist(a, b),
        h = (-(d[0] - a[0]) * (b[1] - a[1]) + (d[1] - a[1]) * (b[0] - a[0])) / l;
      seriOlcu = { a, b, h, n: 0 };
      $('#hint').textContent = 'Sıradaki noktayı tıklayın';
      return;
    }
    const s = seriOlcu,
      bas = kod == 'ZO' ? s.b : s.a;
    if (dist(bas, p) < 0.001) return;
    s.n++;
    olcuEkle([olcuNesnesi(bas, p, kod == 'ZO' ? s.h : s.h + Math.sign(s.h || 1) * s.n * 2.5 * olcuBoy())]);
    s.b = [p[0], p[1], p[2] || 0];
  };
  BITIR[kod] = () => (seriOlcu = null);
}
olay.dinle('arac-istendi', () => (seriOlcu = null));
// OL-02: yatay / düşey — ölçü yeri noktaların üstünde/altında ise yatay (ΔY), yanında ise düşey (ΔX)
function yatayDuseyOlcu(a, b, yer) {
  const disari = (k) => Math.max(0, Math.min(a[k], b[k]) - yer[k], yer[k] - Math.max(a[k], b[k])),
    yatay = disari(1) >= disari(0),
    c = yatay ? [b[0], a[1], 0] : [a[0], b[1], 0];
  if (dist(a, c) < 0.001) return null;
  const h = yatay ? (yer[1] - a[1]) * Math.sign(c[0] - a[0]) : -(yer[0] - a[0]) * Math.sign(c[1] - a[1]);
  return [olcuNesnesi(a, c, h), ...(dist(b, c) > 0.001 ? [{ t: 'L', p: [[...b], c] }] : [])];
}
TOOLS.YD = ['Yatay / düşey ölçü', 'İki noktayı, sonra ölçü yerini tıklayın'];
ARAC.YD = (p) => {
  pts.push([p[0], p[1], p[2] || 0]);
  if (pts.length == 3) {
    const l = yatayDuseyOlcu(...pts);
    pts = [];
    if (l) olcuEkle(l);
  }
  draw();
};
let yayObje = null;
TOOLS.YU = ['Yay uzunluğu ölçüsü', 'Yayı, sonra ölçü yerini tıklayın'];
ARAC.YU = (p) => {
  if (!yayObje) {
    const e = hit(...S(p));
    if (e?.t != 'A') return void ($('#hint').textContent = 'Bir yay tıklayın');
    yayObje = e;
    return void ($('#hint').textContent = 'Ölçü yerini tıklayın');
  }
  const { p: [o], r, a0, a1 } = yayObje,
    R = dist(o, p),
    aci = norm(a1 - a0),
    uc = (t, y) => [o[0] + y * Math.cos(t), o[1] + y * Math.sin(t), 0];
  yayObje = null;
  if (R < 0.001) return;
  olcuEkle([
    { t: 'A', p: [[o[0], o[1], 0]], r: R, a0, a1 },
    { t: 'L', p: [uc(a0, r), uc(a0, R)] },
    { t: 'L', p: [uc(a1, r), uc(a1, R)] },
    { t: 'T', p: [uc(a0 + aci / 2, R + 0.3 * olcuBoy())], text: '⌒' + (r * aci).toFixed(olcuHane()), h: olcuBoy() },
  ]);
};
TOOLS.KO = ['Koordinat ölçüsü', 'Noktayı, sonra yazı yerini tıklayın'];
ARAC.KO = (p) => {
  pts.push([p[0], p[1], p[2] || 0]);
  if (pts.length == 2) {
    const [a, b] = pts;
    pts = [];
    olcuEkle([
      { t: 'L', p: [a, b] },
      { t: 'T', p: [b], text: `Y=${a[0].toFixed(olcuHane())}\nX=${a[1].toFixed(olcuHane())}`, h: olcuBoy() },
    ]);
  }
  draw();
};
// OL-03: kenar boyunca üstte semt (çizim yönünde, grad), altta mesafe
function kenarYazilari(p, kapali, h) {
  return p.slice(0, kapali ? p.length : -1).flatMap((a, i) => {
    const b = p[(i + 1) % p.length],
      l = dist(a, b);
    if (l < 0.001) return [];
    let t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (t > Math.PI / 2 + 1e-9) t -= Math.PI;
    if (t <= -Math.PI / 2 + 1e-9) t += Math.PI;
    const yazi = (k, text) => ({
      t: 'T',
      p: [[(a[0] + b[0]) / 2 - Math.sin(t) * k * h, (a[1] + b[1]) / 2 + Math.cos(t) * k * h, 0]],
      text,
      h,
      hiza: 'orta',
      rot: (t * 200) / Math.PI,
    });
    return [yazi(0.3, semt(a, b).toFixed(4) + 'g'), yazi(-1.2, l.toFixed(2))];
  });
}
function kenarBilgisiYaz() {
  const yeni = seciliCizgiler(() => true).flatMap((e) => kenarYazilari(e.p, e.closed, olcuBoy()));
  if (!yeni.length) return bildir('Önce çizgi veya alan seçin.');
  if (olcuKilitli()) return;
  mark();
  ensure('OLCU');
  D.e.push(...yeni.map((x) => ({ layer: 'OLCU', ...x })));
  refresh();
}
for (const [ad, f] of [
  ['Zincir ölçü', 'ZO'],
  ['Baz çizgisinden ölçü', 'BO'],
  ['Yatay / düşey ölçü', 'YD'],
  ['Yay uzunluğu ölçüsü', 'YU'],
  ['Koordinat ölçüsü', 'KO'],
  ['Kenarlara semt ve mesafe yaz', kenarBilgisiYaz],
])
  komutEkle('Objeler', ad, f, 'Giriş', 'Düzenleme');
