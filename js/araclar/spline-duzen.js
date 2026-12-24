// VM-02 spline buda/uzat: eğri, şeklini aynen veren NURBS'e çevrilip kesilir ya da uzatılır.
// İç gösterim: { d: derece, k: knot'lar, P: ağırlıklı kontrol noktaları [y*w, x*w, z*w, w] }

// merkezcil Catmull-Rom (splineNoktalari) parçaları birebir Bezier eğrisidir
function nurbsHali(e) {
  const h = (q, w = 1) => [q[0] * w, q[1] * w, (q[2] || 0) * w, w];
  if (e.nurbs) {
    const { d, k, w } = e.nurbs;
    return { d, k: [...k], P: e.p.map((q, i) => h(q, w[i] ?? 1)) };
  }
  let p = e.p.filter((q, i) => !i || dist(q, e.p[i - 1]) > 0.001);
  if (e.closed && p.length > 1 && dist(p[0], p.at(-1)) <= 0.001) p = p.slice(0, -1);
  const n = p.length;
  if (n < 3) return { d: 1, k: [0, 0, 1, 1], P: [h(p[0]), h(p.at(-1))] };
  const uzat = (a, b) => [0, 1, 2].map((i) => 2 * (a[i] || 0) - (b[i] || 0)),
    Q = e.closed ? [p[n - 1], ...p, p[0], p[1]] : [uzat(p[0], p[1]), ...p, uzat(p[n - 1], p[n - 2])],
    adet = e.closed ? n : n - 1,
    P = [h(p[0])],
    k = [0, 0, 0, 0];
  for (let s = 1; s <= adet; s++) {
    const [a, b, c, d] = Q.slice(s - 1, s + 3),
      t1 = Math.sqrt(dist(a, b)),
      t2 = Math.sqrt(dist(b, c)),
      t3 = Math.sqrt(dist(c, d)),
      orta = [0, 1, 2].map((i) => {
        const [A, B, C, D_] = [a, b, c, d].map((q) => q[i] || 0),
          m1 = (B - A) / t1 - (C - A) / (t1 + t2) + (C - B) / t2,
          m2 = (C - B) / t2 - (D_ - B) / (t2 + t3) + (D_ - C) / t3;
        return [B + (m1 * t2) / 3, C - (m2 * t2) / 3];
      });
    P.push(h(orta.map((v) => v[0])), h(orta.map((v) => v[1])), h(c));
    if (s < adet) k.push(s, s, s);
  }
  k.push(adet, adet, adet, adet);
  return { d: 3, k, P };
}
const nurbsAralik = (n) => [n.k[n.d], n.k[n.P.length]];
function nurbsNokta({ d, k, P }, u) {
  let i = d;
  while (i < P.length - 1 && u >= k[i + 1]) i++;
  const q = P.slice(i - d, i + 1);
  for (let l = 1; l <= d; l++)
    for (let j = d; j >= l; j--) {
      const a = k[i - d + j],
        b = k[i + j - l + 1],
        t = b > a ? (u - a) / (b - a) : 0;
      q[j] = q[j].map((v, z) => q[j - 1][z] * (1 - t) + v * t);
    }
  return [0, 1, 2].map((z) => q[d][z] / q[d][3]);
}
// knot aralığı başına 'sik' örnek: parametreler ve noktalar
function nurbsOrnek(n, sik = 128) {
  const [a, b] = nurbsAralik(n),
    dugum = [...new Set(n.k.filter((v) => v >= a && v <= b))],
    u = [a];
  for (let i = 1; i < dugum.length; i++)
    for (let j = 1; j <= sik; j++) u.push(dugum[i - 1] + ((dugum[i] - dugum[i - 1]) * j) / sik);
  return { u, q: u.map((t) => nurbsNokta(n, t)) };
}
// u knot'unu katlılığı derece olana dek ekler (Boehm); eğri değişmez
function nurbsKnot(n, u) {
  const d = n.d;
  for (;;) {
    const s = n.k.filter((v) => v == u).length;
    if (s >= d) return;
    let r = 0;
    while (r + 1 < n.k.length && n.k[r + 1] <= u) r++;
    const yeni = [];
    for (let i = r - d + 1; i <= r - s; i++) {
      const t = (u - n.k[i]) / (n.k[i + d] - n.k[i]);
      yeni.push(n.P[i].map((v, z) => n.P[i - 1][z] * (1 - t) + v * t));
    }
    n.P = [...n.P.slice(0, r - d + 1), ...yeni, ...n.P.slice(r - s)];
    n.k.splice(r + 1, 0, u);
  }
}
// eğrinin [a, b] parametreleri arasındaki parçası (uçları sabitlenmiş)
function nurbsParca(n, a, b) {
  const m = { d: n.d, k: [...n.k], P: n.P },
    d = n.d;
  nurbsKnot(m, a);
  nurbsKnot(m, b);
  let r = 0;
  while (r + 1 < m.k.length && m.k[r + 1] <= a) r++;
  const k = [...Array(d + 1).fill(a), ...m.k.filter((v) => v > a && v < b), ...Array(d + 1).fill(b)];
  return { d, k, P: m.P.slice(r - d, r - d + k.length - d - 1) };
}
// A'nın sonu ile B'nin başı aynı nokta (kapalı eğri); ağırlıklar eşitlenip tek eğri yapılır
function nurbsEkle(A, B) {
  const o = A.P.at(-1)[3] / B.P[0][3],
    kay = A.k.at(-1) - B.k[0];
  return {
    d: A.d,
    k: [...A.k.slice(0, -1), ...B.k.slice(A.d + 1).map((v) => v + kay)],
    P: [...A.P, ...B.P.slice(1).map((q) => q.map((v) => v * o))],
  };
}
const nurbsTers = (n) => ({ d: n.d, k: n.k.map((v) => -v).reverse(), P: [...n.P].reverse() });
function nurbsNesne(e, n) {
  const w = n.P.map((q) => q[3]),
    s = {
      ...e,
      p: n.P.map((q) => [q[0] / q[3], q[1] / q[3], q[2] / q[3]]),
      nurbs: { d: n.d, k: n.k, w: w.every((v) => Math.abs(v - 1) < 1e-12) ? [] : w },
    };
  delete s.closed;
  delete s.tarama;
  return s;
}
// eğrinin sınır objelerini kestiği parametreler; kiriş üzerindeki kaba değer daraltılarak inceltilir
function splineKesim(n, sinirlar) {
  const { u, q } = nurbsOrnek(n),
    out = [];
  for (const o of sinirlar)
    for (let i = 1; i < q.length; i++)
      for (const t of cross(q[i - 1], q[i], o)) {
        if (t < -1e-9 || t > 1 + 1e-9) continue;
        let a = u[i - 1],
          b = u[i],
          son = a + (b - a) * Math.max(0, Math.min(1, t));
        for (let tur = 0; tur < 6; tur++) {
          let bulundu = false;
          for (let j = 0; j < 8 && !bulundu; j++) {
            const x = a + ((b - a) * j) / 8,
              y = a + ((b - a) * (j + 1)) / 8,
              v = cross(nurbsNokta(n, x), nurbsNokta(n, y), o).find((v) => v >= -1e-9 && v <= 1 + 1e-9);
            if (v === undefined) continue;
            son = x + (y - x) * Math.max(0, Math.min(1, v));
            [a, b] = [x, y];
            bulundu = true;
          }
          if (!bulundu) break;
        }
        // var olan knot'a çok yakınsa ona oturt
        out.push(n.k.find((v) => Math.abs(v - son) < 1e-7) ?? son);
      }
  return out.sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-6);
}
// tıklanan noktaya en yakın parametre
function splineParametre(n, p) {
  const { u, q } = nurbsOrnek(n),
    h = near(q, p);
  return u[h.i] + (u[h.i + 1] - u[h.i]) * h.t;
}

