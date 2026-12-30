// Geriden kestirme, sabit noktadan ifraz, dayalı poligon, nivelman
const fark = (a) => (((a % 400) + 600) % 400) - 200;
function geriden(P, r) {
  const sag = (p, o) => P.map((q, i) => fark(semt(p, q) - o - r[i]));
  const cx = (P[0][0] + P[1][0] + P[2][0]) / 3,
    cy = (P[0][1] + P[1][1] + P[2][1]) / 3,
    L = Math.max(dist(P[0], P[1]), dist(P[1], P[2]), dist(P[0], P[2]));
  for (const i of [0, 0.3, -0.3, 0.8, -0.8, 2, -2])
    for (const j of [0, 0.3, -0.3, 0.8, -0.8, 2, -2]) {
      let p = [cx + i * L, cy + j * L, 0],
        o = fark(semt(p, P[0]) - r[0]);
      for (let n = 0; n < 40; n++) {
        const f = sag(p, o),
          h = 1e-3,
          J = [sag([p[0] + h, p[1]], o), sag([p[0], p[1] + h], o), sag(p, o + h)].map((v) =>
            v.map((x, k) => fark(x - f[k]) / h),
          );
        const det = (a, b, c) =>
            a[0] * (b[1] * c[2] - b[2] * c[1]) -
            b[0] * (a[1] * c[2] - a[2] * c[1]) +
            c[0] * (a[1] * b[2] - a[2] * b[1]),
          D0 = det(...J);
        if (Math.abs(D0) < 1e-12) break;
        const d = [0, 1, 2].map(
          (k) => det(...J.map((c, m) => (m == k ? f.map((x) => -x) : c))) / D0,
        );
        p = [p[0] + d[0], p[1] + d[1], 0];
        o += d[2];
        if (Math.hypot(d[0], d[1]) < 1e-5) {
          if (Math.max(...sag(p, o).map(Math.abs)) < 1e-5 && dist(p, [cx, cy]) < 50 * L) return p;
          break;
        }
      }
    }
  return null;
}
function sabitIfraz(P, S0, alan) {
  const n = P.length,
    i = near([...P, P[0]], S0).i,
    a = P[i],
    b = P[(i + 1) % n],
    t = ((S0[0] - a[0]) * (b[0] - a[0]) + (S0[1] - a[1]) * (b[1] - a[1])) / dist(a, b) ** 2,
    F = lerp(a, b, Math.max(0, Math.min(1, t)));
  const v = Array.from({ length: n }, (_, k) => P[(i + 1 + k) % n]),
    yon = Math.sign(isaretli(P));
  let top = 0;
  for (let k = 0; k + 1 < n; k++) {
    const u = yon * isaretli([F, v[k], v[k + 1]]);
    if (top < alan && top + u >= alan) {
      const Q = lerp(v[k], v[k + 1], (alan - top) / u),
        temiz = (z) => z.filter((p, j) => dist(p, z[(j + 1) % z.length]) > 0.001),
        A = temiz([F, ...v.slice(0, k + 1), Q]),
        B = temiz([F, Q, ...v.slice(k + 1)]);
      if (
        A.length < 3 ||
        B.length < 3 ||
        kendiniKesiyor(A) ||
        kendiniKesiyor(B) ||
        Math.abs(area(A) + area(B) - area(P)) > 0.01
      )
        return null;
      return { A, B, Q, F };
    }
    top += u;
  }
  return null;
}
const EK = {
  'Geriden kestirme': async () => {
    const v = await form('Geriden kestirme', [
      '1. nokta',
      '1. doğrultu okuması (grad)',
      '2. nokta',
      '2. doğrultu okuması (grad)',
      '3. nokta',
      '3. doğrultu okuması (grad)',
    ]);
    if (!v) return;
    const p = geriden(
      [0, 2, 4].map((i) => nokta(v[i])),
      [1, 3, 5].map((i) => num_(v[i])),
    );
    if (!p) throw 'Çözüm bulunamadı. Noktalar tehlikeli daireye yakın olabilir.';
    ekle(p);
  },
  'İfraz (sabit noktadan)': async () => {
    const e = [...sel][0];
    if (sel.size != 1 || e.t != 'L' || !e.closed) throw 'Önce tek bir kapalı alan seçin';
    const v = await form(`Sabit noktadan ifraz (${netAlan(e).toFixed(2)} m²)`, [
      'Sınır üzerindeki nokta',
      'Ayrılacak alan (m²)',
    ]);
    if (!v) return;
    const alan = num_(v[1]),
      S0 = nokta(v[0]);
    if (!(alan > 0 && alan < netAlan(e))) throw 'Alan, parsel alanından küçük olmalı';
    if (near(verts(e), S0).d > 0.05) throw 'Nokta parsel sınırı üzerinde değil';
    let q;
    if (e.delik) q = delikliSabitIfraz(e, S0, alan);
    else {
      const r = sabitIfraz(e.p, S0, alan);
      q = r && [{ p: r.A }, { p: r.B }];
    }
    if (!q) throw 'Bu noktadan düz bir hatla ayrılamıyor';
    mark();
    D.e.splice(D.e.indexOf(e), 1, ...q.map((x) => delikliParca(yeniParsel(e), x)));
    sel.clear();
    refresh();
    bildir(q.map((x, i) => `Parça ${i + 1}: ${netAlan(x).toFixed(2)} m²`).join('\n'));
  },
  'Dayalı poligon (açı dengeli)': async () => {
    const v = await form('Dayalı poligon', [
      'Başlangıç noktası',
      'Geriye bakılan nokta',
      'Kenarlar: açı mesafe; açı mesafe',
      'Son noktadaki açı (grad)',
      'Kapanış noktası',
      'İleri bakılan nokta',
    ]);
    if (!v) return;
    const A = nokta(v[0]),
      K = nokta(v[4]),
      s0 = semt(A, nokta(v[1])),
      L = v[2]
        .split(';')
        .filter((x) => x.trim())
        .map((x) => x.trim().split(/\s+/).map(num_));
    if (!L.length || L.some((k) => !(k[1] > 0))) throw 'Her kenar için açı ve mesafe yazın';
    const B = [...L.map((k) => k[0]), num_(v[3])];
    let s = s0;
    B.forEach((b, i) => (s += b + (i ? 200 : 0)));
    const fb = fark(semt(K, nokta(v[5])) - s),
      d = fb / B.length;
    let p = A,
      t = 0;
    s = s0;
    const N = L.map(([b, m], i) => {
        s += b + d + (i ? 200 : 0);
        p = git(p, s, m);
        t += m;
        return { p, t };
      }),
      fy = K[0] - p[0],
      fx = K[1] - p[1];
    const denetim = poligonDenetle({ fb, fy, fx, dY: p[0] - A[0], dX: p[1] - A[1], kenarlar: L.map((k) => k[1]) });
    cizelgeKaydet(
      'Dayalı poligon',
      ['Nokta', 'Açı (g)', 'Kenar (m)', 'Y', 'X'],
      N.map((q, i) => [i == N.length - 1 ? v[4] : `${i + 1}. nokta`, L[i][0].toFixed(4), L[i][1].toFixed(3), f3(q.p[0] + (fy * q.t) / t), f3(q.p[1] + (fx * q.t) / t)]),
      [`Son noktadaki açı: ${v[3]}g   fY=${f3(fy)}   fX=${f3(fx)}`, ...denetim],
    );
    if (
      !(await onay(
        `Açı kapanması: ${(fb * 10000).toFixed(0)} cc\nfY=${f3(fy)} m, fX=${f3(fx)} m\n\n${denetim.join('\n')}\n\nNoktalar eklensin mi?`,
      ))
    )
      return;
    mark();
    for (const q of N.slice(0, -1))
      D.e.push({
        t: 'P',
        layer: cur,
        name: 'P' + num++,
        p: [[q.p[0] + (fy * q.t) / t, q.p[1] + (fx * q.t) / t, q.p[2]]],
      });
    refresh();
    fit();
  },
  Nivelman: async () => {
    const v = await form('Geometrik nivelman', [
      'Başlangıç kotu (m)',
      'Okumalar: geri ileri; geri ileri',
      'Bitiş kotu (yoksa -)',
    ]);
    if (!v) return;
    const h0 = num_(v[0]),
      L = v[1]
        .split(';')
        .filter((x) => x.trim())
        .map((x) => x.trim().split(/\s+/).map(num_));
    if (!L.length || L.some((k) => k.length != 2))
      throw 'Her istasyon için geri ve ileri okuma yazın';
    const top = L.reduce((s, [g_, i]) => s + g_ - i, 0),
      w = v[2] == '-' ? 0 : num_(v[2]) - h0 - top;
    let h = h0;
    const t =
      `Kapanma: ${v[2] == '-' ? 'kontrol yok' : (w * 1000).toFixed(1) + ' mm (istasyonlara eşit dağıtıldı)'}\nBaşlangıç: ${f3(h0)}\n` +
      L.map(([g_, i], k) => {
        h += g_ - i + w / L.length;
        return `Nokta ${k + 1}: ${f3(h)}`;
      }).join('\n');
    let kot = h0;
    cizelgeKaydet(
      'Geometrik nivelman',
      ['Nokta', 'Geri', 'İleri', 'Düzeltme (mm)', 'Kot (m)'],
      L.map(([g_, i], k) => [k + 1, g_.toFixed(4), i.toFixed(4), ((w / L.length) * 1000).toFixed(1), f3((kot += g_ - i + w / L.length))]),
      [`Başlangıç kotu: ${f3(h0)}`, t.split('\n')[0]],
    );
    down('nivelman.txt', t);
    bildir(t);
  },
};
{
  const m = [...document.querySelectorAll('details')];
  for (const [n, f] of Object.entries(EK)) {
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => f().catch((x) => bildir(x));
    m.find(
      (d) => d.firstChild.textContent == (n.startsWith('İfraz') ? 'Parsel' : 'Hesap'),
    ).lastChild.append(b);
  }
}
