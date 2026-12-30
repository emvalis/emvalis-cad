// YK-01 / YK-06 Uzantı ve paralel yakalama (çizgi, çoklu çizgi, alan, yay ve blok içi kenarlar).
// Uzantı: bir uç noktada kısa süre bekleyin, sonra kenarın devamı yönüne gidin.
// Paralel: ilk noktayı verin, örnek alınacak kenarın üzerinde bekleyin, sonra o yöne paralel gidin.
const UZ = { uclar: [], ref: null, anahtar: '', bekle: null, hat: null };
const izAlinir = () => !IZ_YOK.includes(tool);

for (const [k, ad] of [['uzanti', 'Uzantı'], ['paralel', 'Paralel']]) {
  YAK[k] ??= false;
  const l = el('label'),
    i = el('input', { type: 'checkbox', checked: YAK[k] });
  i.dataset.y = k;
  l.style.display = 'block';
  i.style.width = 'auto';
  i.onchange = () => {
    YAK[k] = i.checked;
    uzTemizle();
    try {
      localStorage.setItem('yakalama', JSON.stringify(YAK));
    } catch {}
    draw();
  };
  l.append(i, ' ' + ad);
  document.querySelector('input[data-y]').closest('dialog').querySelector('form').before(l);
}

function uzTemizle() {
  clearTimeout(UZ.bekle);
  UZ.uclar = [];
  UZ.ref = UZ.hat = null;
  UZ.anahtar = '';
}

// imlecin yakınındaki doğru parçaları
function yakinKenarlar(a, b) {
  const out = [];
  for (const e of yakinObjeler(a, b).flatMap(yakalamaAc).flatMap(halkaObjeleri)) {
    if (e.t != 'L') continue;
    const q = verts(e);
    for (let i = 1; i < q.length; i++) if (dist(q[i - 1], q[i]) > 1e-9) out.push([q[i - 1], q[i]]);
  }
  return out;
}

// imlecin yakınındaki yaylar: yay nesneleri ve çoklu çizginin yay parçaları
function uzYaylar(a, b) {
  const out = [];
  for (const e of yakinObjeler(a, b).flatMap(yakalamaAc).flatMap(halkaObjeleri)) {
    if (e.t == 'A') {
      const bas = daireNok(e, e.a0),
        son = daireNok(e, e.a1),
        boy = norm(e.a1 - e.a0);
      // yon: uçtan öteye açı artarak (+1) ya da azalarak (-1) gidilir
      out.push({ p: bas, yay: { m: e.p[0], r: e.r, yon: -1, boy } }, { p: son, yay: { m: e.p[0], r: e.r, yon: 1, boy } });
    } else if (e.t == 'L') {
      const kose = bulgeBul(e.p, e.closed);
      if (!kose) continue;
      kose.forEach(([y, x, egim], i) => {
        const q = kose[(i + 1) % kose.length];
        if (!egim || (!e.closed && i == kose.length - 1)) return;
        const teta = 4 * Math.atan(egim),
          dy = q[0] - y,
          dx = q[1] - x,
          k = 0.5 / Math.tan(teta / 2), // kirişin orta noktasından merkeze
          m = [(y + q[0]) / 2 - dx * k, (x + q[1]) / 2 + dy * k],
          yay = { m, r: Math.hypot(y - m[0], x - m[1]), boy: Math.abs(teta) };
        out.push({ p: [y, x], yay: { ...yay, yon: -Math.sign(egim) } }, { p: [q[0], q[1]], yay: { ...yay, yon: Math.sign(egim) } });
      });
    }
  }
  return out;
}

const uzAci = (m, q) => Math.atan2(q[1] - m[1], q[0] - m[0]),
  uzYayNoktasi = (m, r, t) => [m[0] + r * Math.cos(t), m[1] + r * Math.sin(t)];
// k noktasının açısı yayın ucundan öteye (yayın kendi üstünde değil) düşüyor mu
function uzAciIleri({ o, yay }, k, tol) {
  const fark = norm(yay.yon * (uzAci(yay.m, k) - uzAci(yay.m, o)));
  return fark * yay.r > tol && fark < TAU - yay.boy - tol / yay.r;
}

