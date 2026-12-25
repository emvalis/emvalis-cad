// DZ-01: referansla döndür/ölçekle, aslını koruyarak aynala, çoklu kopyala
Object.assign(TOOLS, {
  RD: ['Referansla döndür', 'Merkez, referans noktası, sonra referansın yeni yönü'],
  RO: ['Referansla ölçekle', 'Merkez, referans noktası, sonra referansın yeni uzaklığı'],
  MK: ['Aynala (aslını koru)', 'Ayna ekseninin iki noktasını verin'],
  CK: ['Çoklu kopyala', 'Baz noktası, sonra hedefler (Enter veya Esc: bitir)'],
});
// verilen noktalardan objeDonustur parametreleri: [f, k, ang, flip]; tanımsızsa null
function donusumHesapla(arac, [a, b, c]) {
  if (!b || dist(a, b) < 0.001) return null;
  if (arac == 'CK') return [(p) => [p[0] + b[0] - a[0], p[1] + b[1] - a[1], p[2]], 1, (x) => x, false];
  const yon = (p) => Math.atan2(p[1] - a[1], p[0] - a[0]);
  if (arac == 'MK') {
    const f = yon(b),
      co = Math.cos(2 * f),
      si = Math.sin(2 * f);
    return [(p) => [a[0] + (p[0] - a[0]) * co + (p[1] - a[1]) * si, a[1] + (p[0] - a[0]) * si - (p[1] - a[1]) * co, p[2]], 1, (x) => 2 * f - x, true];
  }
  if (!c || dist(a, c) < 0.001) return null;
  if (arac == 'RD') {
    const t = yon(c) - yon(b),
      co = Math.cos(t),
      si = Math.sin(t);
    return [(p) => [a[0] + (p[0] - a[0]) * co - (p[1] - a[1]) * si, a[1] + (p[0] - a[0]) * si + (p[1] - a[1]) * co, p[2]], 1, (x) => x + t, false];
  }
  const k = dist(a, c) / dist(a, b);
  return [(p) => [a[0] + (p[0] - a[0]) * k, a[1] + (p[1] - a[1]) * k, p[2]], k, (x) => x, false];
}
const DONUSUM_ARAC = { RD: 3, RO: 3, MK: 2, CK: 2 };
for (const [t, adet] of Object.entries(DONUSUM_ARAC)) {
  ARAC[t] = (p) => {
    if (!sel.size) return setTool('sec');
    if (pts.length && dist(pts[0], p) < 0.001) {
      $('#hint').textContent = 'Bu nokta ilk noktayla aynı, alınmadı';
      return;
    }
    pts.push(p);
    if (pts.length < adet) return draw();
    const [f, k, ang, flip] = donusumHesapla(t, pts),
      asil = new Set(sel),
      baz = pts[0];
    transform(f, k, ang, flip, t == 'MK' || t == 'CK');
    if (t == 'CK') {
      // asıl seçim korunur, aynı baz noktasıyla sıradaki kopya beklenir
      sel = asil;
      setTool('CK');
      pts = [baz];
      draw();
    }
  };
  komutEkle('Düzenle', TOOLS[t][0], t, 'Düzenle', 'Dönüştür');
}
// canlı önizleme: imleç son noktaymış gibi dönüştürülmüş kopyalar
olay.dinle('cizildi', () => {
  if (!DONUSUM_ARAC[tool] || !mouse || pts.length != DONUSUM_ARAC[tool] - 1 || sel.size > 2000) return;
  const d = donusumHesapla(tool, [...pts, mouse]);
  if (!d) return;
  g.save();
  g.strokeStyle = g.fillStyle = '#f59e0b';
  g.setLineDash([6, 4]);
  for (const e of sel) {
    const n = structuredClone(e);
    objeDonustur(n, ...d);
    for (const l of secimCizgileri(n)) {
      if (l.length == 1) {
        const [x, y] = S(l[0]);
        g.strokeRect(x - 3, y - 3, 6, 6);
        continue;
      }
      g.beginPath();
      l.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
      g.stroke();
    }
  }
  g.restore();
});
