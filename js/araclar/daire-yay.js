// CZ-05..10: daire/yay çizim yöntemleri ve revizyon bulutu
Object.assign(TOOLS, {
  C2: ['Daire (2 nokta)', 'Çapın iki ucunu verin'],
  C3: ['Daire (3 nokta)', 'Daire üzerindeki üç noktayı verin'],
  YM: ['Yay (merkez)', 'Merkez, başlangıç, sonra bitiş yönü (saat yönünün tersine)'],
  RB: ['Revizyon bulutu', 'Bulutun iki karşı köşesini verin'],
});

// üç noktadan geçen daire; noktalar doğrusal ise null (hassasiyet için ilk noktaya göre)
function ucNoktaDaire(a, b, c) {
  const bx = b[0] - a[0],
    by = b[1] - a[1],
    cx = c[0] - a[0],
    cy = c[1] - a[1],
    d = 2 * (bx * cy - by * cx);
  if (Math.abs(d) < 1e-9) return null;
  const B = bx * bx + by * by,
    C = cx * cx + cy * cy,
    x = (cy * B - by * C) / d,
    y = (bx * C - cx * B) / d;
  return { t: 'C', p: [[a[0] + x, a[1] + y, a[2] || 0]], r: Math.hypot(x, y) };
}

// dikdörtgenin çevresine dışa bombeli yaylar
function bulutNoktalari(a, b) {
  const x0 = Math.min(a[0], b[0]),
    x1 = Math.max(a[0], b[0]),
    y0 = Math.min(a[1], b[1]),
    y1 = Math.max(a[1], b[1]),
    boy = Math.min(x1 - x0, y1 - y0) / 4,
    kose = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
    out = [];
  if (!(boy > 0)) return null;
  for (let k = 0; k < 4; k++) {
    const p = kose[k],
      q = kose[(k + 1) % 4],
      dx = q[0] - p[0],
      dy = q[1] - p[1],
      l = Math.hypot(dx, dy),
      n = Math.min(100, Math.ceil(l / boy - 1e-9));
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 6; j++) {
        const t = (i + j / 6) / n,
          s = (Math.sin((Math.PI * j) / 6) * 0.35 * l) / n;
        out.push([p[0] + dx * t + (dy / l) * s, p[1] + dy * t - (dx / l) * s, 0]);
      }
  }
  return out;
}

{
  const arac = (n, yap) => (p) => {
    pts.push([p[0], p[1], p[2] || 0]);
    if (pts.length == n) {
      const e = yap(...pts);
      pts = [];
      if (e) add(e);
      else $('#hint').textContent = 'Bu noktalarla çizilemiyor';
    }
    draw();
  };
  ARAC.C2 = arac(2, (a, b) => dist(a, b) > 0 && { t: 'C', p: [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]], r: dist(a, b) / 2 });
  ARAC.C3 = arac(3, ucNoktaDaire);
  ARAC.YM = arac(3, (m, a, b) => {
    const ac = (p) => norm(Math.atan2(p[1] - m[1], p[0] - m[0]));
    return dist(m, a) > 0 && dist(m, b) > 0 && { t: 'A', p: [m], r: dist(m, a), a0: ac(a), a1: ac(b) };
  });
  ARAC.RB = arac(2, (a, b) => {
    const p = bulutNoktalari(a, b);
    return p && { t: 'L', closed: true, p };
  });
}

SERIT['Eğri'] = {};
sekmeler.append(el('button', { textContent: 'Eğri', onclick: () => sekme('Eğri') }));
for (const [kod, grup] of [['C2', 'Daire ve yay'], ['C3', 'Daire ve yay'], ['YM', 'Daire ve yay'], ['RB', 'İşaret']])
  komutEkle('Objeler', TOOLS[kod][0], kod, 'Eğri', grup);
