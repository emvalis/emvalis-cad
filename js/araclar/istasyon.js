// HS-01 serbest istasyon: ölçüler yerel sisteme çevrilip ölçeksiz benzerlik dönüşümüyle oturtulur
// olculer: [{ Y, X, aci (grad, saat yönünde), s (yatay mesafe, m) }]
function serbestIstasyon(olculer) {
  const n = olculer.length;
  if (n < 2) return null;
  const l = olculer.map((o) => [o.s * Math.sin((o.aci * Math.PI) / 200), o.s * Math.cos((o.aci * Math.PI) / 200)]),
    ort = (d, k) => d.reduce((t, v) => t + v[k], 0) / n,
    T = olculer.map((o) => [o.Y, o.X]),
    lm = [ort(l, 0), ort(l, 1)],
    Tm = [ort(T, 0), ort(T, 1)];
  let A = 0,
    B = 0,
    kare = 0;
  for (let i = 0; i < n; i++) {
    const a = l[i][0] - lm[0],
      b = l[i][1] - lm[1],
      y = T[i][0] - Tm[0],
      x = T[i][1] - Tm[1];
    A += a * y + b * x;
    B += b * y - a * x;
    kare += a * a + b * b;
  }
  if (!(kare > 1e-9)) return null;
  const t = Math.atan2(B, A),
    don = ([e, k]) => [e * Math.cos(t) + k * Math.sin(t), -e * Math.sin(t) + k * Math.cos(t)],
    m = don(lm),
    Y = Tm[0] - m[0],
    X = Tm[1] - m[1],
    artik = l.map((q, i) => {
      const d = don(q);
      return [T[i][0] - Y - d[0], T[i][1] - X - d[1]];
    });
  return {
    Y,
    X,
    yon: (((t * 200) / Math.PI) % 400 + 400) % 400,
    olcek: Math.hypot(A, B) / kare,
    artik,
    m0: Math.sqrt(artik.reduce((s, v) => s + v[0] ** 2 + v[1] ** 2, 0) / (2 * n - 3)),
  };
}
async function serbestIstasyonKomutu() {
  const v = await form('Serbest istasyon (her satır: Y  X  yatay açı[grad]  yatay mesafe[m])', [{ ad: 'Ölçüler', deger: '', cok: true }]);
  if (!v) return;
  const satirlar = v[0].split('\n').map((s) => s.trim()).filter(Boolean),
    olculer = satirlar.map((s) => {
      const [Y, X, aci, m] = s.split(/[;\s]+/).map((a) => parseFloat(a.replace(',', '.')));
      return { Y, X, aci, s: m };
    });
  if (olculer.some((o) => ![o.Y, o.X, o.aci, o.s].every(Number.isFinite) || o.s <= 0))
    return bildir('Her satırda dört sayı olmalı: Y X açı mesafe.');
  const r = serbestIstasyon(olculer);
  if (!r) return bildir('En az iki farklı bilinen nokta gerekir.');
  mark();
  D.e.push({ t: 'P', layer: cur, p: [[r.Y, r.X, 0]], name: 'IST' });
  refresh();
  bildir(
    `Durulan nokta\nY = ${r.Y.toFixed(3)}\nX = ${r.X.toFixed(3)}\nYöneltme = ${r.yon.toFixed(4)}g\nÖlçek = ${r.olcek.toFixed(6)}\nm0 = ±${r.m0.toFixed(3)} m\n\nArtıklar (vY, vX, m):\n` +
      r.artik.map((a, i) => `${i + 1}: ${a[0].toFixed(3)}  ${a[1].toFixed(3)}`).join('\n'),
  );
}
komutEkle('Objeler', 'Serbest istasyon', serbestIstasyonKomutu, 'Giriş', 'Düzenleme');
