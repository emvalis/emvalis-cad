// KS-01 enlem / boylam. Değerler projenin kendi datumundadır (ITRF veya ED50)
const projeDilimi = () => (/^(ITRF|ED50)/.test(D.ayar?.sistem || '') ? tm(...sistem(D.ayar.sistem)) : null);
// "40.5", "40,5" veya "40 30 00.5"
function dereceOku(s) {
  const a = String(s).trim().split(/[\s°'"’”]+/).filter(Boolean).map((x) => Number(x.replace(',', '.')));
  if (!a.length || a.length > 3 || !a.every((x, i) => Number.isFinite(x) && (!i || (x >= 0 && x < 60)))) return NaN;
  return a[0] + (a[1] || 0) / 60 + (a[2] || 0) / 3600;
}
const cografiYazi = document.createElement('span');
cografiYazi.id = 'cografi';
$('#xy').after(cografiYazi);
cv.addEventListener('pointermove', () => {
  const d = mouse && projeDilimi();
  if (!d) return (cografiYazi.textContent = '');
  const [e, b] = d.geri(mouse[0], mouse[1]);
  cografiYazi.textContent = `  φ ${e.toFixed(6)}°  λ ${b.toFixed(6)}°`;
});
async function cografiNokta() {
  const d = projeDilimi();
  if (!d) return bildir('Önce durum çubuğundan projenin koordinat sistemini seçin.');
  const v = await form('Enlem / boylam ile nokta', [
    { ad: 'Enlem (derece veya derece dakika saniye)', deger: '' },
    { ad: 'Boylam', deger: '' },
    { ad: 'Nokta adı', deger: String(num) },
  ]);
  if (!v) return;
  const e = dereceOku(v[0]),
    b = dereceOku(v[1]);
  if (!(e >= 34 && e <= 44 && b >= 24 && b <= 47)) return bildir('Enlem / boylam Türkiye sınırları dışında veya okunamadı.');
  const [y, x] = d.ileri(e, b);
  mark();
  D.e.push({ t: 'P', layer: cur, p: [[y, x, 0]], name: v[2] });
  refresh();
  fit();
}
function cografiListe() {
  const d = projeDilimi(),
    noktalar = (sel.size ? [...sel] : D.e).filter((e) => e.t == 'P');
  if (!d) return bildir('Önce projenin koordinat sistemini seçin.');
  if (!noktalar.length) return bildir('Listelenecek nokta yok.');
  const satir = noktalar.map((n) => `${n.name || ''};${d.geri(n.p[0][0], n.p[0][1]).map((a) => a.toFixed(8)).join(';')}`);
  down('enlem-boylam.csv', '\ufeffNokta;Enlem;Boylam\r\n' + satir.join('\r\n'));
}
komutEkle('Hesap', 'Enlem / boylam ile nokta', () => cografiNokta().catch((e) => bildir(e)), 'Hesap', 'Saha');
komutEkle('Hesap', 'Enlem / boylam listesi', cografiListe, 'Hesap', 'Saha');
