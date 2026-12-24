// Spline (verilen noktalardan geçen eğri) ve klotoid
Object.assign(TOOLS, { SP: ['Spline', 'Eğrinin geçeceği noktaları verin, Enter ile bitirin'] });
Object.assign(KISA, { sp: 'SP' });
// kapali: eğri son noktadan ilk noktaya döner; dönen listenin son noktası ilkinin aynısıdır
function splineNoktalari(P, kapali) {
  P = P.filter((p, i) => !i || dist(p, P[i - 1]) > 0.001);
  if (kapali && P.length > 1 && dist(P[0], P.at(-1)) <= 0.001) P = P.slice(0, -1);
  if (P.length < 3) return P;
  const n = P.length,
    uzat = (a, b) => a.map((v, i) => 2 * v - b[i]),
    Q = kapali ? [P[n - 1], ...P, P[0], P[1]] : [uzat(P[0], P[1]), ...P, uzat(P[n - 1], P[n - 2])],
    out = [P[0]];
  // merkezcil Catmull-Rom: keskin dönüşlerde ilmek yapmaz
  for (let s = 1; s < (kapali ? n + 1 : n); s++) {
    const c = Q.slice(s - 1, s + 3),
      t = [0];
    for (let i = 1; i < 4; i++) t.push(t[i - 1] + Math.sqrt(dist(c[i - 1], c[i])));
    for (let k = 1; k <= 16; k++) {
      const u = t[1] + ((t[2] - t[1]) * k) / 16,
        ara = (a, b, i, j) => lerp(a, b, (u - t[i]) / (t[j] - t[i]));
      const a1 = ara(c[0], c[1], 0, 1),
        a2 = ara(c[1], c[2], 1, 2),
        a3 = ara(c[2], c[3], 2, 3);
      out.push(ara(ara(a1, a2, 0, 2), ara(a2, a3, 1, 3), 1, 2));
    }
  }
  return out;
}
// Doğrudan (R sonsuz) yarıçapı R olan daireye geçiş. yon: 1 sağa, -1 sola
function klotoid(bas, semtG, R, L, yon) {
  const N = Math.min(1000, Math.max(20, Math.ceil(L))),
    h = L / N,
    t0 = (semtG * Math.PI) / 200,
    a = (s) => t0 + (yon * s * s) / (2 * R * L),
    out = [[bas[0], bas[1], bas[2] || 0]];
  let [y, x] = bas;
  for (let i = 0; i < N; i++) {
    const s = i * h,
      m = a(s + h / 2),
      b = a(s),
      c = a(s + h);
    y += (h / 6) * (Math.sin(b) + 4 * Math.sin(m) + Math.sin(c));
    x += (h / 6) * (Math.cos(b) + 4 * Math.cos(m) + Math.cos(c));
    out.push([y, x, bas[2] || 0]);
  }
  return out;
}
async function klotoidCiz() {
  const v = await form('Klotoid', [
    'Başlangıç (nokta adı veya Y,X)',
    'Başlangıç semti (grad)',
    'Bitiş yarıçapı R (m)',
    'Klotoid boyu L (m)',
    { ad: 'Yön', secenek: ['sağ', 'sol'] },
  ]);
  if (!v) return;
  const bas = nokta(v[0]),
    s = num_(v[1]),
    R = num_(v[2]),
    L = num_(v[3]),
    yon = v[4] == 'sağ' ? 1 : -1;
  if (!(R > 0 && L > 0)) throw 'R ve L sıfırdan büyük olmalı';
  if (L / (2 * R) > Math.PI) throw 'L, R değerine göre çok büyük';
  const p = klotoid(bas, s, R, L, yon),
    son = p.at(-1),
    t = L / (2 * R),
    dy = son[0] - bas[0],
    dx = son[1] - bas[1],
    a = (s * Math.PI) / 200,
    X = dy * Math.sin(a) + dx * Math.cos(a),
    Y = Math.abs(dy * Math.cos(a) - dx * Math.sin(a));
  add({ t: 'L', p });
  fit();
  bildir(
    `Klotoid parametresi A: ${f3(Math.sqrt(R * L))}\nτ: ${((t * 200) / Math.PI).toFixed(4)} grad\nSon nokta X: ${f3(X)}, Y: ${f3(Y)}\nΔR: ${f3(Y - R * (1 - Math.cos(t)))}\nXm: ${f3(X - R * Math.sin(t))}\nBitiş semti: ${((s + (yon * t * 200) / Math.PI + 400) % 400).toFixed(4)} grad\nBitiş: Y ${f3(son[0])}  X ${f3(son[1])}`,
  );
}
{
  ARAC.SP = (p) => {
    pts.push([p[0], p[1], p[2] || 0]);
    draw();
  };
  BITIR.SP = () => {
    const p = splineNoktalari(pts);
    pts = [];
    if (p.length > 1) add({ t: 'L', p });
    else draw();
  };
  komutEkle('Objeler', 'Spline', 'SP', 'Giriş', 'Çizim');
  komutEkle('Objeler', 'Klotoid', klotoidCiz, 'Giriş', 'Çizim');
}
