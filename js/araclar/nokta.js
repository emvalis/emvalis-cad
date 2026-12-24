// VM-03 nokta açıklaması, sınıfı ve kilidi
// Nokta: { t:'P', ..., acik: metin, sinif: metin, kilit: true }
// Kilitli nokta seçilebilir, raporlanabilir ve kopyalanabilir; taşınamaz, silinemez, düzenlenemez.
// Projenin tamamını dönüştüren işlemler (datum / ortak nokta) kilitli noktaları da dönüştürür.
const SINIFLAR = ['-', 'Nirengi', 'Poligon', 'Nivelman', 'Detay', 'Aplikasyon', 'Sınır', 'Röper', 'Diğer'];
const kilitliNokta = (e) => e.t == 'P' && !!e.kilit;
// dışarıdan gelen listede olmayan sınıf kaybolmasın
const sinifSecenek = (s) => (s && !SINIFLAR.includes(s) ? [...SINIFLAR, s] : SINIFLAR);
function noktaAlanYaz(o, ad, deger) {
  if (deger && deger != '-') o[ad] = deger;
  else delete o[ad];
}
const kilitUyar = (n) => n && bildir(n + ' kilitli nokta değiştirilmedi.');

olay.dinle('bilgi', () => {
  const e = sel.size == 1 && [...sel][0];
  if (e && e.t == 'P')
    $('#info').textContent += [e.sinif && '\nSınıf: ' + e.sinif, e.acik && '\nAçıklama: ' + e.acik, e.kilit && '\nKİLİTLİ']
      .filter(Boolean)
      .join('');
});

turKaydet('P', {
  async ozellikler(e) {
    const s = form('Özellikler', [
      { ad: 'Tabaka', deger: e.layer, secenek: D.ly.map((l) => l.n) },
      { ad: 'Ad', deger: e.name || '-' },
      { ad: 'Kod', deger: e.kod || '-' },
      { ad: 'Açıklama (-: yok)', deger: e.acik || '-' },
      { ad: 'Sınıf', deger: e.sinif || '-', secenek: sinifSecenek(e.sinif) },
      { ad: 'Kilit', deger: e.kilit ? 'kilitli' : 'açık', secenek: ['açık', 'kilitli'] },
      { ad: 'Y', deger: f3(e.p[0][0]) },
      { ad: 'X', deger: f3(e.p[0][1]) },
      { ad: 'Z', deger: f3(e.p[0][2] || 0) },
    ]);
    dlg.querySelector('button[value=ok]').textContent = 'Uygula';
    const v = await s;
    if (!v) return;
    const o = structuredClone(e);
    // kilitli noktada yalnız kilit açılabilir; kilit bu pencerede açılıyorsa diğer değişiklikler de geçer
    if (e.kilit && v[5] == 'kilitli') throw 'Nokta kilitli. Değiştirmek için önce kilidi açın.';
    o.layer = v[0];
    o.name = v[1] == '-' ? '' : v[1];
    noktaAlanYaz(o, 'kod', v[2]);
    noktaAlanYaz(o, 'acik', v[3]);
    noktaAlanYaz(o, 'sinif', v[4]);
    if (v[5] == 'kilitli') o.kilit = true;
    else delete o.kilit;
    // yuvarlanmış gösterim, değiştirilmemiş koordinatı bozmasın
    o.p = [[0, 1, 2].map((i) => (v[6 + i] == f3(e.p[0][i] || 0) ? e.p[0][i] || 0 : num_(v[6 + i])))];
    mark();
    ensure(o.layer);
    D.e[D.e.indexOf(e)] = o;
    sel = new Set([o]);
    refresh();
  },
});

// --- Seçili noktalara toplu sınıf / açıklama / kilit ---
async function noktaBilgi() {
  const s = [...sel].filter((e) => e.t == 'P' && !layer(e.layer).kilit);
  if (!s.length) throw 'Önce nokta seçin';
  const yok = 'değiştirme',
    v = await form(`${s.length} noktanın bilgisi`, [
      { ad: 'Kilit', secenek: [yok, 'kilitle', 'kilidi aç'] },
      { ad: 'Sınıf (-: yok)', secenek: [yok, ...SINIFLAR] },
      { ad: 'Açıklama (-: yok)', deger: yok },
    ]);
  if (!v) return;
  mark();
  let atlanan = 0;
  for (const e of s) {
    if (v[0] == 'kilidi aç') delete e.kilit;
    if (e.kilit && (v[1] != yok || v[2] != yok)) atlanan++;
    else {
      if (v[1] != yok) noktaAlanYaz(e, 'sinif', v[1]);
      if (v[2] != yok) noktaAlanYaz(e, 'acik', v[2]);
    }
    if (v[0] == 'kilitle') e.kilit = true;
  }
  refresh();
  kilitUyar(atlanan);
}
komutEkle('Objeler', 'Nokta bilgisi / kilit', noktaBilgi, 'Düzenle', 'Stil');
