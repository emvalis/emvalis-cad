// Köşe ekleme, köşe silme, objeyi noktadan kırma
Object.assign(TOOLS, {
  KE: ['Köşe ekle', 'Çizginin köşe eklenecek yerine tıklayın'],
  KS: ['Köşe sil', 'Silinecek köşeye tıklayın'],
  KR: ['Kır', 'Çizgi veya yayı kırılacağı noktadan tıklayın'],
});
Object.assign(KISA, { ke: 'KE', ks: 'KS', kr: 'KR' });
function ayakNokta(e, p) {
  const q = verts(e),
    h = near(q, p);
  return { i: h.i, p: lerp(q[h.i], q[h.i + 1], h.t) };
}
// Her işlem yeni köşe/obje listesi döndürür; yapılamıyorsa hata metni
function koseEkle(e, i, p) {
  if (e.p.some((v) => dist(v, p) < 0.001)) return 'Bu noktada zaten köşe var';
  const k = [...e.p];
  k.splice(i + 1, 0, [p[0], p[1], p[2] || 0]);
  return [{ ...e, p: k }];
}
function koseSil(e, i) {
  if (e.p.length <= (e.closed ? 3 : 2)) return 'Daha fazla köşe silinemez';
  return [{ ...e, p: e.p.filter((v, j) => j != i) }];
}
function kir(e, p) {
  if (e.t == 'A') {
    const t = norm(Math.atan2(p[1] - e.p[0][1], p[0] - e.p[0][0])),
      d = norm(t - e.a0),
      boy = norm(e.a1 - e.a0);
    if (!(d > 1e-6 && d < boy - 1e-6)) return 'Yayın uçları arasında bir yer tıklayın';
    return [
      { ...e, a1: t },
      { ...e, p: [[...e.p[0]]], a0: t },
    ];
  }
  const { i, p: n } = ayakNokta(e, p),
    temiz = (k) => k.filter((v, j) => !j || dist(v, k[j - 1]) > 0.001);
  if (e.closed) {
    const k = temiz([n, ...e.p.slice(i + 1), ...e.p.slice(0, i + 1), n]);
    return [{ ...e, p: k, closed: false }];
  }
  const a = temiz([...e.p.slice(0, i + 1), n]),
    b = temiz([n, ...e.p.slice(i + 1)]);
  if (a.length < 2 || b.length < 2) return 'Uç noktadan kırılamaz';
  return [
    { ...e, p: a },
    { ...e, p: b },
  ];
}
{
  const onceki = cv.onpointerdown;
  cv.onpointerdown = (v) => {
    if (!['KE', 'KS', 'KR'].includes(tool) || v.button != 0) return onceki(v);
    const a = v.offsetX,
      b = v.offsetY,
      e = hit(a, b),
      ipucu = (t) => ($('#hint').textContent = t);
    if (!e || !(e.t == 'L' || (tool == 'KR' && e.t == 'A')))
      return ipucu(
        tool == 'KR' ? 'Bir çizgi, alan veya yay tıklayın' : 'Bir çizgi veya alan tıklayın',
      );
    let s;
    const q = snapped(a, b);
    if (tool == 'KE') {
      const h = ayakNokta(e, U(a, b));
      s = koseEkle(e, h.i, q.s ? q : h.p);
    } else if (tool == 'KS') {
      const i = e.p.findIndex((p) => {
        const [x, y] = S(p);
        return Math.hypot(x - a, y - b) < 10;
      });
      if (i < 0) return ipucu('Bir köşenin üzerine tıklayın');
      s = koseSil(e, i);
    } else s = kir(e, q);
    if (typeof s == 'string') return ipucu(s);
    mark();
    D.e.splice(D.e.indexOf(e), 1, ...s);
    sel.clear();
    refresh();
    ipucu(TOOLS[tool][1]);
  };
  for (const t of ['KE', 'KS', 'KR']) komutEkle('Düzenle', TOOLS[t][0], t, 'Düzenle', 'Köşe');
}
