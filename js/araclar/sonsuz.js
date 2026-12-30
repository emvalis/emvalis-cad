// CZ-03 sonsuz çizgi ve ışın: { t: 'XL', p: [dayanak, yön noktası], isin }
const SONSUZ_BOY = 1e6; // kesişim / buda hesaplarında kullanılan yarı boy (m)
const sonsuzYon = ([a, b]) => {
  const d = dist(a, b) || 1;
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
};
// dayanaktan s kadar ilerideki nokta; kot dayanağınki (yardımcı çizgi yataydır)
const sonsuzNokta = (e, s) => {
  const u = sonsuzYon(e.p),
    a = e.p[0];
  return [a[0] + u[0] * s, a[1] + u[1] * s, a[2] || 0];
};
const sonsuzParca = (e, boy = SONSUZ_BOY) => ({ layer: e.layer, t: 'L', p: [sonsuzNokta(e, e.isin ? 0 : -boy), sonsuzNokta(e, boy)] });
// Yalnız ekrana yakın parça çizilir: çok büyük koordinatlarda tuval hassasiyeti bozulmasın
function sonsuzYol(e) {
  const c = U(W / 2, H / 2),
    u = sonsuzYon(e.p),
    orta = (c[0] - e.p[0][0]) * u[0] + (c[1] - e.p[0][1]) * u[1],
    r = (Math.hypot(W, H) + 40) / view.k,
    bas = e.isin ? Math.max(0, orta - r) : orta - r;
  if (orta + r <= bas) return;
  g.moveTo(...S(sonsuzNokta(e, bas)));
  g.lineTo(...S(sonsuzNokta(e, orta + r)));
}
turKaydet('XL', {
  path(e) {
    g.beginPath();
    sonsuzYol(e);
  },
  disarida: () => false,
  sinir: (e) => sonsuzParca(e),
  buda: () => 'Sonsuz çizgi ve ışın budanamaz; sınır olarak kullanılabilir',
  uzat: () => 'Sonsuz çizgi ve ışın uzatılamaz',
  // DXF R12’de XLINE / RAY yoktur: 1 km’lik çizgi yazılır
  dxf(e) {
    const [a, b] = sonsuzParca(e, 1000).p;
    return [0, 'LINE', 8, dxfKatman(e.layer), ...stilKod(e), 10, a[0], 20, a[1], 30, a[2], 11, b[0], 21, b[1], 31, b[2]].join('\n');
  },
});
for (const [kod, ad, isin] of [['XL', 'Sonsuz çizgi', false], ['RY', 'Işın', true]]) {
  TOOLS[kod] = [ad, `${isin ? 'Başlangıç' : 'Dayanak'} noktasını, sonra yön noktalarını verin (Enter / Esc: bitir)`];
  CIZEN.add(kod);
  ARAC[kod] = (p) => {
    if (!pts.length) {
      pts.push([p[0], p[1], p[2] || 0]);
      return draw();
    }
    if (dist(pts[0], p) < 0.001) return;
    // dayanak elde kalır: aynı noktadan istenen kadar çizgi
    add({ t: 'XL', p: [[...pts[0]], [p[0], p[1], p[2] || 0]], ...(isin && { isin }) });
  };
  BITIR[kod] = () => {
    pts = [];
    draw();
  };
  komutEkle('Objeler', ad, kod, 'Giriş', 'Çizim');
}
// canlı önizleme
olay.dinle('cizildi', () => {
  if ((tool != 'XL' && tool != 'RY') || !mouse || !pts.length || dist(pts[0], mouse) < 0.001) return;
  g.strokeStyle = '#7ee0c0';
  g.setLineDash([5, 4]);
  g.beginPath();
  sonsuzYol({ p: [pts[0], mouse], isin: tool == 'RY' });
  g.stroke();
  g.setLineDash([]);
});
