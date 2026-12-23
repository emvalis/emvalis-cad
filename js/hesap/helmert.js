// B2: 7 parametreli datum dönüşümü (ED50 → ITRF, Position Vector) ve ortak noktalardan hesabı
const SN = Math.PI / 648000;
function xyzHesap(dat, lat, lon, h) {
  const [a, f] = ELL[dat],
    e = f * (2 - f),
    p = lat * R,
    l = lon * R,
    N = a / Math.sqrt(1 - e * Math.sin(p) ** 2);
  return [(N + h) * Math.cos(p) * Math.cos(l), (N + h) * Math.cos(p) * Math.sin(l), (N * (1 - e) + h) * Math.sin(p)];
}
// [dx,dy,dz (m), rx,ry,rz (saniye), ölçek (ppm)]; ters: ITRF → ED50
function helmertUygula(X, P, ters) {
  const [tx, ty, tz] = P,
    [rx, ry, rz] = P.slice(3, 6).map((v) => v * SN),
    s = P[6] * 1e-6,
    ek = ([x, y, z]) => [s * x + (1 + s) * (ry * z - rz * y), s * y + (1 + s) * (rz * x - rx * z), s * z + (1 + s) * (rx * y - ry * x)];
  if (!ters) return ek(X).map((v, i) => X[i] + P[i] + v);
  const b = [X[0] - tx, X[1] - ty, X[2] - tz];
  let q = b;
  for (let i = 0; i < 5; i++) q = ek(q).map((v, j) => b[j] - v);
  return q;
}
function cozum(N, n) {
  const m = N.map((r, i) => [...r, n[i]]),
    k = n.length;
  for (let i = 0; i < k; i++) {
    let j = i;
    for (let t = i + 1; t < k; t++) if (Math.abs(m[t][i]) > Math.abs(m[j][i])) j = t;
    [m[i], m[j]] = [m[j], m[i]];
    if (!(Math.abs(m[i][i]) > 1e-9)) throw 'Parametreler çözülemiyor: noktalar aynı doğru üzerinde veya çok yakın';
    for (let t = 0; t < k; t++)
      if (t != i) {
        const c = m[t][i] / m[i][i];
        for (let u = i; u <= k; u++) m[t][u] -= c * m[i][u];
      }
  }
  return m.map((r, i) => r[k] / r[i]);
}
// ciftler: [{ad, ed: [Y,X,h], it: [Y,X,h]}]
function helmertHesap(ciftler, sisED, sisIT) {
  if (ciftler.length < 3) throw 'En az 3 ortak nokta gerekli';
  const cevir = (dat, [, m, w], [E, N, h]) => xyzHesap(dat, ...tm(dat, m, w).geri(E, N), h);
  const A = ciftler.map((c) => cevir('ED50', sisED, c.ed)),
    B = ciftler.map((c) => cevir('ITRF', sisIT, c.it)),
    ort = [0, 1, 2].map((i) => A.reduce((s, a) => s + a[i], 0) / A.length),
    N = Array.from({ length: 7 }, () => Array(7).fill(0)),
    n = Array(7).fill(0);
  A.forEach((a, p) => {
    const [x, y, z] = a.map((v, i) => v - ort[i]);
    [
      [1, 0, 0, 0, z, -y, x],
      [0, 1, 0, -z, 0, x, y],
      [0, 0, 1, y, -x, 0, z],
    ].forEach((r, i) => {
      // dönüklük ve ölçek sütunları sayısal kararlılık için ölçeklenir
      const s = r.map((v, j) => (j > 2 ? v / 1000 : v));
      for (let j = 0; j < 7; j++) {
        n[j] += s[j] * (B[p][i] - a[i]);
        for (let k = 0; k < 7; k++) N[j][k] += s[j] * s[k];
      }
    });
  });
  const x = cozum(N, n).map((v, j) => (j > 2 ? v / 1000 : v)),
    [tx, ty, tz, rx, ry, rz, s] = x,
    [cx, cy, cz] = ort;
  // ağırlık merkezinden orijine
  const P = [tx - s * cx - (ry * cz - rz * cy), ty - s * cy - (rz * cx - rx * cz), tz - s * cz - (rx * cy - ry * cx), rx / SN, ry / SN, rz / SN, s * 1e6];
  const [, m, w] = sisIT,
    t = tm('ITRF', m, w);
  const artik = ciftler.map((c) => {
    const [lat, lon] = tm('ED50', sisED[1], sisED[2]).geri(c.ed[0], c.ed[1]),
      p = t.ileri(...datum(lat, lon, c.ed[2], 'ED50', 'ITRF', P));
    return { ad: c.ad, dy: c.it[0] - p[0], dx: c.it[1] - p[1] };
  });
  const mo = Math.sqrt(artik.reduce((s, a) => s + a.dy ** 2 + a.dx ** 2, 0) / artik.length);
  return { P, artik, mo };
}

