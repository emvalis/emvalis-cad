// AZ-01: üçgen modelde kot, eğim ve bakı renklendirmesi. Yalnız ekran görünümü; çizime obje eklemez
let araziRenk = null; // 'kot' | 'egim' | 'baki'
const EGIM_SINIR = [2, 5, 10, 20, 30, 45],
  ARAZI_PALET = ['#2b83ba', '#66c2a5', '#abdda4', '#e6f598', '#fee08b', '#fdae61', '#d7191c'],
  BAKI_AD = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'],
  BAKI_PALET = ['#e53935', '#fb8c00', '#fdd835', '#7cb342', '#00acc1', '#1e88e5', '#5e35b1', '#d81b60'];

// p[0] = Y (doğu), p[1] = X (kuzey), p[2] = Z → eğim (%) ve iniş yönünün semti (g)
function ucgenEgim([A, B, C]) {
  const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
    v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]],
    det = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(det) < 1e-9) return null;
  const a = (u[2] * v[1] - u[1] * v[2]) / det,
    b = (u[0] * v[2] - u[2] * v[0]) / det,
    egim = Math.hypot(a, b) * 100;
  return { egim, baki: egim < 0.5 ? null : ((Math.atan2(-a, -b) * 200) / Math.PI + 400) % 400 };
}

olay.dinle('altlik-cizildi', () => {
  if (!araziRenk) return;
  const T = ucgenler().filter((e) => layer(e.layer).v);
  if (!T.length) return;
  let z0 = Infinity,
    z1 = -Infinity;
  for (const e of T)
    for (const p of e.p) {
      z0 = Math.min(z0, p[2] || 0);
      z1 = Math.max(z1, p[2] || 0);
    }
  const n = ARAZI_PALET.length,
    adim = (z1 - z0) / n || 1;
  g.save();
  g.globalAlpha = 0.65;
  for (const e of T) {
    const P = e.p.slice(0, 3).map((p) => [p[0], p[1], p[2] || 0]);
    let renk;
    if (araziRenk == 'kot') renk = ARAZI_PALET[Math.min(n - 1, Math.floor(((P[0][2] + P[1][2] + P[2][2]) / 3 - z0) / adim))];
    else {
      const s = ucgenEgim(P);
      if (!s) continue;
      if (araziRenk == 'egim') {
        const i = EGIM_SINIR.findIndex((x) => s.egim < x);
        renk = ARAZI_PALET[i < 0 ? n - 1 : i];
      } else renk = s.baki == null ? '#bdbdbd' : BAKI_PALET[Math.round(s.baki / 50) % 8];
    }
    g.fillStyle = renk;
    g.beginPath();
    P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
    g.fill();
  }
  // lejant (sol alt)
  const satirlar =
    araziRenk == 'kot'
      ? ARAZI_PALET.map((r, i) => [r, `${(z0 + i * adim).toFixed(2)} - ${(z0 + (i + 1) * adim).toFixed(2)} m`])
      : araziRenk == 'egim'
        ? ARAZI_PALET.map((r, i) => [r, i == 0 ? `< %${EGIM_SINIR[0]}` : i == n - 1 ? `≥ %${EGIM_SINIR[i - 1]}` : `%${EGIM_SINIR[i - 1]} - ${EGIM_SINIR[i]}`])
        : [...BAKI_PALET.map((r, i) => [r, BAKI_AD[i]]), ['#bdbdbd', 'düz']];
  const ust = H - 16 - satirlar.length * 16;
  g.globalAlpha = 0.9;
  g.fillStyle = '#fff';
  g.fillRect(8, ust - 8, 150, satirlar.length * 16 + 16);
  g.font = '12px sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  satirlar.forEach(([r, t], i) => {
    g.fillStyle = r;
    g.fillRect(14, ust + i * 16 + 2, 14, 12);
    g.fillStyle = '#000';
    g.fillText(t, 34, ust + i * 16 + 8);
  });
  g.restore();
});

async function araziRenklendir() {
  if (!ucgenler().length) throw 'Önce “Üçgen model” oluşturun';
  const sec = { kapalı: null, kot: 'kot', 'eğim (%)': 'egim', bakı: 'baki' },
    v = await form('Arazi renklendirme', [{ ad: 'Gösterim', secenek: ['kot', 'eğim (%)', 'bakı', 'kapalı'] }]);
  if (!v) return;
  araziRenk = sec[v[0]];
  draw();
}
komutEkle('Hesap', 'Arazi renklendirme', araziRenklendir, 'Hesap', 'Arazi modeli');
