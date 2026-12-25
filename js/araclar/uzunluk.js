// DZ: açık çizgi ve yayda uzunluk değiştirme; tıklanan uç hareket eder
TOOLS.UD = ['Uzunluk değiştir', 'Çizgi veya yayın değişecek ucuna yakın tıklayın'];
const cizgiBoyu = (e) => (e.t == 'A' ? e.r * norm(e.a1 - e.a0) : e.p.slice(1).reduce((s, q, i) => s + dist(e.p[i], q), 0));
const ucBasta = (e, p) => {
  if (e.t == 'A') return norm(Math.atan2(p[1] - e.p[0][1], p[0] - e.p[0][0]) - e.a0) < norm(e.a1 - e.a0) / 2;
  const h = near(e.p, p);
  return h.i + h.t < (e.p.length - 1) / 2;
};
// metin: "+5" ekle, "-2" kısalt, "12" yeni toplam. Yeni obje veya hata metni döner
function uzunlukDegistir(e, p, metin) {
  const m = String(metin).trim().replace(',', '.'),
    n = m ? Number(m) : NaN;
  if (!Number.isFinite(n)) return 'Sayı okunamadı';
  const eski = cizgiBoyu(e),
    yeni = /^[+-]/.test(m) ? eski + n : n,
    fark = yeni - eski,
    bas = ucBasta(e, p);
  if (!(yeni >= 0.001)) return 'Yeni uzunluk sıfırdan büyük olmalı';
  if (e.t == 'A') {
    if (yeni / e.r >= TAU) return 'Yay tam daireyi aşamaz';
    const d = fark / e.r;
    return bas ? { ...e, a0: norm(e.a0 - d) } : { ...e, a1: norm(e.a1 + d) };
  }
  const q = bas ? [...e.p].reverse() : [...e.p],
    uc = q.at(-1),
    onceki = q.at(-2),
    son = dist(onceki, uc);
  if (son < 0.001 || son + fark < 0.001) return `Uçtaki kenar ${son.toFixed(3)} m: bundan fazla kısaltılamaz`;
  const v = lerp(onceki, uc, (son + fark) / son);
  // uzatmada uç kotu korunur, kısaltmada kenar üzerinden hesaplanır
  if (fark > 0) v[2] = uc[2] || 0;
  q[q.length - 1] = v;
  return { ...e, p: bas ? q.reverse() : q };
}
{
  const onceki = cv.onpointerdown;
  cv.onpointerdown = async (v) => {
    if (tool != 'UD' || v.button != 0) return onceki(v);
    const e = hit(v.offsetX, v.offsetY),
      ipucu = (t) => ($('#hint').textContent = t);
    if (!e || e.olcu || !(e.t == 'A' || (e.t == 'L' && !e.closed))) return ipucu('Açık bir çizgi veya yay tıklayın');
    const p = U(v.offsetX, v.offsetY);
    sel = new Set([e]);
    draw();
    const m = await sor(`Şu an ${cizgiBoyu(e).toFixed(3)} m. +ekle, -kısalt veya yeni toplam (m)`, '');
    sel.clear();
    draw();
    if (m === null || !D.e.includes(e)) return ipucu(TOOLS.UD[1]);
    const s = uzunlukDegistir(e, p, m);
    if (typeof s == 'string') return ipucu(s);
    mark();
    D.e[D.e.indexOf(e)] = s;
    refresh();
    ipucu(TOOLS.UD[1]);
  };
}
komutEkle('Düzenle', TOOLS.UD[0], 'UD', 'Düzenle', 'Geometri');
