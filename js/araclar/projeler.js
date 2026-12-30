// A10 adlı projeler ve projeler arası pano
const depo = (mod = 'readonly') => vt.transaction('proje', mod).objectStore('proje');
const projeAdlari = async () => (await istek(depo().getAllKeys())).filter((k) => k.startsWith('p:')).map((k) => k.slice(2));
// karşılama ekranındaki "son projeler" sırası (en yeni başta)
function sonProjeler() {
  try {
    const l = JSON.parse(localStorage.getItem('emvalis-son-projeler'));
    return Array.isArray(l) ? l : [];
  } catch {
    return [];
  }
}
const sonProjeEkle = (ad) => yaz('emvalis-son-projeler', JSON.stringify([ad, ...sonProjeler().filter((x) => x != ad)].slice(0, 20)));
async function projeYaz(ad) {
  D.ad = ad;
  await istek(depo('readwrite').put(D, 'p:' + ad));
  sonProjeEkle(ad);
  refresh();
}
async function projeGec(ad) {
  const yeni = ad ? await istek(depo().get('p:' + ad)) : { ly: [{ n: '0', c: '#ffffff', v: true }], e: [] };
  if (!yeni) throw 'Proje bulunamadı';
  kaydetSimdi();
  D = yeni;
  if (ad) sonProjeEkle(ad);
  // geri alma geçmişi projeye özeldir
  hist.length = redo.length = 0;
  sel.clear();
  refresh();
  fit();
}
async function projeler() {
  if (!vt) throw 'Bu tarayıcıda proje deposu açılamadı';
  const adlar = await projeAdlari();
  const v = await form(`Projelerim (açık: ${D.ad || 'adsız'})`, [
    { ad: 'İşlem', secenek: ['farklı kaydet', 'aç', 'yeni proje', 'sil'] },
    { ad: 'Kayıtlı proje (aç / sil)', secenek: adlar.length ? adlar : ['-'] },
    { ad: 'Yeni ad (farklı kaydet)', deger: D.ad || 'proje' },
  ]);
  if (!v) return;
  const [is, sec, ad] = v;
  if (is == 'farklı kaydet') {
    if (ad != D.ad && adlar.includes(ad) && !(await onay(`“${ad}” zaten var. Üzerine yazılsın mı?`))) return;
    return projeYaz(ad);
  }
  if (is == 'sil') {
    if (sec == '-' || !(await onay(`“${sec}” silinsin mi?`))) return;
    await istek(depo('readwrite').delete('p:' + sec));
    if (D.ad == sec) delete D.ad;
    return;
  }
  if (is == 'aç' && sec == '-') return;
  if (!D.ad && D.e.length && !(await onay('Açık proje adsız: devam edilirse kaybolur. Devam edilsin mi?'))) return;
  await projeGec(is == 'aç' ? sec : null);
}
function panoKopyala() {
  if (!sel.size) return bildir('Önce obje seçin.');
  const e = [...sel];
  try {
    localStorage.setItem('pano', JSON.stringify({ e, ly: D.ly.filter((l) => e.some((o) => o.layer == l.n)) }));
    $('#hint').textContent = `${e.length} obje panoya alındı`;
  } catch {
    bildir('Seçim pano için çok büyük.');
  }
}
function panoYapistir() {
  const p = JSON.parse(localStorage.getItem('pano') || 'null');
  if (!p) return bildir('Pano boş.');
  mark();
  for (const l of p.ly) if (!D.ly.some((x) => x.n == l.n)) D.ly.push(l);
  D.e.push(...p.e);
  sel = new Set(p.e);
  refresh();
}
addEventListener('keydown', (v) => {
  const k = v.key.toLowerCase(),
    yazi = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && document.activeElement.value;
  if (!(v.ctrlKey || v.metaKey) || yazi || document.querySelector('dialog[open]') || !'cv'.includes(k) || (k == 'c' && !sel.size)) return;
  v.preventDefault();
  k == 'c' ? panoKopyala() : panoYapistir();
});
komutEkle('Proje', 'Projelerim', projeler, 'Proje', 'Dosya');
komutEkle('Düzenle', 'Panoya kopyala', async () => panoKopyala(), 'Düzenle', 'Pano');
komutEkle('Düzenle', 'Panodan yapıştır', async () => panoYapistir(), 'Düzenle', 'Pano');
