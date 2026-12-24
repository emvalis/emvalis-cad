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
  const s = [...sel].filter((e) => e.t == 'T');
  if (!s.length) throw 'Önce yazı seçin';
  const v = await form(`Yazı stili (${s.length} yazı)`, yaziAlanlari(s[0]));
  if (!v) return;
  const o = yaziOku(v);
  mark();
  for (const e of s) Object.assign(e, o);
  refresh();
}
ARAC.T = async (p) => {
  const v = await form('Yazı', [{ ad: 'Metin (Enter: yeni satır)', cok: true }, ...yaziAlanlari(YAZI)]);
  if (!v || !v[0]) return;
  try {
    Object.assign(YAZI, yaziOku(v.slice(1)));
    add({ t: 'T', p: [p], text: v[0], ...YAZI });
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
}

komutEkle('Düzenle', 'Obje stili', objeStili, 'Düzenle', 'Stil');
komutEkle('Objeler', 'Yazı stili', yaziStili, 'Düzenle', 'Stil');
komutEkle('Görünüm', 'Nokta görünümü', noktaGorunumu, 'Görünüm', 'Ekran');
