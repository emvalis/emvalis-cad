// VM-02 delikli alanı bir doğruyla kesme (ifraz ve yola terk) ve delikli tevhit

// halkalar = [dış sınır, ...delikler]; n·(p-o) <= c tarafında kalan parçaları [{p, delik}] döner.
// Hat bir deliğin içinden geçerse o delik parçanın dış sınırına katılır.
function delikliYari(halkalar, n, o, c) {
  const d = (p) => n[0] * (p[0] - o[0]) + n[1] * (p[1] - o[1]) - c;
  // hat tam bir köşeden geçmesin: gözle ve hesapla fark edilmeyecek kadar kaydırılır
  while (halkalar.some((h) => h.some((p) => Math.abs(d(p)) < 1e-7))) c -= 2e-7;
  const sonraki = new Map(), // parça sınırı: başlangıç noktası -> bitiş noktası
    kesim = [];
  halkalar.forEach((h, k) => {
    // dış sınır saat yönünün tersine, delikler saat yönünde: parça hep solda kalır
    const r = isaretli(h) > 0 == (k == 0) ? h : [...h].reverse();
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length],
        da = d(a),
        db = d(b);
      if (da < 0 && db < 0) sonraki.set(a, b);
      else if (da < 0 != db < 0) {
        const m = lerp(a, b, da / (da - db));
        sonraki.set(da < 0 ? a : m, da < 0 ? m : b);
        kesim.push(m);
      }
    });
  });
  // kesim hattında alanın içinde kalan aralıklar sırayla eşleşir
  const t = (p) => n[0] * p[1] - n[1] * p[0];
  kesim.sort((a, b) => t(a) - t(b));
  for (let i = 0; i + 1 < kesim.length; i += 2) sonraki.set(kesim[i], kesim[i + 1]);

  const dis = [],
    ic = [];
  while (sonraki.size) {
    let p = sonraki.keys().next().value;
    const h = [];
    while (sonraki.has(p)) {
      h.push(p);
      const q = sonraki.get(p);
      sonraki.delete(p);
      p = q;
    }
    const temiz = h.filter((v, i) => dist(v, h[(i + h.length - 1) % h.length]) > 1e-5);
    if (temiz.length > 2 && area(temiz) > 1e-4) (isaretli(temiz) > 0 ? dis : ic).push(temiz);
  }
  const ters = isaretli(halkalar[0]) < 0; // özgün dönüş yönü korunur
  return dis.map((p) => {
    const delik = ic.filter((h) => halkaIcinde(h[0], p)).map((h) => (ters ? [...h].reverse() : h));
    return { p: ters ? [...p].reverse() : p, ...(delik.length && { delik }) };
  });
}
const halkalari = (e) => [e.p, ...(e.delik || [])];
const yariAlan = (H, n, o, c) => delikliYari(H, n, o, c).reduce((t, q) => t + netAlan(q), 0);
// hattın iki yanında birer parça oluşuyorsa [yakın, uzak], değilse null
function delikliBol(e, n, o, c) {
  const a = delikliYari(halkalari(e), n, o, c),
    b = delikliYari(halkalari(e), [-n[0], -n[1]], o, -c);
  return a.length == 1 && b.length == 1 ? [a[0], b[0]] : null;
}
// parça, asıl nesnenin özelliklerini ve kendi halkalarını taşır
function delikliParca(e, q) {
  const y = { ...e, p: q.p };
  delete y.delik;
  if (q.delik) y.delik = q.delik;
  return y;
}

