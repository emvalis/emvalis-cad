// CZ-04 paralel: noktadan geçen, çoklu ve iki yana
let paralelObje = null; // ilk tıklamada seçilen obje (Esc seçimi temizleyince geçersizleşir)
const paraleleUygun = (e) => e && (e.t == 'L' || e.t == 'XL' || e.r);
// p noktasının objeye dik uzaklığı (daire ve yayda yarıçap farkı)
function paralelUzaklik(e, p) {
  if (e.r) return Math.abs(dist(e.p[0], p) - e.r);
  const q = verts(e),
    { i } = near(q, p),
    a = q[i],
    b = q[i + 1];
  return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / (dist(a, b) || 1);
}
// offset() ortak paralel aralığını (od) kullanır; burada geçici olarak değiştirilir
function paralelUret(e, d, p, taraf) {
  const eski = od;
  od = d;
  const n = offset(e, p, taraf);
  od = eski;
  return n;
}
function paralelEkle(liste) {
  const yeni = liste.filter(Boolean);
  if (!yeni.length) return bildir('Paralel alınamadı.');
  mark(); // hepsi tek adımda geri alınır
  D.e.push(...yeni);
  refresh();
}
// taraf: tıklanan nokta (iki yana için null)
async function paralelCoklu(e, p) {
  const v = await form(p ? 'Çoklu paralel' : 'İki yana paralel', [
    { ad: 'Aralık (m)', deger: od || 1, hatirla: (v) => sayi(v) > 0 },
    { ad: p ? 'Adet' : 'Her yana adet', deger: p ? 3 : 1, hatirla: (v) => Number.isInteger(sayi(v)) && sayi(v) > 0 },
  ]);
  if (!v) return;
  const d = num_(v[0]),
    n = num_(v[1]);
  if (!(d > 0) || !Number.isInteger(n) || n < 1 || n > 500) return bildir('Aralık sıfırdan büyük, adet 1 ile 500 arasında olmalı.');
  const liste = [];
  for (let i = 1; i <= n; i++)
    for (const taraf of p ? [undefined] : [1, -1]) liste.push(paralelUret(e, d * i, p || e.p[0], taraf));
  paralelEkle(liste);
}
for (const [kod, ad, ipucu] of [
  ['ON', 'Noktadan paralel', 'Objeyi, sonra paralelin geçeceği noktayı tıklayın'],
  ['PC', 'Çoklu paralel', 'Objeyi, sonra tarafını tıklayın; aralık ve adet sorulur'],
  ['OI', 'İki yana paralel', 'Objeyi tıklayın; aralık ve adet sorulur'],
]) {
  TOOLS[kod] = [ad, ipucu];
  ARAC[kod] = async (p) => {
    let e = paralelObje && sel.has(paralelObje) && D.e.includes(paralelObje) ? paralelObje : null;
    if (!e) {
      e = hit(...S(p));
      if (!paraleleUygun(e)) return void ($('#hint').textContent = 'Bir çizgi, alan, yay veya daire tıklayın');
      paralelObje = e;
      sel = new Set([e]);
      draw();
      if (kod != 'OI') return;
    }
    paralelObje = null;
    sel.clear();
    draw();
    if (kod == 'ON') {
      const d = paralelUzaklik(e, p);
      if (d < 0.001) return bildir('Nokta objenin üzerinde; paralel alınamadı.');
      return paralelEkle([paralelUret(e, d, p)]);
    }
    await paralelCoklu(e, kod == 'PC' ? p : null);
  };
  komutEkle('Objeler', ad, kod, 'Giriş', 'Düzenleme');
}
olay.dinle('arac-istendi', () => (paralelObje = null));
