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
// bütün halkalar dış sınırın içinde, sınıra ve birbirine değmiyor
const delikUygun = (dis, halka) =>
  halka.every((h) => h.every((q) => halkaIcinde(q, dis)) && !ayniKesisir(h, dis)) &&
  !halka.some((h, i) => halka.some((k, j) => i != j && (ayniKesisir(h, k) || halkaIcinde(h[0], k))));
function delikAc() {
  const secilen = [...sel];
  if (secilen.length < 2 || secilen.some((e) => !(e.t == 'L' && e.closed) && !(e.t == 'E' && !elipsYayi(e))))
    return bildir('Dış alanı ve içindeki kapalı alanları birlikte seçin.');
  // delikli alan çokgen olarak tutulur: elips, 1 mm sapmalı kapalı alana çevrilir (doğrulama geçerse)
  const asil = new Map(
    secilen.map((e) => {
      if (e.t != 'E') return [e, e];
      const { rx, ry, rot, ...ortak } = e;
      return [{ ...ortak, t: 'L', closed: true, p: elipsNoktalari(e) }, e];
    }),
  );
  const s = [...asil.keys()].sort((a, b) => area(b.p) - area(a.p));
  const [dis, ...ic] = s;
  if (s.some((e) => layer(e.layer).kilit)) return bildir('Kilitli tabakada işlem yapılamaz.');
  if (ic.some((e) => e.delik?.length || e.oz?.parsel))
    return bildir('Delik olacak alanın kendi deliği veya parsel bilgisi olmamalı.');
  const yeni = ic.map((e) => e.p),
    tum = [...(dis.delik || []), ...yeni];
  if (!delikUygun(dis.p, tum)) return bildir('İç alanlar dış sınırın tamamen içinde olmalı; birbirine ve sınıra değmemeli.');
  mark();
  dis.delik = tum;
  const atilan = new Set(ic.map((e) => asil.get(e)));
  D.e = D.e.map((e) => (e == asil.get(dis) ? dis : e)).filter((e) => !atilan.has(e));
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

// --- DXF'ten delikli alanı geri alma: yalnız bu programın XDATA ile işaretlediği halkalar birleşir.
// İç içe duran ama işaretsiz alanlar (ör. parsel içinde bina) olduğu gibi kalır. ---
// readDxf sonunda, bas: okumadan önceki nesne sayısı
function delikHalkalariBirlestir(bas) {
  const isaretli = D.e.slice(bas).filter((e) => e.halka),
    takilan = new Set();
  for (const dis of isaretli.filter((e) => e.halka[1] == 0)) {
    // başka programda kopyalanmış olabilir: yalnız bu dış sınırın içine uyan halkalar alınır
    for (const h of isaretli) {
      if (h.halka[0] != dis.halka[0] || !h.halka[1] || takilan.has(h) || h.layer != dis.layer) continue;
      if (!delikUygun(dis.p, [...(dis.delik || []), h.p])) continue;
      (dis.delik ||= []).push(h.p);
      takilan.add(h);
    }
  }
  for (const e of isaretli) delete e.halka;
  D.e = D.e.filter((e) => !takilan.has(e));
}
