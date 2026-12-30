// Mekânsal indeks: objeler ızgara hücrelerine dağıtılır, yakalama yalnız yakın hücrelere bakar
const IDX = { kirli: true, kaynak: null, adet: 0, h: 1, y0: 0, x0: 0, hucre: new Map(), buyuk: [] };
const indeksKirlet = () => {
  IDX.kirli = true;
};
// blok, tablo, resim ve ölçüde e.p yalnız yerleştirme noktalarıdır: kutu görünen parçaları da kapsar
function kutuNoktalari(e) {
  const acik =
    e.t == 'I' && typeof blokObjeleri == 'function'
      ? blokObjeleri(e)
      : (e.t == 'TB' || e.t == 'R' || e.olcu) && typeof halkaObjeleri == 'function'
        ? halkaObjeleri(e)
        : null;
  if (e.t == 'XL') return TUR.XL.sinir(e).p;
  if (!acik) return e.p;
  return e.p.concat(
    acik.flatMap((n) =>
      n.r
        ? [[n.p[0][0] - n.r, n.p[0][1] - n.r], [n.p[0][0] + n.r, n.p[0][1] + n.r]]
        : n.p,
    ),
  );
}
function sinirKutu(e) {
  const r = e.r || (e.t == 'E' ? Math.max(e.rx, e.ry) : 0);
  let a = 1 / 0,
    b = 1 / 0,
    c = -1 / 0,
    d = -1 / 0;
  for (const p of kutuNoktalari(e)) {
    if (p[0] < a) a = p[0];
    if (p[1] < b) b = p[1];
    if (p[0] > c) c = p[0];
    if (p[1] > d) d = p[1];
  }
  return [a - r, b - r, c + r, d + r];
}
function indeksKur() {
  const K = D.e.map(sinirKutu),
    adim = Math.max(1, Math.floor(K.length / 1000)),
    ys = [],
    xs = [];
  for (let i = 0; i < K.length; i += adim)
    if (isFinite(K[i][0] + K[i][1])) {
      ys.push(K[i][0]);
      xs.push(K[i][1]);
    }
  ys.sort((a, b) => a - b);
  xs.sort((a, b) => a - b);
  // uç değerler (ör. 0,0'da kalmış tek nokta) hücre boyunu bozmasın
  const q = (v, t) => v[Math.floor((v.length - 1) * t)] || 0,
    gen = Math.max(q(ys, 0.98) - q(ys, 0.02), q(xs, 0.98) - q(xs, 0.02));
  const h = (IDX.h = (gen / Math.ceil(Math.sqrt(K.length || 1))) * 2 || 1);
  IDX.y0 = q(ys, 0.02);
  IDX.x0 = q(xs, 0.02);
  IDX.hucre = new Map();
  IDX.buyuk = [];
  K.forEach(([a, b, c, d], n) => {
    const i0 = Math.floor((a - IDX.y0) / h),
      j0 = Math.floor((b - IDX.x0) / h),
      i1 = Math.floor((c - IDX.y0) / h),
      j1 = Math.floor((d - IDX.x0) / h);
    if (!((i1 - i0 + 1) * (j1 - j0 + 1) <= 64)) {
      IDX.buyuk.push(n);
      return;
    }
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const k = i * 1e8 + j,
          l = IDX.hucre.get(k);
        l ? l.push(n) : IDX.hucre.set(k, [n]);
      }
  });
  IDX.kirli = false;
  IDX.kaynak = D.e;
  IDX.adet = D.e.length;
}
// İmlecin 12 piksel yakınındaki objeler (D.e sırasıyla)
function yakindakiler(a, b) {
  const [y, x] = U(a, b),
    t = (12 * (typeof dokunmaPay == 'number' ? dokunmaPay : 1)) / view.k;
  const uyar = (e) => {
    const [y1, x1, y2, x2] = sinirKutu(e);
    return y2 >= y - t && y1 <= y + t && x2 >= x - t && x1 <= x + t;
  };
  if (IDX.kirli || IDX.kaynak !== D.e || IDX.adet !== D.e.length) indeksKur();
  const h = IDX.h,
    i0 = Math.floor((y - t - IDX.y0) / h),
    i1 = Math.floor((y + t - IDX.y0) / h),
    j0 = Math.floor((x - t - IDX.x0) / h),
    j1 = Math.floor((x + t - IDX.x0) / h);
  // çok uzaklaşıldığında hücre gezmek düz taramadan pahalıdır
  if (!((i1 - i0 + 1) * (j1 - j0 + 1) <= 2500)) return D.e.filter(uyar);
  const s = new Set(IDX.buyuk);
  for (let i = i0; i <= i1; i++)
    for (let j = j0; j <= j1; j++) for (const n of IDX.hucre.get(i * 1e8 + j) || []) s.add(n);
  return [...s]
    .sort((m, n) => m - n)
    .map((n) => D.e[n])
    .filter(uyar);
}
