// DZ-08: çizim sırası. D.e dizisinin sonu en üstte çizilir (resimler her zaman altta kalır).
const kutuHesapla = (liste) => {
  const n = liste.flatMap((e) => secimCizgileri(e).flat()),
    k = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
  for (const [y, x] of n) {
    k[0] = Math.min(k[0], y);
    k[1] = Math.min(k[1], x);
    k[2] = Math.max(k[2], y);
    k[3] = Math.max(k[3], x);
  }
  return k;
};
const kutuDegiyor = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
// yon: 'en-on' | 'en-arka' | 'on' | 'arka'. Tek adım, seçimle örtüşen ilk objenin önüne/arkasına geçer
function cizimSirasi(yon) {
  const secili_ = D.e.filter((e) => sel.has(e));
  if (!secili_.length) throw 'Önce obje seçin';
  const diger = D.e.filter((e) => !sel.has(e));
  let yer;
  if (yon == 'en-on') yer = diger.length;
  else if (yon == 'en-arka') yer = 0;
  else {
    const kutu = kutuHesapla(secili_),
      ortusur = (e) => !sel.has(e) && layer(e.layer).v && kutuDegiyor(kutu, kutuHesapla([e])),
      ileri = yon == 'on',
      i = ileri ? D.e.findLastIndex((e) => sel.has(e)) : D.e.findIndex((e) => sel.has(e)),
      hedef = ileri ? D.e.slice(i + 1).find(ortusur) : D.e.slice(0, i).findLast(ortusur);
    if (!hedef) return false;
    yer = diger.indexOf(hedef) + (ileri ? 1 : 0);
  }
  const yeni = [...diger.slice(0, yer), ...secili_, ...diger.slice(yer)];
  if (yeni.every((e, i) => e === D.e[i])) return false;
  mark();
  D.e = yeni;
  refresh();
  return true;
}
for (const [ad, yon] of [
  ['En öne getir', 'en-on'],
  ['En arkaya gönder', 'en-arka'],
  ['Bir öne al', 'on'],
  ['Bir arkaya al', 'arka'],
])
  komutEkle(
    'Düzenle',
    ad,
    async () => {
      if (!cizimSirasi(yon)) $('#hint').textContent = 'Sıra değişmedi';
    },
    'Düzenle',
    'Çizim sırası',
  );
