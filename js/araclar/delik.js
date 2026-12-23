// VM-02 delikli alan: e.p dış sınır, e.delik iç halkaların listesi
function ayniKesisir(A, B) {
  const yon = (a, b, c) => {
    const v = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    return Math.abs(v) <= 0.001 * dist(a, b) ? 0 : Math.sign(v);
  };
  const ustunde = (a, b, c) => yon(a, b, c) == 0 && dist(a, c) + dist(c, b) - dist(a, b) < 0.001;
  return A.some((a, i) => {
    const b = A[(i + 1) % A.length];
    return B.some((c, j) => {
      const d = B[(j + 1) % B.length];
      return (yon(a, b, c) * yon(a, b, d) < 0 && yon(c, d, a) * yon(c, d, b) < 0) ||
        ustunde(a, b, c) || ustunde(c, d, a);
    });
  });
}
function delikAc() {
  const s = [...sel];
  if (s.length < 2 || s.some((e) => e.t != 'L' || !e.closed))
    return bildir('Dış alanı ve içindeki kapalı alanları birlikte seçin.');
  s.sort((a, b) => area(b.p) - area(a.p));
  const [dis, ...ic] = s;
  if (s.some((e) => layer(e.layer).kilit)) return bildir('Kilitli tabakada işlem yapılamaz.');
  if (ic.some((e) => e.delik?.length || e.oz?.parsel))
    return bildir('Delik olacak alanın kendi deliği veya parsel bilgisi olmamalı.');
  const yeni = ic.map((e) => e.p),
    tum = [...(dis.delik || []), ...yeni];
  const hatali =
    yeni.some((h) => !h.every((q) => halkaIcinde(q, dis.p)) || ayniKesisir(h, dis.p)) ||
    tum.some((h, i) => tum.some((k, j) => i != j && (ayniKesisir(h, k) || halkaIcinde(h[0], k))));
  if (hatali) return bildir('İç alanlar dış sınırın tamamen içinde olmalı; birbirine ve sınıra değmemeli.');
  mark();
  dis.delik = tum;
  D.e = D.e.filter((e) => !ic.includes(e));
  sel = new Set([dis]);
  refresh();
}
function delikAyir() {
  const s = [...sel].filter((e) => e.delik?.length && !layer(e.layer).kilit);
  if (!s.length) return bildir('Önce delikli bir alan seçin.');
  mark();
  for (const e of s) {
    for (const h of e.delik) D.e.push({ t: 'L', closed: true, layer: e.layer, p: h });
    delete e.delik;
  }
  refresh();
}
komutEkle('Objeler', 'Delik aç', delikAc, 'Giriş', 'Çizim');
komutEkle('Objeler', 'Delikleri ayır', delikAyir, 'Giriş', 'Çizim');
