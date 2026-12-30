// C1 obje stili, C5 yazı stili, C6 nokta görünümü
const RENKLER = { kırmızı: '#ff0000', sarı: '#ffff00', yeşil: '#00ff00', camgöbeği: '#00ffff', mavi: '#0000ff', mor: '#ff00ff', beyaz: '#ffffff', turuncu: '#ff7f00', gri: '#808080' };
const FONTLAR = ['sans-serif', 'serif', 'monospace', 'Arial', 'Times New Roman'];
const YAZI = { h: 0, font: 'sans-serif', hiza: 'sol', gen: 1 };

async function objeStili() {
  const s = [...sel];
  if (!s.length) throw 'Önce obje seçin';
  const sec = (ad, l) => ({ ad, secenek: ['değiştirme', 'tabakadan', ...l], deger: 'değiştirme' });
  const v = await form(`Obje stili (${s.length} obje)`, [
    sec('Renk', Object.keys(RENKLER)),
    sec('Çizgi tipi', Object.keys(DASH)),
    sec('Kalınlık', [1, 2, 3, 4, 5, 6, 7, 8]),
  ]);
  if (!v) return;
  mark();
  ['renk', 'tip', 'kal'].forEach((k, i) => {
    if (v[i] == 'değiştirme') return;
    for (const e of s)
      if (v[i] == 'tabakadan') delete e[k];
      else e[k] = k == 'renk' ? RENKLER[v[i]] : k == 'kal' ? +v[i] : v[i];
  });
  sel.clear();
  refresh();
}

const yaziAlanlari = (d) => [
  { ad: 'Yükseklik (m, 0: sabit boy)', deger: d.h || 0 },
  { ad: 'Yazı tipi', secenek: FONTLAR, deger: d.font || 'sans-serif' },
  { ad: 'Hizalama', secenek: ['sol', 'orta', 'sağ'], deger: d.hiza || 'sol' },
  { ad: 'Genişlik katsayısı', deger: d.gen || 1 },
];
function yaziOku([h, font, hiza, gen]) {
  const g_ = num_(gen);
  if (!(g_ > 0)) throw 'Genişlik sıfırdan büyük olmalı';
  return { h: Math.max(0, num_(h)), font, hiza, gen: g_ };
}
async function yaziStili() {
  const s = [...sel].filter((e) => e.t == 'T' && !kilitliObje(e));
  if (!s.length) throw 'Önce kilitli olmayan bir yazı seçin';
  const v = await form(`Yazı stili (${s.length} yazı)`, yaziAlanlari(s[0]));
  if (!v) return;
  const o = yaziOku(v);
  mark();
  // elle verilen biçim, yazıyı adlı stilden ayırır
  for (const e of s) {
    Object.assign(e, o);
    delete e.stil;
  }
  refresh();
}
ARAC.T = async (p) => {
  const ad = D.ystil?.[D.ystilEtkin] ? D.ystilEtkin : null,
    stil = ad && D.ystil[ad];
  const v = await form(ad ? `Yazı (stil: ${ad})` : 'Yazı', [{ ad: 'Metin (Enter: yeni satır)', cok: true }, ...yaziAlanlari(stil || YAZI)]);
  if (!v || !v[0]) return;
  try {
    const o = yaziOku(v.slice(1));
    // stil biçimi değiştirilmeden kullanıldıysa yazı stile bağlı kalır
    const bagli = stil && Object.keys(o).every((k) => o[k] == stil[k]);
    if (!stil) Object.assign(YAZI, o);
    add({ t: 'T', p: [p], text: v[0], ...o, ...(bagli && { stil: ad }) });
  } catch (e) {
    bildir(e);
  }
};

async function noktaGorunumu() {
  const s = [...sel].filter((e) => e.t == 'P'),
    ac = (ad, k) => ({ ad, secenek: ['açık', 'kapalı'], deger: NG[k] ? 'açık' : 'kapalı' });
  const F = [
    ac('Nokta adı', 'ad'),
    ac('Kot', 'kot'),
    ac('Nokta kodu', 'kod'),
    ac('Açıklama', 'acik'),
    { ad: 'Yazı boyu (piksel)', deger: NG.boy },
    { ad: 'Yatay kaydırma (piksel)', deger: NG.dx },
    { ad: 'Düşey kaydırma (piksel, eksi: yukarı)', deger: NG.dy },
  ];
  if (s.length) F.push({ ad: `Seçili ${s.length} noktanın kodu (-: değiştirme, boşalt: yok)`, deger: '-' });
  const form_ = form('Nokta görünümü', F);
  if (s.length) dlg.querySelectorAll('input')[3].required = false;
  const v = await form_;
  if (!v) return;
  const boy = num_(v[4]);
  if (!(boy > 0)) throw 'Yazı boyu sıfırdan büyük olmalı';
  Object.assign(NG, { ad: v[0] == 'açık', kot: v[1] == 'açık', kod: v[2] == 'açık', acik: v[3] == 'açık', boy, dx: num_(v[5]), dy: num_(v[6]) });
  yaz('nokta', JSON.stringify(NG));
  if (s.length && v[7] != '-') {
    mark();
    for (const e of s.filter((e) => !kilitliNokta(e))) v[7] ? (e.kod = v[7]) : delete e.kod;
    refresh();
  }
  draw();
  // Görünüm sekmesindeki işaret kutuları da güncellensin
  sekme(sekmeler.querySelector('.etkin')?.textContent || 'Giriş');
}