// i. kenara paralel hatla istenen net alanı ayırır
function delikliIfraz(e, i, alan) {
  const P = e.p,
    a = P[i],
    b = P[(i + 1) % P.length],
    l = dist(a, b),
    s = Math.sign(isaretli(P)),
    n = [(-(b[1] - a[1]) / l) * s, ((b[0] - a[0]) / l) * s],
    h = P.map((p) => n[0] * (p[0] - a[0]) + n[1] * (p[1] - a[1]));
  let lo = Math.min(...h),
    hi = Math.max(...h);
  for (let j = 0; j < 60; j++) {
    const m = (lo + hi) / 2;
    if (yariAlan(halkalari(e), n, a, m) >= alan) hi = m;
    else lo = m;
  }
  const r = delikliBol(e, n, a, hi);
  return r && Math.abs(netAlan(r[0]) - alan) < 0.05 ? r : null;
}

// k alanı h deliğini tam dolduruyor mu (sınırlar 2 mm içinde aynı)
function deligiDoldurur(k, h) {
  const ustunde = (A, B) => A.every((q) => near([...B, B[0]], q).d < 0.002);
  return ustunde(k, h) && ustunde(h, k) && Math.abs(area(k) - area(h)) < 0.1;
}
// Tevhit hazırlığı: deliği tam dolduran alanlar deliği kapatır; kalan delikler yeni alana taşınır
function tevhitDelikleri(s) {
  const delikler = s.flatMap((e) => (e.delik || []).map((h) => ({ h, sahip: e }))),
    dolduran = new Set();
  for (const k of s) {
    const i = delikler.findIndex((x) => x.sahip !== k && deligiDoldurur(k.p, x.h));
    if (i >= 0) {
      delikler.splice(i, 1);
      dolduran.add(k);
    }
  }
  return { govde: s.filter((e) => !dolduran.has(e)), delik: delikler.map((x) => x.h) };
}

// halkanın üçgen içinde kalan alanı (üçgen saat yönünün tersine)
function ucgendeAlan(halka, t) {
  let q = halka;
  for (let i = 0; i < 3 && q.length > 2; i++) q = kirp(q, (p) => taraf(t[i], t[(i + 1) % 3], p));
  return q.length > 2 ? area(q) : 0;
}
// Sınırdaki S0 noktasından çıkan hatla istenen net alanı ayırır: [istenen, kalan] veya null
function delikliSabitIfraz(e, S0, alan) {
  const P = e.p,
    n = P.length,
    i = near([...P, P[0]], S0).i,
    a = P[i],
    b = P[(i + 1) % n],
    s = ((S0[0] - a[0]) * (b[0] - a[0]) + (S0[1] - a[1]) * (b[1] - a[1])) / dist(a, b) ** 2,
    F = lerp(a, b, Math.max(0, Math.min(1, s))),
    v = Array.from({ length: n }, (_, k) => P[(i + 1 + k) % n]),
    yon = Math.sign(isaretli(P));
  // F, p, q yelpaze diliminin işaretli net alanı
  const dilim = (p, q) => {
    const u = yon * isaretli([F, p, q]);
    if (Math.abs(u) < 1e-9) return 0;
    const t = taraf(F, p, q) > 0 ? [F, p, q] : [F, q, p];
    return Math.sign(u) * (Math.abs(u) - e.delik.reduce((top, h) => top + ucgendeAlan(h, t), 0));
  };
  let top = 0;
  for (let k = 0; k + 1 < n; k++) {
    const u = dilim(v[k], v[k + 1]);
    if (top < alan && top + u >= alan) {
      let lo = 0,
        hi = 1;
      for (let j = 0; j < 50; j++) {
        const m = (lo + hi) / 2;
        if (top + dilim(v[k], lerp(v[k], v[k + 1], m)) >= alan) hi = m;
        else lo = m;
      }
      const Q = lerp(v[k], v[k + 1], hi),
        l = dist(F, Q);
      if (l < 0.001) return null;
      // istenen parça n·(p-F) <= 0 tarafında
      const nrm = [(yon * (F[1] - Q[1])) / l, (-yon * (F[0] - Q[0])) / l],
        r = delikliBol(e, nrm, F, 0);
      return r && Math.abs(netAlan(r[0]) - alan) < 0.05 ? r : null;
    }
    top += u;
  }
  return null;
}
