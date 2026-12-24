// D1 çoklu çizgi içinde yay, D3 içine tıklayarak alan
let yayModu = false,
  yayAra = null;
function yayNoktalari(a, m, b) {
  const y = arc3(a, m, b);
  if (!y) return [a, m, b];
  const o = y.p[0],
    boy = norm(y.a1 - y.a0),
    duz = norm(Math.atan2(a[1] - o[1], a[0] - o[0]) - y.a0 + 1e-6) < 1e-3,
    n = Math.max(2, Math.ceil(boy / (Math.PI / 90)));
  return Array.from({ length: n + 1 }, (_, i) => {
    if (!i) return a;
    if (i == n) return b;
    const t = y.a0 + (boy * (duz ? i : n - i)) / n;
    return [o[0] + y.r * Math.cos(t), o[1] + y.r * Math.sin(t), (a[2] || 0) + (((b[2] || 0) - (a[2] || 0)) * i) / n];
  });
}
ARAC.PL = ARAC.PG = (p) => {
  if (!yayModu || !pts.length) pts.push(p);
  else if (yayAra?.liste !== pts || yayAra.n != pts.length) {
    yayAra = { p, liste: pts, n: pts.length };
    $('#hint').textContent = 'Yayın bitiş noktasını verin';
  } else {
    const once = pts.length;
    pts.push(...yayNoktalari(pts.at(-1), yayAra.p, p).slice(1));
    if (!yayAdim.has(pts)) yayAdim.set(pts, []);
    yayAdim.get(pts).push([once, pts.length]);
    yayAra = null;
  }
  draw();
};
async function yayDegis() {
  yayModu = !yayModu;
  yayAra = null;
  if (tool != 'PL' && tool != 'PG') setTool('PL');
  $('#hint').textContent = yayModu ? 'YAY: yay üzerinde ara nokta, sonra bitiş (F9: çizgiye dön)' : 'ÇİZGİ: sonraki noktayı verin (F9: yay)';
}
addEventListener('keydown', (v) => {
  if (v.key == 'F9' && !document.querySelector('dialog[open]')) {
    v.preventDefault();
    yayDegis();
  }
});

// Çizgilerin kesişimlerinden düzlemsel ağ kurar, q noktasını saran en küçük halkayı döner
function halkaBul(objeler, q, tol = 0.002) {
  const S_ = [];
  for (const e of objeler) {
    const k = parcalar(e);
    for (let i = 1; i < k.length; i++) if (dist(k[i - 1], k[i]) > tol) S_.push({ a: k[i - 1], b: k[i], t: [0, 1] });
  }
  if (S_.length > 5000) throw 'Çok fazla çizgi (en çok 5000 kenar). İlgisiz tabakaları kapatın.';
  for (const s of S_) {
    s.x0 = Math.min(s.a[0], s.b[0]) - tol;
    s.x1 = Math.max(s.a[0], s.b[0]) + tol;
    s.y0 = Math.min(s.a[1], s.b[1]) - tol;
    s.y1 = Math.max(s.a[1], s.b[1]) + tol;
  }
  const ekle = (s, p) => {
    const l = dist(s.a, s.b),
      t = ((p[0] - s.a[0]) * (s.b[0] - s.a[0]) + (p[1] - s.a[1]) * (s.b[1] - s.a[1])) / (l * l);
    if (t > 0 && t < 1 && dist(p, lerp(s.a, s.b, t)) <= tol) s.t.push(t);
  };
  for (let i = 0; i < S_.length; i++)
    for (let j = i + 1; j < S_.length; j++) {
      const s = S_[i],
        r = S_[j];
      if (s.x0 > r.x1 || r.x0 > s.x1 || s.y0 > r.y1 || r.y0 > s.y1) continue;
      // T birleşimleri
      ekle(s, r.a);
      ekle(s, r.b);
      ekle(r, s.a);
      ekle(r, s.b);
      const t = cross(s.a, s.b, { t: 'L', p: [r.a, r.b] })[0];
      if (t > 0 && t < 1) {
        const p = lerp(s.a, s.b, t);
        s.t.push(t);
        ekle(r, p);
      }
    }
  const N = [],
    K = [],
    hucre = new Map();
  const dugum = (p) => {
    const x = Math.floor(p[0] / (tol * 2)),
      y = Math.floor(p[1] / (tol * 2));
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = y - 1; j <= y + 1; j++)
        for (const n of hucre.get(i + ',' + j) || []) if (dist(N[n], p) <= tol) return n;
    const id = x + ',' + y;
    hucre.set(id, [...(hucre.get(id) || []), N.length]);
    K.push(new Set());
    return N.push(p) - 1;
  };
  for (const s of S_) {
    const d = s.t.sort((a, b) => a - b).map((t) => dugum(lerp(s.a, s.b, t)));
    for (let i = 1; i < d.length; i++)
      if (d[i] != d[i - 1]) {
        K[d[i]].add(d[i - 1]);
        K[d[i - 1]].add(d[i]);
      }
  }
  // açık uçları buda
  const uc = K.map((_, i) => i);
  while (uc.length) {
    const i = uc.pop();
    if (K[i].size != 1) continue;
    const [j] = K[i];
    K[i].clear();
    K[j].delete(i);
    uc.push(j);
  }
  const aci_ = (a, b) => Math.atan2(N[b][1] - N[a][1], N[b][0] - N[a][0]),
    gezilen = new Set();
  let en = null;
  for (let a = 0; a < N.length; a++)
    for (const b of K[a]) {
      let u = a,
        v = b;
      const yol = [];
      while (!gezilen.has(u + '>' + v)) {
        gezilen.add(u + '>' + v);
        yol.push(N[u]);
        const geri = aci_(v, u);
        let w = u,
          m = 1 / 0;
        for (const k of K[v]) {
          const f = norm(geri - aci_(v, k)) || TAU;
          if (f < m) [m, w] = [f, k];
        }
        [u, v] = [v, w];
      }
      if (yol.length < 3 || isaretli(yol) <= 0) continue;
      let ic = false;
      yol.forEach((p, i) => {
        const r = yol[(i + 1) % yol.length];
        if (p[1] > q[1] != r[1] > q[1] && q[0] < p[0] + ((r[0] - p[0]) * (q[1] - p[1])) / (r[1] - p[1])) ic = !ic;
      });
      if (ic && (!en || isaretli(yol) < isaretli(en))) en = yol;
    }
  return en;
}
TOOLS.AB = ['İçine tıkla alan', 'Alan oluşturulacak bölgenin içine tıklayın'];
ARAC.AB = (p) => {
  try {
    const h = halkaBul(D.e.filter((e) => layer(e.layer).v && e.t != 'P' && e.t != 'T' && !e.olcu), p);
    if (!h) throw 'Bu noktayı çevreleyen kapalı bir bölge yok';
    const ayni = D.e.some((e) => e.t == 'L' && e.closed && e.p.length == h.length && h.every((a) => e.p.some((b) => dist(a, b) < 0.002)));
    if (ayni) throw 'Bu alan zaten var';
    add({ t: 'L', closed: true, p: h.map((a) => [a[0], a[1], a[2] || 0]) });
    $('#hint').textContent = `Alan oluşturuldu: ${area(h).toFixed(2)} m²`;
  } catch (e) {
    bildir(e);
  }
};
komutEkle('Objeler', 'Yay parçası (F9)', yayDegis, 'Giriş', 'Çizim');
komutEkle('Objeler', 'İçine tıkla alan', 'AB', 'Giriş', 'Çizim');
