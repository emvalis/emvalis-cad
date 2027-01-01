// H1 üçgen model, H2 kırık çizgi ve sınır, H3 eşyükselti, H4 hacim
const ucgenler = (ad) => D.e.filter((e) => e.ucgen && (!ad || e.layer == ad));
const modelAdlari = () => [...new Set(ucgenler().map((e) => e.layer))];
// (p-a)×(b-a) işaretli alan: c, a→b'nin solundaysa artı
const taraf = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const kesisir = (a, b, c, d) => taraf(a, b, c) * taraf(a, b, d) < -1e-9 && taraf(c, d, a) * taraf(c, d, b) < -1e-9;
function icinde(q, P) {
  let ic = false;
  P.forEach((p, i) => {
    const r = P[(i + 1) % P.length];
    if (p[1] > q[1] != r[1] > q[1] && q[0] < p[0] + ((r[0] - p[0]) * (q[1] - p[1])) / (r[1] - p[1])) ic = !ic;
  });
  return ic;
}
// basit çokgeni üçgenlere ayırır (kulak kesme)
function kulakKes(P) {
  const q = [...P];
  let s = 0;
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length];
    s += (a[0] - q[0][0]) * (b[1] - q[0][1]) - (b[0] - q[0][0]) * (a[1] - q[0][1]);
  });
  if (s < 0) q.reverse();
  const T = [];
  while (q.length > 2) {
    let kesildi = false;
    for (let i = 0; i < q.length && !kesildi; i++) {
      const a = q[(i + q.length - 1) % q.length],
        b = q[i],
        c = q[(i + 1) % q.length],
        t = taraf(a, b, c);
      if (Math.abs(t) > 1e-9) {
        if (t < 0 || q.some((p) => p !== a && p !== b && p !== c && taraf(a, b, p) >= 0 && taraf(b, c, p) >= 0 && taraf(c, a, p) >= 0)) continue;
        T.push([a, b, c]);
      }
      q.splice(i, 1);
      kesildi = true;
    }
    if (!kesildi) throw 'Delik sınırı üçgenlenemedi; kendini kesiyor olabilir';
  }
  return T;
}
// model üçgenlerinden delikleri tam olarak çıkarır; kenarda kalan kot üçgen düzleminden gelir
function delikCikar(T, delikler) {
  for (const [a, b, c] of delikler.flatMap(kulakKes)) {
    const d = [a, b, c],
      kutu = sinirKutu({ p: d });
    T = T.flatMap((t) => {
      const k = sinirKutu({ p: t });
      if (kutu[0] > k[2] || kutu[2] < k[0] || kutu[1] > k[3] || kutu[3] < k[1]) return [t];
      const parca = [];
      let kalan = t;
      for (let i = 0; i < 3 && kalan.length > 2; i++) {
        const f = (p) => taraf(d[i], d[(i + 1) % 3], p),
          disari = kirp(kalan, (p) => -f(p));
        for (let j = 2; j < disari.length; j++) {
          const u = [disari[0], disari[j - 1], disari[j]];
          if (Math.abs(taraf(...u)) > 2e-6) parca.push(u);
        }
        kalan = kirp(kalan, f);
      }
      return parca;
    });
  }
  return T;
}
// noktalar + kırık çizgiler (açık) + sınır (kapalı, delikli olabilir) -> üçgen listesi
function modelKur(noktalar, kiriklar, sinir, delikler) {
  const P = [],
    bul = (p) => P.findIndex((q) => dist(p, q) < 0.001),
    ekleP = (p) => (bul(p) < 0 ? P.push(p) - 1 : bul(p));
  noktalar.forEach(ekleP);
  const zorunlu = [];
  for (const [k, kapali] of [...kiriklar.map((k) => [k, false]), ...(sinir ? [[sinir, true]] : [])]) {
    // kotsuz sınır yalnız kırpmak için kullanılır
    if (kapali && k.some((p) => bul(p) < 0 && !p[2])) continue;
    const id = k.map((p) => {
      const j = bul(p);
      // aynı yerde farklı kot sessizce yutulmasın
      if (j >= 0 && p[2] && P[j][2] && Math.abs(p[2] - P[j][2]) > 0.001) throw `Kırık çizgi köşesi ile nokta kotu uyuşmuyor: Y ${p[0].toFixed(3)}, X ${p[1].toFixed(3)}`;
      if (bul(p) < 0 && !p[2]) throw 'Kırık çizgide kotsuz köşe var';
      return ekleP(p);
    });
    if (kapali) id.push(id[0]);
    for (let i = 1; i < id.length; i++) zorunlu.push([id[i - 1], id[i]]);
  }
  if (P.length < 3) throw 'En az üç kotlu nokta gerekli';
  if (P.length > 5000) throw 'En fazla 5000 nokta';
  const no = new Map(P.map((p, i) => [p, i]));
  const T = ucgenle(P).map((t) => {
    const i = t.map((p) => no.get(p));
    return taraf(...i.map((j) => P[j])) < 0 ? i.reverse() : i;
  });
  const anahtar = (a, b) => Math.min(a, b) + '_' + Math.max(a, b),
    kilit = new Set();
  // üzerinde nokta bulunan kırık çizgi parçalara bölünür
  const parca = zorunlu.flatMap(([a, b]) => {
    const l = dist(P[a], P[b]),
      ara = P.map((p, i) => [i, ((p[0] - P[a][0]) * (P[b][0] - P[a][0]) + (p[1] - P[a][1]) * (P[b][1] - P[a][1])) / l / l])
        .filter(([i, t]) => i != a && i != b && t > 0 && t < 1 && Math.abs(taraf(P[a], P[b], P[i])) / l < 0.001)
        .sort((x, y) => x[1] - y[1]),
      z = [a, ...ara.map((x) => x[0]), b];
    return z.slice(1).map((v, i) => [z[i], v]);
  });
  for (const [a, b] of parca) {
    for (let tur = 0; ; tur++) {
      const kenar = new Map();
      T.forEach((t, i) => t.forEach((u, j) => {
        const v = t[(j + 1) % 3],
          id = anahtar(u, v);
        kenar.set(id, [...(kenar.get(id) || []), { i, u, v, w: t[(j + 2) % 3] }]);
      }));
      if (kenar.has(anahtar(a, b))) break;
      let dondu = false;
      for (const [id, l] of kenar) {
        const [x, y] = l;
        if (!y || !kesisir(P[a], P[b], P[x.u], P[x.v])) continue;
        if (kilit.has(id)) throw 'Kırık çizgiler birbirini kesiyor';
        if (!kesisir(P[x.u], P[x.v], P[x.w], P[y.w])) continue;
        T[x.i] = [x.w, x.u, y.w];
        T[y.i] = [y.w, x.v, x.w];
        dondu = true;
        break;
      }
      if (!dondu || tur > 5000) throw 'Kırık çizgi modele uygulanamadı';
    }
    kilit.add(anahtar(a, b));
  }
  const sonuc = T.map((t) => t.map((i) => P[i])).filter((t) => !sinir || icinde([0, 1].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3), sinir));
  return delikler?.length ? delikCikar(sonuc, delikler) : sonuc;
}
async function modelOlustur() {
  const s = [...sel].filter((e) => !e.ucgen),
    secP = s.filter((e) => e.t == 'P'),
    P = (secP.length ? secP : D.e.filter((e) => e.t == 'P' && layer(e.layer).v)).map((e) => e.p[0]),
    kirik = s.filter((e) => e.t == 'L' && !e.closed).map((e) => e.p),
    sinir = s.filter((e) => e.t == 'L' && e.closed);
  if (sinir.length > 1) throw 'Yalnız bir sınır alanı seçin';
  const v = await form(`Üçgen model (${P.length} nokta, ${kirik.length} kırık çizgi, ${sinir.length ? 'sınır var' : 'sınır yok'}${sinir[0]?.delik ? `, ${sinir[0].delik.length} delik` : ''})`, [{ ad: 'Model adı (tabaka)', deger: 'MODEL' }]);
  if (!v) return;
  const T = modelKur(P, kirik, sinir[0]?.p, sinir[0]?.delik);
  mark();
  if (!D.ly.some((l) => l.n == v[0])) D.ly.push({ n: v[0], c: '#808080', v: true });
  D.e = D.e.filter((e) => !(e.ucgen && e.layer == v[0]));
  D.e.push(...T.map((p) => ({ t: 'L', closed: true, ucgen: true, layer: v[0], p: p.map((q) => [...q]) })));
  sel.clear();
  refresh();
  bildir(`${T.length} üçgen oluşturuldu.`);
}
TOOLS.UC = ['Üçgen kenarı çevir', 'İki üçgenin ortak kenarını tıklayın'];
ARAC.UC = (p) => {
  const l = ucgenler().filter((e) => layer(e.layer).v),
    uzak = (a, b) => {
      const h = near([a, b], p);
      return dist(p, lerp(a, b, h.t));
    };
  let en = null;
  for (const e of l) for (let i = 0; i < 3; i++) {
    const a = e.p[i],
      b = e.p[(i + 1) % 3],
      d = uzak(a, b);
    if (!en || d < en.d) en = { d, a, b };
  }
  if (!en) return ($('#hint').textContent = 'Üçgen model yok');
  const var_ = (e, q) => e.p.find((k) => dist(k, q) < 0.001),
    iki = l.filter((e) => var_(e, en.a) && var_(e, en.b) && e.d !== 0);
  if (iki.length != 2 || iki[0].layer != iki[1].layer) return ($('#hint').textContent = 'Bu kenar iki üçgenin ortağı değil');
  const [w1, w2] = iki.map((e) => e.p.find((k) => dist(k, en.a) > 0.001 && dist(k, en.b) > 0.001));
  if (!kesisir(en.a, en.b, w1, w2)) return ($('#hint').textContent = 'Bu kenar çevrilemez (dörtgen dışbükey değil)');
  mark();
  iki[0].p = [w1, en.a, w2].map((q) => [...q]);
  iki[1].p = [w2, en.b, w1].map((q) => [...q]);
  refresh();
};

