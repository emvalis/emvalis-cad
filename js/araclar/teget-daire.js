// CZ-05..08: teğet daire yöntemleri (teğet-teğet-yarıçap, üç teğet, merkez-teğet)
// Öğe: doğru { n, c }  (n birim normal, n·x = c) ya da daire { m, R }.
// Çizgi parçasının doğrusu ve yayın tam dairesi alınır (teğet noktası uzantıda olabilir).
Object.assign(TOOLS, {
  TTY: ['Daire (teğet, teğet, yarıçap)', 'Birinci çizgi, daire veya yayı tıklayın'],
  TTT: ['Daire (3 teğet)', 'Birinci çizgi, daire veya yayı tıklayın'],
  MT: ['Daire (merkez, teğet)', 'Daire merkezini verin'],
});
for (const k of ['TTY', 'TTT', 'MT']) CIZEN.add(k);

const vfark = (p, o) => [p[0] - o[0], p[1] - o[1]];

// öğeye teğet (x, y, r) dairesinin teğet noktası
function tegetNoktasi(o, [x, y], r) {
  if (o.n) {
    const h = o.n[0] * x + o.n[1] * y - o.c;
    return [x - h * o.n[0], y - h * o.n[1]];
  }
  const d = Math.hypot(x - o.m[0], y - o.m[1]);
  if (d < 1e-9) return null;
  const q = [1, -1].map((s) => [o.m[0] + (s * o.R * (x - o.m[0])) / d, o.m[1] + (s * o.R * (y - o.m[1])) / d]);
  return q.sort((a, b) => Math.abs(dist(a, [x, y]) - r) - Math.abs(dist(b, [x, y]) - r))[0];
}

// çözümlerden, teğet noktaları tıklanan yerlere en yakın olanı
function enUygun(cozumler, ogeler, tiklar) {
  let iyi = null;
  for (const { m, r } of cozumler) {
    const q = ogeler.map((o) => tegetNoktasi(o, m, r));
    if (q.some((v) => !v)) continue;
    const puan = q.reduce((t, v, i) => t + dist(v, tiklar[i]), 0);
    if (!iyi || puan < iyi.puan) iyi = { m, r, puan };
  }
  return iyi;
}

// iki geometrik yerin (doğru ya da daire) kesişimi
function yerKesisim(a, b) {
  if (a.n && b.n) {
    const d = a.n[0] * b.n[1] - a.n[1] * b.n[0];
    if (Math.abs(d) < 1e-9) return [];
    return [[(a.c * b.n[1] - b.c * a.n[1]) / d, (a.n[0] * b.c - b.n[0] * a.c) / d]];
  }
  if (b.n) [a, b] = [b, a];
  let ayak, yon, h2;
  if (a.n) {
    const h = a.n[0] * b.m[0] + a.n[1] * b.m[1] - a.c;
    ayak = [b.m[0] - h * a.n[0], b.m[1] - h * a.n[1]];
    yon = [-a.n[1], a.n[0]];
    h2 = b.R * b.R - h * h;
  } else {
    const d = dist(a.m, b.m);
    if (d < 1e-9) return [];
    const u = [(b.m[0] - a.m[0]) / d, (b.m[1] - a.m[1]) / d],
      t = (a.R * a.R - b.R * b.R + d * d) / (2 * d);
    ayak = [a.m[0] + t * u[0], a.m[1] + t * u[1]];
    yon = [-u[1], u[0]];
    h2 = a.R * a.R - t * t;
  }
  if (h2 < -1e-7) return [];
  const h = Math.sqrt(Math.max(0, h2));
  return (h < 1e-9 ? [0] : [h, -h]).map((s) => [ayak[0] + s * yon[0], ayak[1] + s * yon[1]]);
}

// yarıçapı r olup iki öğeye teğet daire
function ikiTegetDaire(ogeler, tiklar, r) {
  const yerler = (o) =>
    (o.n
      ? [{ n: o.n, c: o.c + r }, { n: o.n, c: o.c - r }]
      : [{ m: o.m, R: o.R + r }, { m: o.m, R: Math.abs(o.R - r) }]
    ).filter((y) => y.n || y.R > 1e-9);
  const coz = [];
  for (const a of yerler(ogeler[0]))
    for (const b of yerler(ogeler[1])) for (const m of yerKesisim(a, b)) coz.push({ m, r });
  return enUygun(coz, ogeler, tiklar);
}

// 3x3 doğrusal denklem (Cramer); tekil ise null
function coz3(A, v) {
  const det = ([a, b, c]) =>
    a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  const d = det(A);
  if (Math.abs(d) < 1e-12) return null;
  return [0, 1, 2].map((k) => det(A.map((s, i) => s.map((x, j) => (j == k ? v[i] : x)))) / d);
}