const PARAM_ADI = ['ΔX (m)', 'ΔY (m)', 'ΔZ (m)', 'εX (″)', 'εY (″)', 'εZ (″)', 'Ölçek (ppm)'];
async function datumParametre() {
  const P = D.ayar?.helmert || [-87, -98, -121, 0, 0, 0, 0];
  const v = await form('Datum parametreleri (ED50 → ITRF)', [
    { ad: 'İşlem', secenek: ['kaydet', 'varsayılana dön (yaklaşık)'] },
    { ad: 'Dönüklük kuralı', secenek: ['Position Vector', 'Coordinate Frame'] },
    ...PARAM_ADI.map((ad, i) => ({ ad, deger: +P[i].toFixed(6) })),
  ]);
  if (!v) return;
  if (v[0] != 'kaydet') delete D.ayar?.helmert;
  else {
    const y = v.slice(2).map(num_);
    if (v[1] == 'Coordinate Frame') for (let i = 3; i < 6; i++) y[i] = -y[i];
    // değiştirilmeden kaydedilen yaklaşık değerler parametre sayılmaz, uyarı sürer
    if (y.join() == '-87,-98,-121,0,0,0,0') delete D.ayar?.helmert;
    else D.ayar = { ...D.ayar, helmert: y };
  }
  kaydet();
}
async function datumOrtak() {
  const v = await form('Ortak noktalardan datum parametresi', [
    sistemAlani('1. sistem', 'ED50/33/3'),
    sistemAlani('2. sistem', 'ITRF/33/3'),
    { ad: 'Her satır: ad Y1 X1 Y2 X2 [h1 h2]', cok: true },
  ]);
  if (!v) return;
  let s1 = sistem(v[0]),
    s2 = sistem(v[1]);
  if (s1[0] == s2[0]) throw 'Biri ED50, diğeri ITRF olmalı';
  const ters = s1[0] == 'ITRF';
  if (ters) [s1, s2] = [s2, s1];
  const l = satirlar(v[2]).map(({ no, a }) => {
    if (a.length != 5 && a.length != 7) throw `${no}. satırda 5 veya 7 sütun olmalı`;
    const [y1, x1, y2, x2, h1 = 0, h2 = 0] = a.slice(1).map(num_),
      p = [y1, x1, h1],
      q = [y2, x2, h2];
    return { ad: a[0], ed: ters ? q : p, it: ters ? p : q };
  });
  const r = helmertHesap(l, s1, s2);
  const metin = [
    ...r.P.map((p, i) => `${PARAM_ADI[i]}: ${p.toFixed(i > 2 ? 5 : 3)}`),
    '',
    'Artıklar (m):',
    ...r.artik.map((a) => `${a.ad}: dY ${a.dy.toFixed(3)}  dX ${a.dx.toFixed(3)}`),
    `Karesel ortalama: ${r.mo.toFixed(3)} m`,
    ...(l.length == 3 ? ['Uyarı: 3 noktayla denetim zayıftır, en az 4 nokta kullanın.'] : []),
  ].join('\n');
  if (await onay(metin + '\n\nParametreler projeye kaydedilsin mi?')) {
    D.ayar = { ...D.ayar, helmert: r.P };
    kaydet();
  }
}
komutEkle('Hesap', 'Datum parametreleri', datumParametre, 'Hesap', 'Datum');
komutEkle('Hesap', 'Ortak noktadan datum', datumOrtak, 'Hesap', 'Datum');