// --- Sınır olarak spline ---
turKaydet('SP', { sinir: (e) => ({ t: 'L', p: nurbsOrnek(nurbsHali(e)).q }) });

function splineBuda(e, p, digerleri) {
  const n = nurbsHali(e),
    [bas, son] = nurbsAralik(n),
    c = splineParametre(n, p);
  let k = splineKesim(n, digerleri);
  const parca = (a, b) => nurbsParca(n, a, b);
  if (e.closed) {
    k = k.filter((v) => v < son - 1e-6);
    if (k.length < 2) return 'Eğriyi en az iki yerden kesen obje gerekli';
    const lo = k.filter((v) => v < c).at(-1),
      hi = k.find((v) => v > c);
    if (lo === undefined || hi === undefined) return [nurbsNesne(e, parca(k[0], k.at(-1)))];
    let yeni;
    if (hi >= son - 1e-6) yeni = parca(bas, lo);
    else if (lo <= bas + 1e-6) yeni = parca(hi, son);
    else yeni = nurbsEkle(parca(hi, son), parca(bas, lo));
    return [nurbsNesne(e, yeni)];
  }
  k = k.filter((v) => v > bas + 1e-6 && v < son - 1e-6);
  const lo = k.filter((v) => v < c).at(-1),
    hi = k.find((v) => v > c);
  if (lo === undefined && hi === undefined) return 'Bu parçayı kesen obje yok';
  return [
    ...(lo === undefined ? [] : [nurbsNesne(e, parca(bas, lo))]),
    ...(hi === undefined ? [] : [nurbsNesne(e, parca(hi, son))]),
  ];
}

// uzatma: uçtaki teğet doğrultusunda düz parça eklenir
function splineUzat(e, p, digerleri) {
  if (e.closed) return 'Kapalı spline uzatılamaz';
  let n = nurbsHali(e);
  const [a, b] = nurbsAralik(n),
    basta = splineParametre(n, p) < (a + b) / 2;
  n = nurbsParca(n, a, b);
  if (basta) n = nurbsTers(n);
  const P = n.P.map((q) => [q[0] / q[3], q[1] / q[3], q[2] / q[3]]),
    uc = P.at(-1),
    onceki = P.findLast((q) => dist(q, uc) > 0.001);
  if (!onceki) return 'Eğrinin uç doğrultusu belirlenemedi';
  let en = 1 / 0;
  for (const o of digerleri) for (const t of cross(onceki, uc, o)) if (t > 1 + 1e-6 && t < en) en = t;
  if (!isFinite(en)) return 'Bu yönde uzatılacak sınır yok';
  const hedef = lerp(onceki, uc, en),
    w = n.P.at(-1)[3],
    bitis = n.k.at(-1) + 1;
  for (let j = 1; j <= n.d; j++) {
    const q = lerp(uc, hedef, j / n.d);
    n.P.push([q[0] * w, q[1] * w, uc[2] * w, w]);
  }
  n.k = [...n.k.slice(0, -1), ...Array(n.d + 1).fill(bitis)];
  if (basta) n = nurbsTers(n);
  return [nurbsNesne(e, n)];
}
turKaydet('SP', { buda: splineBuda, uzat: splineUzat });
