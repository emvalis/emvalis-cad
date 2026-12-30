// NY-04 toplu yazı araçları
const seciliYazilar = () => [...sel].filter((e) => e.t == 'T' && !kilitliObje(e));
async function yaziToplu(baslik, alanlar, islem) {
  const liste = seciliYazilar();
  if (!liste.length) return bildir('Önce yazıları seçin.');
  const v = await form(baslik, alanlar);
  if (!v) return;
  const isler = liste.map((e, i) => islem(e, v, liste[0], i)).filter(Boolean);
  if (!isler.length) return bildir('Değişen yazı yok.');
  mark();
  isler.forEach((f) => f());
  refresh();
}
// metindeki SON sayıyı artırır; baştaki sıfırlar ve ondalık basamak sayısı korunur
function sayiArtir(metin, artis) {
  return metin.replace(/(\d+)([.,]\d+)?(?=\D*$)/, (_, tam, ondalik = '') => {
    const hane = Math.max(ondalik.length - 1, 0, (String(artis).split('.')[1] || '').length),
      s = Math.max(0, parseFloat(tam + ondalik.replace(',', '.')) + artis).toFixed(hane),
      [a, b] = s.split('.');
    return a.padStart(tam[0] == '0' ? tam.length : 1, '0') + (b ? (ondalik[0] || '.') + b : '');
  });
}
const metinDegistir = (e, yeni) => yeni !== e.text && (() => (e.text = yeni));
const yaziHizala = () =>
  yaziToplu('Yazı hizala (ilk seçilene göre)', [{ ad: 'Hiza', secenek: ['alt alta (aynı Y)', 'yan yana (aynı X)'] }], (e, [h], ilk) => {
    const k = h.startsWith('alt') ? 0 : 1;
    return e !== ilk && (() => (e.p = [e.p[0].map((v, i) => (i == k ? ilk.p[0][k] : v))]));
  });
const yaziHarf = () =>
  yaziToplu('Büyük / küçük harf', [{ ad: 'Dönüşüm', secenek: ['BÜYÜK HARF', 'küçük harf'] }], (e, [d]) =>
    metinDegistir(e, d.startsWith('B') ? e.text.toLocaleUpperCase('tr') : e.text.toLocaleLowerCase('tr')),
  );
const yaziArtir = () =>
  yaziToplu('Yazıdaki sayıyı artır', [{ ad: 'Artış (eksi: azaltır)', deger: 1 }], (e, [a]) => {
    const n = num_(a);
    return Number.isFinite(n) && metinDegistir(e, sayiArtir(e.text, n));
  });
const yaziEk = () =>
  yaziToplu(
    'Ön / son ek',
    [
      { ad: 'Ön ek', deger: '', bos: true },
      { ad: 'Son ek', deger: '', bos: true },
    ],
    (e, [on, son]) => metinDegistir(e, on + e.text + son),
  );
// objeye paralel: önce yazılar seçilir, sonra obje tıklanır
let dondurulecek = [];
function yaziParalel() {
  const liste = seciliYazilar();
  if (!liste.length) return bildir('Önce yazıları seçin.');
  setTool('YP');
  dondurulecek = liste;
}
TOOLS.YP = ['Yazıyı objeye paralel döndür', 'Yazıların paralel olacağı çizgi, yay veya daireyi tıklayın'];
ARAC.YP = (p) => {
  const h = hit(...S(p));
  if (!h || !(h.t == 'L' || h.t == 'XL' || h.r)) return void ($('#hint').textContent = 'Bir çizgi, yay veya daire tıklayın');
  mark();
  for (const e of dondurulecek.filter((e) => D.e.includes(e))) {
    let aci;
    if (h.r) aci = Math.atan2(e.p[0][1] - h.p[0][1], e.p[0][0] - h.p[0][0]) + Math.PI / 2;
    else {
      const q = h.t == 'XL' ? h.p : verts(h),
        { i } = near(q, e.p[0]);
      aci = Math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0]);
    }
    if (aci > Math.PI / 2 + 1e-9) aci -= Math.PI; // yazı ters okunmasın
    if (aci <= -Math.PI / 2 + 1e-9) aci += Math.PI;
    e.rot = (aci * 200) / Math.PI;
  }
  setTool('sec');
  refresh();
};
for (const [ad, f] of [
  ['Yazı hizala', yaziHizala],
  ['Yazıyı objeye paralel döndür', yaziParalel],
  ['Büyük / küçük harf', yaziHarf],
  ['Sayı artır', yaziArtir],
  ['Ön / son ek', yaziEk],
])
  komutEkle('Objeler', ad, f, 'Giriş', 'Düzenleme');