// parçaları uç uca bağlar
function zincirle(parcalar_) {
  const k = (p) => p[0].toFixed(3) + ',' + p[1].toFixed(3),
    uc = new Map(),
    kul = new Set(),
    out = [];
  parcalar_.forEach((s, i) => s.forEach((p) => uc.set(k(p), [...(uc.get(k(p)) || []), i])));
  parcalar_.forEach((s, i) => {
    if (kul.has(i)) return;
    kul.add(i);
    const z = [...s];
    for (let yon = 0; yon < 2; yon++) {
      for (;;) {
        const son = k(z.at(-1)),
          j = (uc.get(son) || []).find((j) => !kul.has(j));
        if (j === undefined) break;
        kul.add(j);
        const [a, b] = parcalar_[j];
        z.push(k(a) == son ? b : a);
      }
      z.reverse();
    }
    out.push(z);
  });
  return out;
}
// Chaikin yumuşatma (eğri köşelerden hafif içeriden geçer)
function yumusat(p, kapali) {
  for (let tur = 0; tur < 2 && p.length > 2; tur++) {
    const q = kapali ? [] : [p[0]];
    for (let i = 0; i < p.length - (kapali ? 0 : 1); i++) {
      const a = p[i],
        b = p[(i + 1) % p.length];
      q.push(lerp(a, b, 0.25), lerp(a, b, 0.75));
    }
    if (!kapali) q.push(p.at(-1));
    p = q;
  }
  return p;
}
function egriUret(T, aralik) {
  const seviye = new Map();
  for (const t of T) {
    const z = t.map((p) => p[2]);
    for (let n = Math.ceil(Math.min(...z) / aralik); n * aralik < Math.max(...z); n++) {
      const h = n * aralik,
        k = [];
      t.forEach((a, i) => {
        const b = t[(i + 1) % 3];
        if (a[2] < h != b[2] < h) k.push(lerp(a, b, (h - a[2]) / (b[2] - a[2])));
      });
      if (k.length == 2 && dist(...k) > 1e-6) seviye.set(n, [...(seviye.get(n) || []), k]);
    }
  }
  return [...seviye].flatMap(([n, s]) =>
    zincirle(s).map((p) => {
      const kapali = p.length > 3 && dist(p[0], p.at(-1)) < 0.002;
      return { n, h: n * aralik, kapali, p: kapali ? p.slice(0, -1) : p };
    }),
  );
}
async function egriCiz() {
  const adlar = modelAdlari();
  const v = await form('Eşyükselti', [
    { ad: 'Kaynak', secenek: adlar.length ? adlar : ['görünen noktalar'] },
    { ad: 'Eğri aralığı (m)', deger: 1, hatirla: (v) => sayi(v) > 0 },
    { ad: 'Ana eğri (kaç aralıkta bir)', deger: 5, hatirla: (v) => sayi(v) >= 1 },
    { ad: 'Yumuşatma', secenek: ['yok', 'var'] },
  ]);
  if (!v) return;
  const T = adlar.length ? ucgenler(v[0]).map((e) => e.p) : modelKur(D.e.filter((e) => e.t == 'P' && layer(e.layer).v).map((e) => e.p[0]), []),
    d = num_(v[1]),
    ana = Math.max(1, Math.round(num_(v[2]))),
    z = T.flat().map((p) => p[2]);
  if (!(d > 0) || (z.reduce((a, b) => Math.max(a, b)) - z.reduce((a, b) => Math.min(a, b))) / d > 500) throw 'Aralık uygun değil';
  const l = egriUret(T, d);
  mark();
  layer('ESYUKSELTI');
  layer('ESYUKSELTI ANA').kal = 2;
  for (const c of l) {
    const anaMi = c.n % ana == 0,
      tabaka = anaMi ? 'ESYUKSELTI ANA' : 'ESYUKSELTI',
      p = (v[3] == 'var' ? yumusat(c.p, c.kapali) : c.p).map((q) => [q[0], q[1], c.h]);
    D.e.push({ t: 'L', layer: tabaka, closed: c.kapali, p });
    if (anaMi) D.e.push({ t: 'T', layer: tabaka, p: [p[p.length >> 1]], text: String(+c.h.toFixed(2)), hiza: 'orta' });
  }
  refresh();
}