// üç öğeye teğet daire: her teğet biçimi için Newton yöntemi
function ucTegetDaire(ogeler, tiklar) {
  // doğru: hangi yanda; daire: dıştan teğet, içine alan, içinde kalan
  const bicimler = ogeler.map((o) =>
    o.n
      ? [1, -1].map((s) => ([x, y, r]) => [o.n[0] * x + o.n[1] * y - o.c - s * r, o.n[0], o.n[1], -s])
      : [
          [1, o.R],
          [1, -o.R],
          [-1, o.R],
        ].map(([s, k]) => ([x, y, r]) => {
          const d = Math.hypot(x - o.m[0], y - o.m[1]) || 1e-12;
          return [d - s * r - k, (x - o.m[0]) / d, (y - o.m[1]) / d, -s];
        }),
  );
  const orta = [0, 1].map((i) => (tiklar[0][i] + tiklar[1][i] + tiklar[2][i]) / 3),
    yayilim = Math.max(...tiklar.map((t) => dist(t, orta))) || 1,
    baslar = [0.3, 1, 3].map((k) => [...orta, k * yayilim]),
    cember = ucNoktaDaire(...tiklar);
  if (cember) baslar.unshift([cember.p[0][0], cember.p[0][1], cember.r]);
  const coz = [];
  for (const f of bicimler[0])
    for (const s of bicimler[1])
      for (const t of bicimler[2])
        for (const bas of baslar) {
          let x = [...bas];
          for (let i = 0; i < 60; i++) {
            const e = [f(x), s(x), t(x)],
              d = coz3(
                e.map((q) => q.slice(1)),
                e.map((q) => -q[0]),
              );
            if (!d) break;
            x = x.map((v, j) => v + d[j]);
            if (Math.hypot(...d) < 1e-10) break;
          }
          if (x[2] > 1e-6 && [f, s, t].every((h) => Math.abs(h(x)[0]) < 1e-6)) coz.push({ m: [x[0], x[1]], r: x[2] });
        }
  return enUygun(coz, ogeler, tiklar);
}

// merkezi belli, öğeye teğet daire
function merkezTeget(o, m, tik) {
  let r;
  if (o.n) r = [Math.abs(o.n[0] * m[0] + o.n[1] * m[1] - o.c)];
  else {
    const d = dist(m, o.m);
    r = d < 1e-9 ? [] : [Math.abs(d - o.R), d + o.R];
  }
  return enUygun(
    r.filter((v) => v > 1e-6).map((v) => ({ m, r: v })),
    [o],
    [tik],
  );
}

// teğet seçimleriyle daire nesnesi; hesap hassasiyet için ilk tıklamaya göre yapılır
function tegetDaire(secim, { r, merkez } = {}) {
  const o = secim[0].tik,
    ogeler = secim.map(({ a, b, m, R }) => {
      if (R) return { m: vfark(m, o), R };
      const p = vfark(a, o),
        d = vfark(b, a),
        l = Math.hypot(...d),
        n = [-d[1] / l, d[0] / l];
      return { n, c: n[0] * p[0] + n[1] * p[1] };
    }),
    tiklar = secim.map((s) => vfark(s.tik, o)),
    c = merkez
      ? merkezTeget(ogeler[0], vfark(merkez, o), tiklar[0])
      : r
        ? ikiTegetDaire(ogeler, tiklar, r)
        : ucTegetDaire(ogeler, tiklar);
  return c && { t: 'C', p: [[c.m[0] + o[0], c.m[1] + o[1], (merkez || secim[0].z)[2] || 0]], r: c.r };
}

// tıklanan nesneden teğet öğesi: daire/yay ya da çizginin en yakın parçası
function tegetOgesi(e, tik) {
  if (e?.r && (e.t == 'C' || e.t == 'A')) return { e, k: -1, tik, m: e.p[0], R: e.r, z: e.p[0] };
  if (e?.t != 'L') return null;
  let iyi = null;
  for (let k = 0; k < e.p.length - (e.closed ? 0 : 1); k++) {
    const a = e.p[k],
      b = e.p[(k + 1) % e.p.length],
      d = vfark(b, a),
      l2 = d[0] * d[0] + d[1] * d[1];
    if (!l2) continue;
    const t = Math.max(0, Math.min(1, ((tik[0] - a[0]) * d[0] + (tik[1] - a[1]) * d[1]) / l2)),
      u = dist(tik, [a[0] + t * d[0], a[1] + t * d[1]]);
    if (!iyi || u < iyi.u) iyi = { e, k, tik, a, b, z: a, u };
  }
  return iyi;
}