// o noktasından (dy, dx) birim yönündeki hatta imlecin izdüşümü; uzaksa null
function hatUstu(o, dy, dx, u, tol, ileri) {
  const uygun = (k) => {
      const t = (k[0] - o[0]) * dy + (k[1] - o[1]) * dx;
      return ileri ? t > tol : Math.abs(t) > tol;
    },
    t = (u[0] - o[0]) * dy + (u[1] - o[1]) * dx,
    q = [o[0] + dy * t, o[1] + dx * t],
    sapma = dist(u, q);
  return uygun(q) && sapma < tol ? { o, dy, dx, q, sapma, uygun } : null;
}
// yayın devamında imlece en yakın yer; uzaksa null
function yayUstu(o, yay, u, tol) {
  const q = uzYayNoktasi(yay.m, yay.r, uzAci(yay.m, u)),
    sapma = dist(u, q),
    h = { o, yay, q, sapma };
  h.uygun = (k) => uzAciIleri(h, k, tol);
  return sapma < tol && h.uygun(q) ? h : null;
}

// iki hattın (doğru / çember) kesişim adayları
function uzKesisim(a, b) {
  if (!a.yay && !b.yay) {
    const payda = a.dy * b.dx - a.dx * b.dy;
    if (Math.abs(payda) < 1e-9) return [];
    const t = ((b.o[0] - a.o[0]) * b.dx - (b.o[1] - a.o[1]) * b.dy) / payda;
    return [[a.o[0] + a.dy * t, a.o[1] + a.dx * t]];
  }
  if (a.yay && b.yay) {
    const [p, q] = [a.yay, b.yay],
      d = dist(p.m, q.m);
    if (d < 1e-9 || d > p.r + q.r || d < Math.abs(p.r - q.r)) return [];
    const x = (p.r * p.r - q.r * q.r + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, p.r * p.r - x * x)),
      ey = (q.m[0] - p.m[0]) / d,
      ex = (q.m[1] - p.m[1]) / d;
    return [-1, 1].map((k) => [p.m[0] + ey * x - ex * h * k, p.m[1] + ex * x + ey * h * k]);
  }
  const [l, c] = a.yay ? [b, a.yay] : [a, b.yay],
    t = (c.m[0] - l.o[0]) * l.dy + (c.m[1] - l.o[1]) * l.dx,
    ayak = [l.o[0] + l.dy * t, l.o[1] + l.dx * t],
    kare = c.r * c.r - dist(ayak, c.m) ** 2;
  if (kare < 0) return [];
  return [-1, 1].map((k) => [ayak[0] + l.dy * k * Math.sqrt(kare), ayak[1] + l.dx * k * Math.sqrt(kare)]);
}

function uzantiYakala(a, b) {
  const u = U(a, b),
    tol = (8 * dokunmaPay) / view.k,
    aday = [],
    yon = (p, q) => {
      const l = dist(p, q);
      return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    };
  if (YAK.uzanti)
    for (const { p, dig, yay } of UZ.uclar)
      aday.push(yay ? yayUstu(p, yay, u, tol) : hatUstu(p, ...yon(dig, p), u, tol, true));
  if (YAK.paralel && UZ.ref && pts.length) aday.push(hatUstu(pts.at(-1), ...yon(...UZ.ref), u, tol, false));
  const l = aday.filter(Boolean).sort((x, y) => x.sapma - y.sapma);
  if (!l.length) return null;
  let nokta = l[0].q,
    hat = [l[0]];
  // iki hattın kesiştiği yer imlece yakınsa kesişim alınır
  for (let i = 1; i < l.length; i++) {
    const k = uzKesisim(l[0], l[i]).find((k) => dist(k, u) < tol && l[0].uygun(k) && l[i].uygun(k));
    if (k) {
      nokta = k;
      hat = [l[0], l[i]];
      break;
    }
  }
  const r = [nokta[0], nokta[1], cizimKotu ?? 0];
  r.hat = hat;
  return r;
}
YAKALAMA_SON.push(uzantiYakala);

