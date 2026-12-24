// Dizi kopyalama (satır/sütun, dairesel) ve esnetme
Object.assign(TOOLS, { ES: ['Esnet', 'Pencerenin iki köşesi, sonra baz noktası ve hedef'] });
Object.assign(KISA, { es: 'ES' });
function diziEkle(liste) {
  const ad = new Set(D.e.map((e) => e.name));
  for (const n of liste) delete n.kilit;
  for (const n of liste)
    if (n.t == 'P' && n.name) {
      let y = n.name,
        i = 1;
      while (ad.has(y)) y = /^\d+$/.test(n.name) ? String(+n.name + i++) : n.name + '_' + i++;
      n.name = y;
      ad.add(y);
    }
  mark();
  D.e.push(...liste);
  sel = new Set(liste);
  refresh();
}
function diziKopyala(fler) {
  const s = [...sel];
  if (!s.length) throw 'Önce obje seçin';
  if (s.length * fler.length > 20000) throw 'Çok fazla kopya (en çok 20000 obje)';
  diziEkle(
    fler.flatMap((f) => {
      const kopya = s.map((e) => dxfDonustur(structuredClone(e), f));
      grupYenile(kopya);
      return kopya;
    }),
  );
}
async function diziDik() {
  if (!sel.size) throw 'Önce obje seçin';
  const v = await form('Satır / sütun dizisi', [
    'Sütun sayısı (Y yönü)',
    'Satır sayısı (X yönü)',
    'Sütun aralığı dY (m)',
    'Satır aralığı dX (m)',
  ]);
  if (!v) return;
  const [ns, nr, dy, dx] = v.map(num_);
  if (!(
    Number.isInteger(ns) &&
    Number.isInteger(nr) &&
    ns > 0 &&
    nr > 0 &&
    ns * nr > 1 &&
    ns * nr <= 2000
  ))
    throw 'Sayılar tam olmalı (toplam 2-2000)';
  const f = [];
  for (let i = 0; i < ns; i++)
    for (let j = 0; j < nr; j++)
      if (i || j) f.push((p) => [p[0] + i * dy, p[1] + j * dx, p[2] || 0]);
  diziKopyala(f);
}
async function diziDaire() {
  if (!sel.size) throw 'Önce obje seçin';
  const v = await form('Dairesel dizi', [
    'Merkez (nokta adı veya Y,X)',
    'Toplam adet (asıl obje dahil)',
    'Doldurulacak açı (grad, saat yönünde; tam tur 400)',
  ]);
  if (!v) return;
  const c = nokta(v[0]),
    n = num_(v[1]),
    top = num_(v[2]);
  if (!(Number.isInteger(n) && n > 1 && n <= 2000 && top))
    throw 'Adet 2-2000, açı sıfırdan farklı olmalı';
  const adim = ((top / (Math.abs(top) >= 400 ? n : n - 1)) * Math.PI) / 200;
  diziKopyala(
    Array.from({ length: n - 1 }, (_, i) => {
      const co = Math.cos(adim * (i + 1)),
        si = Math.sin(adim * (i + 1));
      return (p) => {
        const y = p[0] - c[0],
          x = p[1] - c[1];
        return [c[0] + y * co + x * si, c[1] - y * si + x * co, p[2] || 0];
      };
    }),
  );
}
function esnet(a, b, dy, dx) {
  const ic = (p) =>
      p[0] >= Math.min(a[0], b[0]) &&
      p[0] <= Math.max(a[0], b[0]) &&
      p[1] >= Math.min(a[1], b[1]) &&
      p[1] <= Math.max(a[1], b[1]),
    git_ = (p) => (ic(p) ? [p[0] + dy, p[1] + dx, p[2] || 0] : p);
  const degisen = D.e.filter((e) => {
    const k = layer(e.layer);
    return k.v && !k.kilit && !kilitliNokta(e) && halkalar(e).flat().some(ic);
  });
  if (!degisen.length) return 0;
  mark();
  for (const e of degisen) noktaDonustur(e, git_);
  refresh();
  return degisen.length;
}
{
  ARAC.ES = (p) => {
    pts.push([p[0], p[1], p[2] || 0]);
    const [a, b, c, d] = pts;
    if (d) {
      const n = esnet(a, b, d[0] - c[0], d[1] - c[1]);
      pts = [];
      $('#hint').textContent = n ? n + ' obje esnetildi' : 'Pencerede köşe yok';
    } else
      $('#hint').textContent = ['İkinci pencere köşesi', 'Baz noktası', 'Hedef nokta'][
        pts.length - 1
      ];
    draw();
  };
  komutEkle('Düzenle', 'Dizi (satır/sütun)', diziDik, 'Düzenle', 'Dizi');
  komutEkle('Düzenle', 'Dairesel dizi', diziDaire, 'Düzenle', 'Dizi');
  komutEkle('Düzenle', 'Esnet', 'ES', 'Düzenle', 'Dizi');
}
