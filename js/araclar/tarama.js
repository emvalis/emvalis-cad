// VM-02 tarama: e.tarama = { desen, ara (m), aci (derece) }; çizgiler her seferinde sınırdan üretilir
// hazır semboller: merkeze göre, yarı boyu 1 olan çizgi parçaları [x1, y1, x2, y2]
const sekizgen = (r, y = 0) =>
  Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4,
      b = ((i + 1) * Math.PI) / 4;
    return [r * Math.cos(a), y + r * Math.sin(a), r * Math.cos(b), y + r * Math.sin(b)];
  });
const TARAMA_SEMBOL = {
  nokta: sekizgen(0.15),
  artı: [[-1, 0, 1, 0], [0, -1, 0, 1]],
  daire: sekizgen(1),
  çim: [[0, -0.5, 0, 0.8], [-0.3, -0.5, -0.8, 0.5], [0.3, -0.5, 0.8, 0.5]],
  bataklık: [[-1, -0.3, 1, -0.3], [0, -0.3, 0, 0.7], [-0.4, -0.3, -0.7, 0.4], [0.4, -0.3, 0.7, 0.4]],
  ağaç: [...sekizgen(0.7, 0.3), [0, -0.4, 0, -1]],
};
const TARAMA_DESEN = ['çizgi', 'çapraz', 'dolu', ...Object.keys(TARAMA_SEMBOL)];

// taranacak kapalı sınır (elips ve spline köşelere çevrilir), yoksa null
function taramaSiniri(e) {
  if (!e.tarama || elipsYayi(e)) return null;
  if (e.t == 'E') return { ...e, t: 'L', closed: true, p: elipsNoktalari(e) };
  if (e.t == 'SP' && e.closed) return { ...e, t: 'L', p: splineEgri(e).slice(0, -1) };
  return e.closed ? e : null;
}

// dolu tarama: alanı yatay kuşaklara bölüp dörtgenlere ayırır (delikler boş kalır)
function taramaDortgenleri(e) {
  const s = e.tarama?.desen == 'dolu' && taramaSiniri(e);
  if (!s) return [];
  const kenar = halkalar(s).flatMap((h) => h.map((p, i) => [p, h[(i + 1) % h.length]])),
    ys = [...new Set(kenar.map(([p]) => p[1]))].sort((a, b) => a - b),
    z = s.p[0][2] || 0,
    out = [];
  for (let i = 1; i < ys.length; i++) {
    const alt = ys[i - 1],
      ust = ys[i],
      orta = (alt + ust) / 2,
      x = (p, q, y) => p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]),
      kesen = kenar.filter(([p, q]) => p[1] > orta != q[1] > orta).sort((a, b) => x(...a, orta) - x(...b, orta));
    for (let k = 1; k < kesen.length; k += 2) {
      const sol = kesen[k - 1],
        sag = kesen[k];
      out.push([[x(...sol, alt), alt, z], [x(...sag, alt), alt, z], [x(...sag, ust), ust, z], [x(...sol, ust), ust, z]]);
    }
  }
  return out;
}

// desenli tarama: döndürülmüş ızgarada, alanın tamamen içine düşen semboller (semboller dik durur)
function taramaSembolleri(e, t) {
  const a = (t.aci * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    o = e.p[0],
    yerel = e.p.map((p) => [(p[0] - o[0]) * c + (p[1] - o[1]) * s, (p[1] - o[1]) * c - (p[0] - o[0]) * s]),
    [u0, v0, u1, v1] = yerel.reduce(([p, q, r, w], [u, v]) => [Math.min(p, u), Math.min(q, v), Math.max(r, u), Math.max(w, v)], [1 / 0, 1 / 0, -1 / 0, -1 / 0]);
  // çok sık desen programı kilitlemesin
  if (((u1 - u0) / t.ara) * ((v1 - v0) / t.ara) > 5000) return [];
  const yari = t.boy > 0 ? t.boy / 2 : t.ara * 0.2,
    sekil = TARAMA_SEMBOL[t.desen],
    halka = halkalar(e),
    icinde = (q) => halka.reduce((ic, h) => ic != halkaIcinde(q, h), false),
    out = [];
  for (let v = (Math.floor(v0 / t.ara) + 0.5) * t.ara; v < v1; v += t.ara)
    for (let u = (Math.floor(u0 / t.ara) + 0.5) * t.ara; u < u1; u += t.ara) {
      const m = [o[0] + u * c - v * s, o[1] + u * s + v * c],
        parca = sekil.map(([x1, y1, x2, y2]) => [
          [m[0] + x1 * yari, m[1] + y1 * yari, o[2] || 0],
          [m[0] + x2 * yari, m[1] + y2 * yari, o[2] || 0],
        ]);
      if (icinde(m) && parca.every((p) => p.every(icinde))) out.push(...parca);
    }
  return out;
}

function taramaCizgileri(e) {
  const t = e.tarama;
  e = taramaSiniri(e);
  if (!e || t.desen == 'dolu') return [];
  if (TARAMA_SEMBOL[t.desen]) return taramaSembolleri(e, t);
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
// ekrana tarama çizimi (objeler ve blok içi ortak); renk çağıranın ayarıdır
function taramaCiz(e) {
  g.save();
  g.lineWidth = 1;
  g.setLineDash([]);
  g.beginPath();
  for (const [a, b] of taramaCizgileri(e)) {
    g.moveTo(...S(a));
    g.lineTo(...S(b));
  }
  g.stroke();
  if (e.tarama.desen == 'dolu' && taramaSiniri(e)) {
    // yarı saydam: alttaki ve üstteki çizimler görünür kalır
    g.globalAlpha = 0.45;
    g.beginPath();
    for (const h of halkalar(taramaSiniri(e))) {
      h.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
      g.closePath();
    }
    g.fill('evenodd');
  }
  g.restore();
}
// DXF için: dolu tarama SOLID, diğerleri çizgi
const taramaObjeleri = (e) => [
  ...taramaCizgileri(e).map((p) => ({ t: 'L', layer: e.layer, renk: e.renk, p })),
  ...taramaDortgenleri(e).map((p) => ({ t: 'SOLID', layer: e.layer, renk: e.renk, p })),
];
async function tara() {
  const s = [...sel].filter((e) => ((e.t == 'E' && !elipsYayi(e)) || ((e.t == 'L' || e.t == 'SP') && e.closed)) && !layer(e.layer).kilit);
  if (!s.length) return bildir('Önce kapalı bir alan seçin.');
  const onceki = s.find((e) => e.tarama)?.tarama;
  const v = await form('Tarama', [
    { ad: 'Desen', secenek: TARAMA_DESEN, deger: onceki?.desen || 'çizgi' },
    { ad: 'Çizgi / sembol aralığı (m)', deger: onceki?.ara || 2 },
    { ad: 'Açı (derece)', deger: onceki?.aci ?? 45 },
    { ad: 'Sembol boyu (m, 0: aralığa göre)', deger: onceki?.boy || 0 },
  ]);
  if (!v) return;
  const t = { desen: v[0], ara: num_(v[1]), aci: num_(v[2]) };
  if (!(t.ara > 0) || !Number.isFinite(t.aci)) return bildir('Aralık sıfırdan büyük olmalı.');
  const boy = num_(v[3] ?? '0');
  if (boy > 0 && TARAMA_SEMBOL[t.desen]) t.boy = boy;
  if (s.some((e) => !taramaObjeleri({ ...e, tarama: t }).length))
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