komutEkle('Düzenle', 'Obje stili', objeStili, 'Düzenle', 'Stil');
komutEkle('Objeler', 'Yazı stili', yaziStili, 'Düzenle', 'Stil');
komutEkle('Görünüm', 'Nokta görünümü', noktaGorunumu, 'Görünüm', 'Ekran');

// ST-01 adlı yazı stilleri: D.ystil = { ad: {h, font, hiza, gen} }, D.ystilEtkin = yeni yazıların stili
// Biçim yazının kendisinde de durur (çizim ve çıktılar değişmez); e.stil yalnız bağlantıdır.
KARE_EK.push({
  al: (k) => (k.ys = JSON.stringify([D.ystil || {}, D.ystilEtkin || ''])),
  kur: (k) => ([D.ystil, D.ystilEtkin] = JSON.parse(k.ys)),
});
// çizimdeki ve blok tanımlarındaki yazılar
const stilYazilari = (ad) =>
  [D.e, ...Object.values(D.blok || {}).map((b) => b.ic)].flat().filter((e) => e.t == 'T' && e.stil == ad);

async function yaziStiliDuzenle(ad) {
  const s = ad ? D.ystil[ad] : YAZI;
  const v = await form(ad ? `Yazı stili: ${ad}` : 'Yeni yazı stili', [{ ad: 'Stil adı', deger: ad || '' }, ...yaziAlanlari(s)]);
  if (!v) return;
  const yeniAd = v[0],
    o = yaziOku(v.slice(1));
  if (!yeniAd || yeniAd == '__proto__') throw 'Geçerli bir stil adı yazın';
  if (yeniAd != ad && Object.hasOwn(D.ystil || {}, yeniAd)) throw 'Bu adda bir stil var: ' + yeniAd;
  const yazilar = ad ? stilYazilari(ad) : [];
  mark();
  (D.ystil ||= {})[yeniAd] = o;
  if (ad && yeniAd != ad) delete D.ystil[ad];
  // kilitli tabakadaki yazının biçimi değişmez, stil bağlantısı kopar
  for (const e of yazilar) {
    if (layer(e.layer).kilit) delete e.stil;
    else Object.assign(e, o, { stil: yeniAd });
  }
  if (!ad || D.ystilEtkin == ad) D.ystilEtkin = yeniAd;
  refresh();
}

async function yaziStilleri() {
  const adlar = Object.keys(D.ystil || {});
  if (!adlar.length) return yaziStiliDuzenle(null);
  const secili = [...sel].filter((e) => e.t == 'T' && !layer(e.layer).kilit),
    uygula = secili.length ? `${secili.length} seçili yazıya uygula ve etkin yap` : 'etkin yap',
    islemler = [uygula, 'düzenle', 'yeni stil', 'sil', 'stilsiz yaz'];
  const v = await form(`Yazı stilleri (etkin: ${D.ystilEtkin || 'yok'})`, [
    { ad: 'Stil', secenek: adlar, deger: adlar.includes(D.ystilEtkin) ? D.ystilEtkin : adlar[0] },
    { ad: 'İşlem', secenek: islemler },
  ]);
  if (!v) return;
  const [ad, islem] = v;
  if (islem == 'düzenle') return yaziStiliDuzenle(ad);
  if (islem == 'yeni stil') return yaziStiliDuzenle(null);
  if (islem == 'sil') {
    if (!(await onay(`“${ad}” silinsin mi? Yazıların görünümü değişmez.`))) return;
    mark();
    for (const e of stilYazilari(ad)) delete e.stil;
    delete D.ystil[ad];
    if (D.ystilEtkin == ad) D.ystilEtkin = '';
  } else if (islem == 'stilsiz yaz') {
    mark();
    D.ystilEtkin = '';
  } else {
    mark();
    D.ystilEtkin = ad;
    for (const e of secili) Object.assign(e, D.ystil[ad], { stil: ad });
  }
  refresh();
}
komutEkle('Objeler', 'Yazı stilleri', yaziStilleri, 'Düzenle', 'Stil');