// f(p) >= 0 tarafını tutar
function kirp(P, f) {
  const r = [];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      da = f(a),
      db = f(b);
    if (da >= 0) r.push(a);
    if (da * db < 0) r.push(lerp(a, b, da / (da - db)));
  });
  return r;
}
function duzlem([a, b, c]) {
  const s = taraf(a, b, c);
  return (p) => a[2] + ((b[2] - a[2]) * taraf(a, p, c) + (c[2] - a[2]) * taraf(a, b, p)) / s;
}
// ref: sabit kot (sayı) veya ikinci modelin üçgenleri. kazı: zemin referansın üstünde
function hacimHesap(T, ref) {
  const r = { kazi: 0, dolgu: 0, alan: 0 };
  const topla = (poly, f) => {
    for (const [ad, s] of [['kazi', 1], ['dolgu', -1]]) {
      const q = kirp(poly, (p) => s * f(p));
      for (let i = 2; i < q.length; i++) {
        const u = [q[0], q[i - 1], q[i]],
          A = Math.abs(taraf(...u)) / 2;
        r[ad] += (A * s * (f(u[0]) + f(u[1]) + f(u[2]))) / 3;
      }
    }
  };
  const kutu = (t) => sinirKutu({ p: t }),
    R2 = Array.isArray(ref) ? ref.map((t) => ({ t: taraf(...t) < 0 ? [...t].reverse() : t, k: kutu(t) })) : null;
  for (const t of T) {
    if (Math.abs(taraf(...t)) < 1e-6) continue;
    const za = duzlem(t);
    if (!R2) {
      r.alan += Math.abs(taraf(...t)) / 2;
      topla(t, (p) => za(p) - ref);
      continue;
    }
    const k = kutu(t);
    for (const b of R2) {
      if (b.k[0] > k[2] || b.k[2] < k[0] || b.k[1] > k[3] || b.k[3] < k[1]) continue;
      let q = t;
      for (let i = 0; i < 3 && q.length > 2; i++) q = kirp(q, (p) => taraf(b.t[i], b.t[(i + 1) % 3], p));
      if (q.length < 3) continue;
      const zb = duzlem(b.t);
      r.alan += area(q);
      topla(q, (p) => za(p) - zb(p));
    }
  }
  return r;
}
async function hacim() {
  const adlar = modelAdlari();
  if (!adlar.length) throw 'Önce üçgen model oluşturun';
  const v = await form('Hacim hesabı', [
    { ad: 'Zemin modeli', secenek: adlar },
    { ad: 'Karşılaştır', secenek: ['sabit kot', ...adlar] },
    { ad: 'Sabit kot (yalnız “sabit kot” seçiliyse)', deger: 0 },
  ]);
  if (!v) return;
  if (v[0] == v[1]) throw 'İki farklı model seçin';
  const r = hacimHesap(
    ucgenler(v[0]).map((e) => e.p),
    v[1] == 'sabit kot' ? num_(v[2]) : ucgenler(v[1]).map((e) => e.p),
  );
  bildir(`${v[0]} – ${v[1] == 'sabit kot' ? 'kot ' + v[2] : v[1]}\nOrtak alan: ${r.alan.toFixed(2)} m²\nKazı: ${r.kazi.toFixed(2)} m³\nDolgu: ${r.dolgu.toFixed(2)} m³\nKazı – dolgu: ${(r.kazi - r.dolgu).toFixed(2)} m³`);
}
komutEkle('Hesap', 'Üçgen model', modelOlustur, 'Hesap', 'Arazi modeli');
komutEkle('Hesap', 'Üçgen kenarı çevir', 'UC', 'Hesap', 'Arazi modeli');
komutEkle('Hesap', 'Hacim hesabı', hacim, 'Hesap', 'Arazi modeli');