cv.addEventListener('pointermove', (v) => {
  if (!snap || pan || !izAlinir() || (!YAK.uzanti && !YAK.paralel)) return clearTimeout(UZ.bekle);
  const p = snapped(v.offsetX, v.offsetY),
    u = U(v.offsetX, v.offsetY),
    tol = (8 * dokunmaPay) / view.k;
  UZ.hat = p.hat?.length == 1 ? { ...p.hat[0], q: p } : null;
  if (p.hat) return clearTimeout(UZ.bekle);
  let anahtar = '',
    al = null;
  const kenarlar = yakinKenarlar(v.offsetX, v.offsetY);
  let uclar = [];
  if (p.s && YAK.uzanti) {
    const yaylar = uzYaylar(v.offsetX, v.offsetY).filter((y) => dist(y.p, p) < 1e-6);
    // yayı oluşturan kirişler düz kenar sayılmaz
    const kiris = (m, n) => yaylar.some(({ yay }) => Math.abs(dist(yay.m, m) - yay.r) < 1e-4 && Math.abs(dist(yay.m, n) - yay.r) < 1e-4);
    uclar = kenarlar
      .flatMap(([m, n]) => (kiris(m, n) ? [] : dist(m, p) < 1e-6 ? [{ p: m, dig: n }] : dist(n, p) < 1e-6 ? [{ p: n, dig: m }] : []))
      .concat(yaylar);
  }
  if (YAK.uzanti && uclar.length) {
    anahtar = 'u' + p[0] + ',' + p[1];
    al = () => {
      const ayni = (x, y) =>
        dist(x.p, y.p) < 1e-6 &&
        (x.yay
          ? !!y.yay && x.yay.yon == y.yay.yon && dist(x.yay.m, y.yay.m) < 1e-4
          : !y.yay && dist(x.dig, y.dig) < 1e-6);
      UZ.uclar = [...UZ.uclar.filter((x) => !uclar.some((y) => ayni(x, y))), ...uclar].slice(-4);
    };
  } else if (YAK.paralel && pts.length) {
    const k = kenarlar.find((q) => near(q, u).d < tol && dist(q[0], u) > tol && dist(q[1], u) > tol);
    if (k) {
      anahtar = 'p' + k;
      al = () => (UZ.ref = k);
    }
  }
  if (anahtar == UZ.anahtar) return;
  clearTimeout(UZ.bekle);
  UZ.anahtar = anahtar;
  if (al)
    UZ.bekle = setTimeout(() => {
      al();
      draw();
    }, 350);
});
cv.addEventListener('pointerleave', () => clearTimeout(UZ.bekle));
// sol tıklamayla nokta verilince işaretler silinir (bu dinleyici noktayı aldıktan sonra çalışır)
cv.addEventListener('pointerdown', (v) => v.button == 0 && uzTemizle());
olay.dinle('arac-istendi', uzTemizle);
addEventListener('keydown', (v) => v.key == 'Escape' && uzTemizle());

olay.dinle('cizildi', () => {
  if (!izAlinir() || (!UZ.uclar.length && !UZ.ref)) return;
  g.save();
  g.strokeStyle = '#d97a00';
  g.lineWidth = 1;
  g.setLineDash([]);
  for (const { p } of UZ.uclar) {
    const [a, b] = S(p);
    g.strokeRect(a - 3, b - 3, 6, 6);
  }
  g.setLineDash([3, 5]);
  if (UZ.ref) {
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(...S(UZ.ref[0]));
    g.lineTo(...S(UZ.ref[1]));
    g.stroke();
    g.lineWidth = 1;
  }
  for (const { o, yay } of mouse?.hat || []) {
    g.beginPath();
    g.moveTo(...S(o));
    if (yay) {
      const t = uzAci(yay.m, o),
        fark = norm(yay.yon * (uzAci(yay.m, mouse) - t));
      for (let i = 1; i <= 48; i++) g.lineTo(...S(uzYayNoktasi(yay.m, yay.r, t + (yay.yon * fark * i) / 48)));
    } else g.lineTo(...S(mouse));
    g.stroke();
  }
  g.restore();
});

// tek hat üzerindeyken yazılan sayı: uç noktadan (paralelde son noktadan) uzaklık
const uzTusEski = $('#in').onkeydown;
$('#in').onkeydown = (v) => {
  if (v.key != 'Enter') return uzTusEski(v);
  const m = hesapla(v.target.value.trim()),
    h = UZ.hat;
  if (h && m > 0 && izAlinir() && tool != 'C') {
    v.target.value = '';
    uzTemizle();
    // yayda yazılan sayı uçtan itibaren yay uzunluğudur
    if (h.yay) {
      const { m: merkez, r, yon } = h.yay;
      return point([...uzYayNoktasi(merkez, r, uzAci(merkez, h.o) + (yon * m) / r), cizimKotu ?? 0]);
    }
    return point(yonde(h.o, semt(h.o, h.q), m));
  }
  uzTusEski(v);
};
yardim.querySelector('pre').textContent +=
  '\nUzantı / paralel (Yakalama türleri): uçta ya da kenarda bekleyin, sonra hat üzerinde nokta verin';
