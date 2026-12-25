// PR-01..03: dosyaya kaydetme uyarısı, otomatik yedekler, şablonlar
const YEDEK_SAYISI = 10;
let dosyayaKaydedilmedi = false,
  sonYedek = '';

olay.dinle('isaretlendi', () => (dosyayaKaydedilmedi = true));
$('#save').addEventListener('click', () => (dosyayaKaydedilmedi = false));
addEventListener('beforeunload', (v) => {
  if (dosyayaKaydedilmedi && D.e.length) v.preventDefault();
});

const anahtarlar = async (on) => (await istek(depo().getAllKeys())).filter((k) => String(k).startsWith(on)).sort();

// boş ya da son yedekten beri değişmemiş çizim yedeklenmez
async function yedekAl() {
  if (!vt || !D.e.length) return;
  const imza = JSON.stringify([D.ad, D.ly, D.e, D.blok, D.tdurum, D.ostil, D.ostilEtkin, D.ystil, D.ystilEtkin, D.ctip]);
  if (imza == sonYedek) return;
  await istek(depo('readwrite').put(D, 'y:' + new Date().toISOString()));
  sonYedek = imza;
  const l = await anahtarlar('y:');
  for (const k of l.slice(0, -YEDEK_SAYISI)) await istek(depo('readwrite').delete(k));
}
setInterval(() => yedekAl().catch(() => kayitUyar()), 5 * 60 * 1000);

// açık çizimin yerine verileni koyar
function cizimDegistir(yeni) {
  D = yeni;
  hist.length = redo.length = 0;
  sel.clear();
  refresh();
  fit();
}

async function yedekKurtar() {
  if (!vt) throw 'Bu tarayıcıda depo açılamadı';
  const l = (await anahtarlar('y:')).reverse();
  if (!l.length) return bildir('Henüz yedek yok. Yedekler 5 dakikada bir alınır.');
  const adlar = l.map((k) => new Date(k.slice(2)).toLocaleString('tr-TR'));
  const v = await form('Yedekten kurtar', [{ ad: 'Yedek (tarih ve saat)', secenek: adlar }]);
  if (!v) return;
  const yedek = await istek(depo().get(l[adlar.indexOf(v[0])]));
  await yedekAl(); // şimdiki hali de kaybolmasın
  cizimDegistir(yedek);
}
komutEkle('Objeler', 'Yedekten kurtar', yedekKurtar, 'Proje', 'Yedek ve birleştirme');

async function sablon() {
  if (!vt) throw 'Bu tarayıcıda depo açılamadı';
  const l = (await anahtarlar('s:')).map((k) => k.slice(2));
  const v = await form('Şablon', [
    { ad: 'İşlem', secenek: ['şablon olarak kaydet', 'şablondan yeni çizim'] },
    { ad: 'Kayıtlı şablon', secenek: l.length ? l : ['-'] },
    { ad: 'Yeni şablon adı', deger: 'şablon' },
  ]);
  if (!v) return;
  if (v[0] == 'şablon olarak kaydet') {
    const ad = v[2].trim();
    if (!ad) throw 'Şablon adı gerekli';
    if (l.includes(ad) && !(await onay(`“${ad}” şablonu var. Üzerine yazılsın mı?`))) return;
    await istek(depo('readwrite').put({ ly: D.ly, ayar: D.ayar, surum: D.surum, ctip: D.ctip, ystil: D.ystil, ostil: D.ostil }, 's:' + ad));
    return bildir('Şablon kaydedildi.');
  }
  if (v[1] == '-') throw 'Kayıtlı şablon yok';
  const s = await istek(depo().get('s:' + v[1]));
  await yedekAl();
  cizimDegistir({ ...s, e: [] });
}
komutEkle('Objeler', 'Şablon', sablon, 'Proje', 'Yedek ve birleştirme');
