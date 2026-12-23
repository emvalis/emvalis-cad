// Eşyükselti, yuvarlatma, elips, dokunmatik yakınlaştırma
function ucgenle(P) {
  const o = P[0],
    v = P.map((p) => [p[0] - o[0], p[1] - o[1]]),
    n = v.length;
  let m = 1;
  for (const p of v) m = Math.max(m, Math.abs(p[0]), Math.abs(p[1]));
  v.push([-20 * m, -10 * m], [20 * m, -10 * m], [0, 20 * m]);
  const daire = (a, b, c) => {
    const [A, B, C] = [v[a], v[b], v[c]],
      bx = B[0] - A[0],
      by = B[1] - A[1],
      cx = C[0] - A[0],
      cy = C[1] - A[1],
      d = 2 * (bx * cy - by * cx),
      x = (cy * (bx * bx + by * by) - by * (cx * cx + cy * cy)) / d,
      y = (bx * (cx * cx + cy * cy) - cx * (bx * bx + by * by)) / d;
    return { t: [a, b, c], x: A[0] + x, y: A[1] + y, r: x * x + y * y };
  };
  let T = [daire(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const k = new Map();
    T = T.filter((t) => {
      if ((v[i][0] - t.x) ** 2 + (v[i][1] - t.y) ** 2 > t.r * (1 + 1e-10)) return true;
      t.t.forEach((a, j) => {
        const b = t.t[(j + 1) % 3],
          id = Math.min(a, b) + '_' + Math.max(a, b);
        k.has(id) ? k.delete(id) : k.set(id, [a, b]);
      });
      return false;
    });
    for (const [a, b] of k.values()) {
      const t = daire(a, b, i);
      if (isFinite(t.r)) T.push(t);
    }
  }
  return T.filter((t) => t.t.every((i) => i < n)).map((t) => t.t.map((i) => P[i]));
}
function egriler(P, d) {
  const out = [];
  for (const t of ucgenle(P)) {
    const z = t.map((p) => p[2]),
      lo = Math.min(...z),
      hi = Math.max(...z);
    for (let h = Math.ceil(lo / d) * d; h < hi; h += d) {
      const k = [];
      t.forEach((a, i) => {
        const b = t[(i + 1) % 3];
        if (a[2] < h != b[2] < h) k.push(lerp(a, b, (h - a[2]) / (b[2] - a[2])));
      });
      if (k.length == 2) out.push({ h, p: k });
    }
  }
  return out;
}
const esyukselti = async () => egriCiz(); // hesap/arazi-model.js
async function elips() {
  const v = await form('Elips', [
    'Merkez (nokta adı veya Y,X)',
    'Yatay yarı eksen (m)',
    'Düşey yarı eksen (m)',
  ]);
  if (!v) return;
  const c = nokta(v[0]),
    a = num_(v[1]),
    b = num_(v[2]);
  if (!(a > 0 && b > 0)) throw 'Eksenler sıfırdan büyük olmalı';
  add({
    t: 'L',
    closed: true,
    p: Array.from({ length: 72 }, (_, i) => [
      c[0] + a * Math.cos((i * TAU) / 72),
      c[1] + b * Math.sin((i * TAU) / 72),
      c[2],
    ]),
  });
}
function yuvarla(q, i, r) {
  const n = q.length,
    B = q[i],
    A = q[(i + n - 1) % n],
    C = q[(i + 1) % n],
    u = [A[0] - B[0], A[1] - B[1]],
    w = [C[0] - B[0], C[1] - B[1]],
    lu = Math.hypot(...u),
    lw = Math.hypot(...w),
    f = Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / lu / lw))),
    t = r / Math.tan(f / 2);
  if (!(f > 0.01 && f < 3.13) || t > lu || t > lw) return null;
  const s = lerp(B, A, t / lu),
    e = lerp(B, C, t / lw),
    bx = u[0] / lu + w[0] / lw,
    by = u[1] / lu + w[1] / lw,
    k = r / Math.sin(f / 2) / Math.hypot(bx, by),
    o = [B[0] + bx * k, B[1] + by * k],
    a0 = Math.atan2(s[1] - o[1], s[0] - o[0]);
  let da = Math.atan2(e[1] - o[1], e[0] - o[0]) - a0;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  return Array.from({ length: 17 }, (_, j) => [
    o[0] + r * Math.cos(a0 + (da * j) / 16),
    o[1] + r * Math.sin(a0 + (da * j) / 16),
    B[2],
  ]);
}
async function yuvarlat() {
  const e = [...sel][0];
  if (sel.size != 1 || e.t != 'L' || e.p.length < 3) throw 'Köşeli tek bir çizgi veya alan seçin';
  const v = await form('Köşe yuvarlat', ['Köşeye yakın nokta (ad veya Y,X)', 'Yarıçap (m)']);
  if (!v) return;
  const p = nokta(v[0]),
    r = num_(v[1]);
  let i = 0;
  e.p.forEach((q, j) => {
    if (dist(q, p) < dist(e.p[i], p)) i = j;
  });
  if (!e.closed && (i == 0 || i == e.p.length - 1)) throw 'Uç nokta yuvarlatılamaz';
  const yay = r > 0 && yuvarla(e.p, i, r);
  if (!yay) throw 'Bu yarıçap köşeye sığmıyor';
  mark();
  e.p.splice(i, 1, ...yay);
  refresh();
}
let ara = null;
cv.addEventListener(
  'touchmove',
  (v) => {
    if (v.touches.length != 2) return;
    v.preventDefault();
    const r = cv.getBoundingClientRect(),
      [a, b] = v.touches,
      x = (a.clientX + b.clientX) / 2 - r.left,
      y = (a.clientY + b.clientY) / 2 - r.top,
      d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (ara) {
      const p = U(x, y),
        f = d / ara;
      view.k *= f;
      view.y = p[0] + (view.y - p[0]) / f;
      view.x = p[1] + (view.x - p[1]) / f;
      draw();
    }
    ara = d;
  },
  { passive: false },
);
cv.addEventListener('touchend', () => (ara = null));
for (const [n, f] of [
  ['Eşyükselti', esyukselti],
  ['Elips', elips],
  ['Köşe yuvarlat', yuvarlat],
]) {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick = () => f().catch((x) => bildir(x));
  $('#araclar').append(b);
}