{
  // araç değişince, Esc ya da geri alda pts yenilenir ve seçimler kendiliğinden düşer
  let durum = { arac: null },
    fare = null,
    sonYaricap = 0;
  const al = () => (durum.arac === pts ? durum : (durum = { arac: pts, secim: [], merkez: null }));
  const ipucu = (s) => ($('#hint').textContent = s);
  const sirada = () => {
    const n = al().secim.length;
    if (tool == 'TTY' && n == 2)
      return ipucu(`Yarıçapı yazıp Enter’a basın${sonYaricap ? ` (boş Enter: ${+sonYaricap.toFixed(3)})` : ''}`);
    ipucu(tool == 'MT' ? 'Teğet olacak çizgi, daire veya yayı tıklayın' : `${['Birinci', 'İkinci', 'Üçüncü'][n]} çizgi, daire veya yayı tıklayın`);
  };
  const bitir = (c) => {
    const kod = tool;
    add(c);
    sel.clear();
    durum = { arac: null };
    ipucu(TOOLS[kod][1]);
    draw();
  };
  const kilitli = () => layer(cur).kilit && (ipucu(`“${cur}” tabakası kilitli: çizim yapılamaz`), true);
  const yaricap = () => {
    const s = $('#in').value.trim();
    return s ? hesapla(s.replace(/,/g, '.')) : sonYaricap;
  };

  ARAC.TTY = ARAC.TTT = () => ipucu('Koordinat değil, çizgi, daire veya yay tıklayın');
  ARAC.MT = (p) => {
    if (al().merkez) return ipucu('Koordinat değil, çizgi, daire veya yay tıklayın');
    durum.merkez = p;
    sirada();
    draw();
  };

  const onceki = cv.onpointerdown;
  cv.onpointerdown = (v) => {
    if (!['TTY', 'TTT', 'MT'].includes(tool) || v.button != 0 || (tool == 'MT' && !al().merkez)) return onceki(v);
    const d = al();
    if (kilitli() || (tool == 'TTY' && d.secim.length == 2)) return;
    const s = tegetOgesi(hit(v.offsetX, v.offsetY), U(v.offsetX, v.offsetY));
    if (!s) return ipucu('Bir çizgi, alan, yay veya daire tıklayın');
    if (d.secim.some((x) => x.e === s.e && x.k == s.k)) return ipucu('Bu nesne zaten seçildi, başka birini tıklayın');
    if (tool == 'MT') {
      const c = tegetDaire([s], { merkez: d.merkez });
      return c ? bitir(c) : ipucu('Bu merkezle teğet daire çizilemiyor');
    }
    if (tool == 'TTT' && d.secim.length == 2) {
      const c = tegetDaire([...d.secim, s]);
      return c ? bitir(c) : ipucu('Bu üç nesneye teğet daire bulunamadı');
    }
    d.secim.push(s);
    sel = new Set(d.secim.map((x) => x.e));
    sirada();
    if (d.secim.length == 2 && tool == 'TTY') $('#in').focus();
    draw();
  };

  const tus = $('#in').onkeydown;
  $('#in').onkeydown = (v) => {
    if (v.key != 'Enter' || tool != 'TTY' || al().secim.length != 2) return tus(v);
    const r = yaricap();
    v.target.value = '';
    if (!(r > 0)) return ipucu('Yarıçap pozitif bir sayı olmalı. Örnek: 12,5');
    if (kilitli()) return;
    const c = tegetDaire(durum.secim, { r });
    if (!c) return ipucu('Bu yarıçapla teğet daire yok, başka yarıçap yazın');
    sonYaricap = r;
    bitir(c);
  };
  $('#in').addEventListener('input', () => tool == 'TTY' && draw());
  cv.addEventListener('pointermove', (v) => (fare = [v.offsetX, v.offsetY]));

  // canlı önizleme
  olay.dinle('cizildi', () => {
    if (!['TTY', 'TTT', 'MT'].includes(tool) || durum.arac !== pts) return;
    const { secim, merkez } = durum;
    let c = null;
    if (tool == 'TTY' && secim.length == 2) {
      const r = yaricap();
      if (r > 0) c = tegetDaire(secim, { r });
    } else if (fare && ((tool == 'TTT' && secim.length == 2) || (tool == 'MT' && merkez))) {
      const s = tegetOgesi(hit(...fare), U(...fare));
      if (s && !secim.some((x) => x.e === s.e && x.k == s.k))
        c = tool == 'MT' ? tegetDaire([s], { merkez }) : tegetDaire([...secim, s]);
    }
    if (!c) return;
    const [x, y] = S(c.p[0]);
    g.save();
    g.strokeStyle = '#ff2fc0';
    g.lineWidth = 1;
    g.setLineDash([6, 4]);
    g.beginPath();
    g.arc(x, y, c.r * view.k, 0, TAU);
    g.stroke();
    g.restore();
  });
}

for (const k of ['TTY', 'TTT', 'MT']) komutEkle('Objeler', TOOLS[k][0], k, 'Eğri', 'Daire ve yay');
