// İki kenar arasında yuvarlatma ve pah
Object.assign(TOOLS, {
  YV: ['Yuvarlat (2 çizgi)', 'Kalacak tarafından birinci, sonra ikinci çizgiyi tıklayın'],
  PH: ['Pah kır', 'Kalacak tarafından birinci, sonra ikinci çizgiyi tıklayın'],
});
Object.assign(KISA, { yv: 'YV', ph: 'PH' });
// s: {e: obje, i: kenar no, p: tıklanan nokta}. d: yarıçap ya da [pah1, pah2]. Yeni obje listesi veya hata metni döner
function kose2(s1, s2, d, yuvarlak) {
  const uc = (s) => [s.i, (s.i + 1) % s.e.p.length],
    [a, b] = uc(s1).map((j) => s1.e.p[j]),
    [c, f] = uc(s2).map((j) => s2.e.p[j]);
  if (s1.e === s2.e && s1.i == s2.i) return 'İki farklı kenar seçin';
  let X;
  try {
    X = kes(a, b, c, f);
  } catch {
    return 'Kenarlar paralel';
  }
  const kol = (s) => {
    const [m, n] = uc(s),
      A = s.e.p[m],
      B = s.e.p[n],
      L = dist(A, B),
      h = near([A, B], s.p),
      P = lerp(A, B, h.t);
    let u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
    if ((P[0] - X[0]) * u[0] + (P[1] - X[1]) * u[1] < 0) u = [-u[0], -u[1]];
    const iz = (p) => (p[0] - X[0]) * u[0] + (p[1] - X[1]) * u[1],
      [kal, git_] = iz(A) > iz(B) ? [m, n] : [n, m],
      K = s.e.p[kal],
      G = s.e.p[git_];
    return {
      u,
      git: git_,
      boy: iz(K),
      T: (t) => {
        const r = (t - iz(G)) / (iz(K) - iz(G));
        return [X[0] + u[0] * t, X[1] + u[1] * t, (G[2] || 0) + ((K[2] || 0) - (G[2] || 0)) * r];
      },
    };
  };
  const k1 = kol(s1),
    k2 = kol(s2),
    aci = Math.acos(Math.max(-1, Math.min(1, k1.u[0] * k2.u[0] + k1.u[1] * k2.u[1])));
  const t = yuvarlak ? [d / Math.tan(aci / 2), d / Math.tan(aci / 2)] : d;
  if (!(t[0] >= 0 && t[1] >= 0)) return 'Değer negatif olamaz';
  if (t[0] >= k1.boy - 1e-6 || t[1] >= k2.boy - 1e-6) return 'Değer bu kenarlar için çok büyük';
  const T1 = k1.T(t[0]),
    T2 = k2.T(t[1]);
  let yay = null;
  if (yuvarlak && d > 0) {
    const bx = k1.u[0] + k2.u[0],
      by = k1.u[1] + k2.u[1],
      m = d / Math.sin(aci / 2) / Math.hypot(bx, by),
      O = [X[0] + bx * m, X[1] + by * m, T1[2]],
      ac = (p) => norm(Math.atan2(p[1] - O[1], p[0] - O[0]));
    let a0 = ac(T1),
      a1 = ac(T2);
    if (norm(a1 - a0) > Math.PI) [a0, a1] = [a1, a0];
    yay = { t: 'A', layer: s1.e.layer, p: [O], r: d, a0, a1 };
  }
  if (s1.e === s2.e) {
    const e = s1.e,
      n = e.p.length,
      u1 = uc(s1),
      ortak = uc(s2).find((j) => u1.includes(j));
    if (ortak === undefined || k1.git != ortak || k2.git != ortak)
      return 'Aynı objede yan yana iki kenar seçin';
    let ara = dist(T1, T2) < 0.001 ? [T1] : [T1, T2];
    if (yay) {
      const tam = norm(yay.a1 - yay.a0);
      ara = Array.from({ length: 17 }, (_, j) => {
        const g = yay.a0 + (tam * j) / 16;
        return [yay.p[0][0] + d * Math.cos(g), yay.p[0][1] + d * Math.sin(g), T1[2]];
      });
      if (dist(ara[0], T1) > dist(ara[16], T1)) ara.reverse();
    }
    // s1 köşeden önceki kenar değilse sırayı çevir
    if ((s1.i + 1) % n != ortak) ara.reverse();
    const p = [...e.p];
    p.splice(ortak, 1, ...ara);
    return [{ ...e, p }];
  }
  const yeni = (s, k, T) => {
    const n = s.e.p.length;
    if (s.e.closed || (k.git != 0 && k.git != n - 1)) return null;
    const p = [...s.e.p];
    p[k.git] = T;
    return { ...s.e, p };
  };
  const e1 = yeni(s1, k1, T1),
    e2 = yeni(s2, k2, T2);
  if (!e1 || !e2) return 'Açık çizgilerin uç kenarlarını seçin';
  return [
    e1,
    e2,
    ...(yay
      ? [yay]
      : !yuvarlak && dist(T1, T2) > 0.001
        ? [{ t: 'L', layer: s1.e.layer, p: [T1, T2] }]
        : []),
  ];
}
{
  let ilk = null;
  const son = { YV: ['5'], PH: ['5', '5'] },
    onceki = cv.onpointerdown;
  cv.onpointerdown = async (v) => {
    if (!['YV', 'PH'].includes(tool) || v.button != 0) return onceki(v);
    const a = v.offsetX,
      b = v.offsetY,
      e = hit(a, b),
      ipucu = (t) => ($('#hint').textContent = t);
    if (!e || e.t != 'L') return ipucu('Bir çizgi veya alan kenarı tıklayın');
    const p = U(a, b),
      s = { e, p, i: near(verts(e), p).i, arac: pts, t: tool };
    if (!ilk || ilk.arac !== pts || !D.e.includes(ilk.e)) {
      ilk = s;
      sel = new Set([e]);
      draw();
      return ipucu('Şimdi ikinci kenarı tıklayın');
    }
    const s1 = ilk,
      t = tool;
    ilk = null;
    const bekle = form(
      TOOLS[t][0],
      t == 'YV'
        ? ['Yarıçap (m), 0: köşede birleştir']
        : ['1. kenardan pah (m)', '2. kenardan pah (m)'],
    );
    dlg.querySelectorAll('input').forEach((x, j) => (x.value = son[t][j]));
    const g = await bekle;
    sel.clear();
    draw();
    if (!g) return ipucu(TOOLS[t][1]);
    const d = g.map(sayi);
    if (!d.every(isFinite)) return ipucu('Sayı okunamadı');
    const r = kose2(s1, s, t == 'YV' ? d[0] : d, t == 'YV');
    if (typeof r == 'string') return ipucu(r);
    son[t] = g;
    mark();
    const eski = new Set([s1.e, s.e]),
      yer = D.e.indexOf(s1.e);
    D.e = D.e.filter((x) => !eski.has(x));
    D.e.splice(yer, 0, ...r);
    refresh();
    ipucu(TOOLS[t][1]);
  };
  for (const t of ['YV', 'PH']) komutEkle('Düzenle', TOOLS[t][0], t, 'Düzenle', 'Köşe');
}
