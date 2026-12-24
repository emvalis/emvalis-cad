// VM-02 tarama: e.tarama = { desen, ara (m), aci (derece) }; çizgiler her seferinde sınırdan üretilir
function taramaCizgileri(e) {
  const t = e.tarama;
  if (!t || elipsYayi(e)) return [];
  if (e.t == 'E') e = { ...e, t: 'L', closed: true, p: elipsNoktalari(e) };
  if (e.t == 'SP' && e.closed) e = { ...e, t: 'L', p: splineEgri(e).slice(0, -1) };
  if (!e.closed) return [];
  const out = [];
  for (const aci of t.desen == 'çapraz' ? [t.aci, t.aci + 90] : [t.aci]) {
    const a = (aci * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a),
      o = e.p[0],
      yerel = halkalar(e).map((h) => h.map((p) => [(p[0] - o[0]) * c + (p[1] - o[1]) * s, (p[1] - o[1]) * c - (p[0] - o[0]) * s])),
      v = yerel[0].map((p) => p[1]),
      alt = v.reduce((m, y) => Math.min(m, y)),
      ust = v.reduce((m, y) => Math.max(m, y));
    // çok sık tarama programı kilitlemesin
    if ((ust - alt) / t.ara > 2000) return [];
    const geri = (x, y) => [o[0] + x * c - y * s, o[1] + x * s + y * c, o[2] || 0];
    for (let y = (Math.floor(alt / t.ara) + 0.5) * t.ara; y < ust; y += t.ara) {
      const x = [];
      for (const h of yerel)
        h.forEach((p, i) => {
          const q = h[(i + 1) % h.length];
          if (p[1] > y != q[1] > y) x.push(p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]));
        });
      x.sort((m, n) => m - n);
      for (let i = 1; i < x.length; i += 2) out.push([geri(x[i - 1], y), geri(x[i], y)]);
    }
  }
  return out;
}
const taramaObjeleri = (e) =>
  taramaCizgileri(e).map((p) => ({ t: 'L', layer: e.layer, renk: e.renk, p }));
async function tara() {
  const s = [...sel].filter((e) => ((e.t == 'E' && !elipsYayi(e)) || ((e.t == 'L' || e.t == 'SP') && e.closed)) && !layer(e.layer).kilit);
  if (!s.length) return bildir('Önce kapalı bir alan seçin.');
  const v = await form('Tarama', [
    { ad: 'Desen', secenek: ['çizgi', 'çapraz'] },
    { ad: 'Çizgi aralığı (m)', deger: 2 },
    { ad: 'Açı (derece)', deger: 45 },
  ]);
  if (!v) return;
  const t = { desen: v[0], ara: num_(v[1]), aci: num_(v[2]) };
  if (!(t.ara > 0) || !Number.isFinite(t.aci)) return bildir('Aralık sıfırdan büyük olmalı.');
  if (s.some((e) => !taramaCizgileri({ ...e, tarama: t }).length))
    return bildir('Bu aralıkla tarama üretilemedi (çok sık veya alandan geniş).');
  mark();
  for (const e of s) e.tarama = { ...t };
  refresh();
}
function taramaSil() {
  const s = [...sel].filter((e) => e.tarama && !layer(e.layer).kilit);
  if (!s.length) return bildir('Önce taralı bir alan seçin.');
  mark();
  for (const e of s) delete e.tarama;
  refresh();
}
komutEkle('Objeler', 'Tara', tara, 'Giriş', 'Çizim');
komutEkle('Objeler', 'Taramayı sil', taramaSil, 'Giriş', 'Çizim');
