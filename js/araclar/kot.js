// NY-01..03 yazı / nokta / kot işlemleri. Z = 0 olan nokta ve köşe “kotsuz” sayılır
const kotlu = (p) => !!p[2];
const seciliTur = (t) => [...sel].filter((e) => e.t == t && !kilitliObje(e));
const kotObjeleri = () => [...sel].filter((e) => (e.t == 'P' || (e.t == 'L' && !e.olcu && !e.lider)) && !kilitliObje(e));
// "12,45", "+12.45", "Z=12.45", "H: 12.45" biçimleri
function yazidanSayi(s) {
  const m = String(s).trim().match(/^(?:(?:kot|z|h)\s*[=:]?\s*)?([+-]?\d+(?:[.,]\d+)?)\s*m?$/i);
  return m ? parseFloat(m[1].replace(',', '.')) : null;
}
function uygula(degisiklik, ek = '') {
  if (!degisiklik.length) return bildir('Kot verilecek yer bulunamadı.' + ek);
  mark();
  for (const [e, i, z] of degisiklik) e.p[i] = [e.p[i][0], e.p[i][1], z];
  refresh();
  bildir(`${degisiklik.length} noktaya kot verildi.` + ek);
}
// NY-01
async function yazidanKot() {
  const yazilar = seciliTur('T').map((e) => [e, yazidanSayi(e.text)]).filter(([, z]) => z !== null);
  if (!yazilar.length) return bildir('Önce sayı içeren kot yazılarını seçin.');
  const v = await form('Yazıdan kot al', [{ ad: 'Arama mesafesi (m)', deger: 2, hatirla: (v) => sayi(v) > 0 }]);
  const r = v && num_(v[0]);
  if (!(r > 0)) return;
  const hedefler = D.e
    .filter((e) => (e.t == 'P' || (e.t == 'L' && !e.olcu && !e.lider)) && layer(e.layer).v && !e.gizli && !kilitliObje(e))
    .flatMap((e) => e.p.map((p, i) => [e, i, p]));
  const sonuc = new Map(); // her yer için en yakın yazı kazanır
  let bos = 0;
  for (const [y, z] of yazilar) {
    let en = r,
      yer = null;
    for (const [, , p] of hedefler) {
      const d = dist(y.p[0], p);
      if (d <= en) [en, yer] = [d, p];
    }
    if (!yer) {
      bos++;
      continue;
    }
    // aynı yerdeki bütün nokta ve köşeler aynı kotu alır
    for (const [e, i, p] of hedefler) {
      if (dist(p, yer) > 0.001) continue;
      if (!(sonuc.get(p)?.d <= en)) sonuc.set(p, { d: en, k: [e, i, z] });
    }
  }
  uygula([...sonuc.values()].map((s) => s.k), bos ? ` ${bos} yazının yakınında nokta yok.` : '');
}
// NY-02
function yazidanNokta() {
  const yazilar = seciliTur('T');
  if (!yazilar.length) return bildir('Önce yazıları seçin.');
  mark();
  for (const e of yazilar) {
    const z = yazidanSayi(e.text);
    // sayı yazısı kot, diğerleri nokta adı olur
    D.e.push({ layer: e.layer, t: 'P', p: [[e.p[0][0], e.p[0][1], z ?? (e.p[0][2] || 0)]], name: z === null ? String(e.text).trim() : '' });
  }
  refresh();
  bildir(`${yazilar.length} nokta üretildi.`);
}
async function noktadanYazi() {
  const noktalar = seciliTur('P');
  if (!noktalar.length) return bildir('Önce noktaları seçin.');
  const v = await form('Noktadan yazı üret', [
    { ad: 'Yazılacak bilgi (ad, kot veya kod)', deger: 'kot' },
    { ad: 'Yazı yüksekliği (m)', deger: +(12 / view.k).toPrecision(2) },
  ]);
  if (!v) return;
  const tur = v[0].trim().toLocaleLowerCase('tr'),
    h = num_(v[1]);
  if (!['ad', 'kot', 'kod'].includes(tur) || !(h > 0)) return bildir('Bilgi “ad”, “kot” veya “kod”, yükseklik sıfırdan büyük olmalı.');
  const yeni = noktalar.flatMap((e) => {
    const [y, x, z] = e.p[0],
      text = String((tur == 'ad' ? e.name : tur == 'kod' ? e.kod : (z || 0).toFixed(2)) ?? '');
    return text ? [{ layer: e.layer, t: 'T', p: [[y + 0.3 * h, x, z || 0]], text, h }] : [];
  });
  if (!yeni.length) return bildir('Seçili noktalarda bu bilgi yok.');
  mark();
  D.e.push(...yeni);
  refresh();
}
// NY-03: iki kotlu köşe arasındaki kotsuz köşeler, çizgi boyu uzaklıkla orantılanır
function boyuncaKot(p, kapali) {
  const bilinen = p.flatMap((q, i) => (kotlu(q) ? [i] : [])),
    out = [];
  if (bilinen.length < 2) return out;
  const n = p.length,
    son = kapali ? bilinen.length : bilinen.length - 1;
  for (let k = 0; k < son; k++) {
    const a = bilinen[k],
      b = bilinen[(k + 1) % bilinen.length],
      ara = [a];
    for (let i = (a + 1) % n; i != b; i = (i + 1) % n) ara.push(i);
    ara.push(b);
    const yol = [0];
    for (let i = 1; i < ara.length; i++) yol.push(yol[i - 1] + dist(p[ara[i - 1]], p[ara[i]]));
    for (let i = 1; i < ara.length - 1; i++) out.push([ara[i], p[a][2] + ((p[b][2] - p[a][2]) * yol[i]) / (yol.at(-1) || 1)]);
  }
  return out;
}
// en yakın 4 kotlu noktadan uzaklığın karesiyle ters ağırlıklı ortalama
function komsuKot(q, N) {
  const y = N.map((p) => [dist(q, p), p[2]]).sort((a, b) => a[0] - b[0]).slice(0, 4);
  if (!y.length) return null;
  if (y[0][0] < 0.001) return y[0][1];
  let t = 0,
    w = 0;
  for (const [d, z] of y) {
    t += z / d ** 2;
    w += 1 / d ** 2;
  }
  return t / w;
}
function ucgenKot(q, T) {
  for (const [a, b, c] of T) {
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]),
      u = ((b[1] - c[1]) * (q[0] - c[0]) + (c[0] - b[0]) * (q[1] - c[1])) / d,
      v = ((c[1] - a[1]) * (q[0] - c[0]) + (a[0] - c[0]) * (q[1] - c[1])) / d;
    if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) return u * a[2] + v * b[2] + (1 - u - v) * c[2];
  }
  return null; // model dışında
}
function cizgiBoyuncaKot() {
  const liste = seciliCizgiler(() => true);
  uygula(
    liste.flatMap((e) => boyuncaKot(e.p, e.closed).map(([i, z]) => [e, i, z])),
    ' En az iki köşesi kotlu çizgi seçin.',
  );
}
// seçili objelerin yalnız kotsuz yerleri doldurulur
function kaynaktanKot(enAz, hazirla) {
  const N = [...new Map(D.e.filter((e) => e.t == 'P' && kotlu(e.p[0]) && layer(e.layer).v).map((e) => [e.p[0][0] + ' ' + e.p[0][1], e.p[0]])).values()];
  if (N.length < enAz) return bildir(`En az ${enAz} kotlu nokta gerekir.`);
  if (!kotObjeleri().length) return bildir('Önce kot verilecek nokta veya çizgileri seçin.');
  const bul = hazirla(N);
  uygula(
    kotObjeleri().flatMap((e) =>
      e.p.flatMap((q, i) => {
        if (kotlu(q)) return [];
        const z = bul(q);
        return z === null ? [] : [[e, i, z]];
      }),
    ),
  );
}
const komsudanKot = () => kaynaktanKot(1, (N) => (q) => komsuKot(q, N));
const modeldenKot = () =>
  kaynaktanKot(3, (N) => {
    const T = ucgenle(N);
    return (q) => ucgenKot(q, T);
  });
for (const [ad, f] of [
  ['Yazıdan kot al', yazidanKot],
  ['Yazıdan nokta üret', yazidanNokta],
  ['Noktadan yazı üret', noktadanYazi],
  ['Çizgi boyunca kot', cizgiBoyuncaKot],
  ['Komşu noktalardan kot', komsudanKot],
  ['Modelden kot al', modeldenKot],
])
  komutEkle('Objeler', ad, f, 'Giriş', 'Düzenleme');
