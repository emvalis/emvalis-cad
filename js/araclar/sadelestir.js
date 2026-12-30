// CZ-06 çizgi sadeleştirme (Douglas–Peucker) ve yumuşatma (merkezcil Catmull–Rom)
function sadeAcik(p, tol) {
  const tut = new Set([0, p.length - 1]),
    yigin = [[0, p.length - 1]]; // özyinelemesiz: çok köşeli çizgide yığın taşmaz
  while (yigin.length) {
    const [a, b] = yigin.pop();
    let en = tol,
      k = -1;
    for (let i = a + 1; i < b; i++) {
      const d = near([p[a], p[b]], p[i]).d;
      if (d > en) {
        en = d;
        k = i;
      }
    }
    if (k > 0) {
      tut.add(k);
      yigin.push([a, k], [k, b]);
    }
  }
  return p.filter((_, i) => tut.has(i));
}
function sadeHalka(p, tol, kapali) {
  if (!kapali) return sadeAcik(p, tol);
  if (p.length < 4) return p;
  // kapalı halka, ilk köşeye en uzak köşeden ikiye bölünür
  let k = 1;
  for (let i = 2; i < p.length; i++) if (dist(p[0], p[i]) > dist(p[0], p[k])) k = i;
  const q = [...sadeAcik(p.slice(0, k + 1), tol).slice(0, -1), ...sadeAcik([...p.slice(k), p[0]], tol).slice(0, -1)];
  return q.length < 3 ? p : q; // alan yok olmasın
}
// eğri mevcut köşelerin hepsinden geçer; her kenar 'bolum' parçaya bölünür
function yumusatHalka(p, bolum, kapali) {
  const n = p.length;
  if (n < 3) return p;
  const al = (i) => {
    if (kapali) return p[(i + n) % n];
    if (i < 0) return p[0].map((v, j) => 2 * v - p[1][j]);
    if (i >= n) return p[n - 1].map((v, j) => 2 * v - p[n - 2][j]);
    return p[i];
  };
  const ara = (a, b, ta, tb, t) => a.map((v, j) => (v * (tb - t) + b[j] * (t - ta)) / (tb - ta));
  const out = [];
  for (let i = 0; i < (kapali ? n : n - 1); i++) {
    const [a, b, c, d] = [al(i - 1), al(i), al(i + 1), al(i + 2)],
      adim = (x, y) => Math.sqrt(dist(x, y)) || 1e-6,
      t1 = adim(a, b),
      t2 = t1 + adim(b, c),
      t3 = t2 + adim(c, d);
    out.push(b);
    for (let s = 1; s < bolum; s++) {
      const t = t1 + ((t2 - t1) * s) / bolum,
        a1 = ara(a, b, 0, t1, t),
        a2 = ara(b, c, t1, t2, t),
        a3 = ara(c, d, t2, t3, t);
      out.push(ara(ara(a1, a2, 0, t2, t), ara(a2, a3, t1, t3, t), t1, t2, t));
    }
  }
  if (!kapali) out.push(p[n - 1]);
  return out;
}
async function sadelestirYumusat(baslik, alan, gecerli, islem) {
  const liste = seciliCizgiler(() => true);
  if (!liste.length) return bildir('Önce bir çizgi veya alan seçin.');
  const v = await form(baslik, [alan]);
  if (!v) return;
  const x = num_(v[0]);
  if (!gecerli(x)) return bildir('Geçersiz değer.');
  const yeni = liste.map((e) => [e, islem(e.p, x, e.closed), e.delik?.map((h) => islem(h, x, true))]);
  const say = (f) => yeni.reduce((s, y) => s + f(y).length, 0),
    once = say(([e]) => [e, ...(e.delik || [])].flatMap((h) => h.p || h)),
    sonra = say(([, p, d]) => [p, ...(d || [])].flat());
  if (once == sonra) return bildir('Değişecek köşe bulunamadı.');
  mark();
  for (const [e, p, delik] of yeni) {
    e.p = p;
    if (delik) e.delik = delik;
  }
  refresh();
  const kesisen = yeni.some(([e]) => e.closed && e.p.length < 2000 && kendiniKesiyor(e.p));
  bildir(`Köşe sayısı: ${once} → ${sonra}` + (kesisen ? '. Uyarı: kendini kesen alan oluştu (Ctrl+Z: geri al)' : ''));
}
const cizgiSadelestir = () =>
  sadelestirYumusat('Çizgi sadeleştir', { ad: 'Tolerans (m)', deger: 0.1, hatirla: (v) => sayi(v) > 0 }, (x) => x > 0, sadeHalka);
const cizgiYumusat = () =>
  sadelestirYumusat(
    'Çizgi yumuşat',
    { ad: 'Her kenardaki parça sayısı (2–32)', deger: 8, hatirla: (v) => sayi(v) >= 2 },
    (x) => Number.isInteger(x) && x >= 2 && x <= 32,
    yumusatHalka,
  );
komutEkle('Objeler', 'Çizgi sadeleştir', cizgiSadelestir, 'Giriş', 'Düzenleme');
komutEkle('Objeler', 'Çizgi yumuşat', cizgiYumusat, 'Giriş', 'Düzenleme');
