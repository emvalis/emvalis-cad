// Klasik menü düzeni, görünüm araçları, düzenli pencereler
const gecmis = [],
  sakla = () => gecmis.push({ ...view });
const yaklas = (f) => {
  sakla();
  view.k *= f;
  draw();
};
Object.assign(TOOLS, { ZW: ['Pencere büyüt', 'Büyütülecek alanın iki köşesini tıklayın'] });
ARAC.ZW = (p) => {
  pts.push(p);
  if (pts.length < 2) return;
  const [a, b] = pts;
  sakla();
  view = {
    y: (a[0] + b[0]) / 2,
    x: (a[1] + b[1]) / 2,
    k: Math.min(W / (Math.abs(b[0] - a[0]) || 1), H / (Math.abs(b[1] - a[1]) || 1)),
  };
  setTool('sec');
};
const G_ = {
  Yakınlaştır: ['M10 4a6 6 0 100 12 6 6 0 100-12M15 15l5 5M7 10h6M10 7v6', () => yaklas(1.5)],
  Uzaklaştır: ['M10 4a6 6 0 100 12 6 6 0 100-12M15 15l5 5M7 10h6', () => yaklas(1 / 1.5)],
  'Pencere büyüt': ['M4 4h11v11H4zM15 15l5 5', () => setTool('ZW')],
  'Ekrana sığdır': [
    'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    () => {
      sakla();
      fit();
    },
  ],
  'Önceki görünüm': [
    'M9 7L4 12l5 5M4 12h16',
    () => {
      const v = gecmis.pop();
      if (v) {
        view = v;
        draw();
      }
    },
  ],
};
const yeniBtn = (ad, f) => {
  const b = document.createElement('button');
  b.textContent = ad;
  b.onclick = f;
  return b;
};
const havuz = new Map();
for (const b of document.querySelectorAll('details button')) havuz.set(b.textContent, b);
for (const [ad, [, f]] of Object.entries(G_)) havuz.set(ad, yeniBtn(ad, f));
havuz.set(
  'Açık / koyu mod',
  yeniBtn('Açık / koyu mod', () => tb.click()),
);
for (const ad of ['Çizgi', 'Alan', 'Ölç', 'Seç', 'Geri al', 'Yinele'])
  havuz.set(
    ad,
    yeniBtn(ad, () => [...rail_.children].find((b) => b.title == ad)?.click()),
  );
const DUZEN = {
  Proje: [
    'Yeni',
    'Aç / içe aktar',
    'Örnek proje aç',
    '|',
    'Projeyi kaydet',
    'DXF ver',
    'NCN ver',
    'KML ver',
    '|',
    'Excel / CSV nokta al',
    'KML al',
    '|',
    'Pafta / PDF',
  ],
  Görünüm: [...Object.keys(G_), '|', 'Açık / koyu mod'],
  Objeler: [
    'Nokta',
    'Çizgi',
    'Çoklu çizgi',
    'Alan',
    'Daire',
    'Yay',
    'Elips',
    'Elips yayı',
    'Dikdörtgen',
    'Yazı',
    '|',
    'Ölçülendir',
    'Tarama',
    'Karelaj',
    'Nokta sembolü',
  ],
  Düzenle: [
    'Geri al',
    'Yinele',
    '|',
    'Seç',
    'Özellikler',
    'Sil',
    'Taşı',
    'Kopyala',
    'Döndür',
    'Ölçekle',
    'Aynala',
    '|',
    'Paralel',
    'Buda',
    'Uzat',
    'Birleştir',
    'Patlat',
    'Köşe yuvarlat',
  ],
  Tabaka: ['Seçileni aktif tabakaya al', 'Tabaka adı değiştir', 'Tabaka çizgi stili', 'Tabaka sil'],
  Hesap: [
    'Nokta editörü',
    '|',
    'Ölç',
    'Ardışık mesafe',
    'Açı sor',
    'Alan sor',
    'Filtreyle seç',
    'Nokta bul',
    'Kutupsal alım',
    'Aplikasyon',
    '|',
    'Önden kestirme',
    'Geriden kestirme',
    'Dik inme',
    'Kesişim',
    '|',
    'Poligon hesabı',
    'Dayalı poligon (açı dengeli)',
    'Nivelman',
    '|',
    'Datum / dilim dönüşümü',
    'Ortak noktayla dönüşüm',
  ],
  Parsel: [
    'İfraz (alana göre)',
    'İfraz (sabit noktadan)',
    'Tevhit',
    '|',
    'Kenar ve alan yaz',
    'Köşe noktası üret',
    'Alan raporu',
    'Eşyükselti',
  ],
  Altlık: ['Altlık harita', 'Görüntü altlığı'],
};
const kisaAd = {};
for (const [k, t] of Object.entries(KISA)) kisaAd[TOOLS[t][0]] = k;
const yardimBtn = [...cubuk.children].find((x) => x.tagName == 'BUTTON');
cubuk.textContent = '';
for (const [ad, l] of Object.entries(DUZEN)) {
  const d = document.createElement('details'),
    s = document.createElement('summary'),
    k = document.createElement('div');
  d.name = 'menu';
  s.textContent = ad;
  d.append(s, k);
  for (const n of l) {
    if (n == '|') {
      k.append(document.createElement('hr'));
      continue;
    }
    const b = havuz.get(n);
    if (!b) continue;
    havuz.delete(n);
    if (kisaAd[n]) b.dataset.k = kisaAd[n];
    const yol = G_[n]?.[0] || IK2[n] || IKON[n];
    b.insertAdjacentHTML('afterbegin', yol ? ik(yol) : '<svg></svg>');
    k.append(b);
  }
  k.onclick = () => (d.open = false);
  d.onpointerenter = () => {
    const acik_ = cubuk.querySelector('details[open]');
    if (acik_ && acik_ != d) {
      acik_.open = false;
      d.open = true;
    }
  };
  cubuk.append(d);
}
cubuk.append(yardimBtn);
const yan = document.createElement('div');
yan.id = 'yan';
for (const [ad, [yol, f]] of Object.entries(G_)) {
  const b = document.createElement('button');
  b.title = ad;
  b.innerHTML = ik(yol);
  b.onclick = f;
  yan.append(b);
}
$('main').append(yan);
const bas = document.createElement('div');
bas.className = 'baslik';
bas.textContent = 'Tabakalar';
$('aside').prepend(bas);
$('#cmd').before(panel);
let orta = 0;
cv.addEventListener('pointerdown', (v) => {
  if (v.button != 1) return;
  if (Date.now() - orta < 350) {
    sakla();
    fit();
  }
  orta = Date.now();
});
inp.name = 'komut-' + Date.now();
inp.type = 'search';
inp.spellcheck = false;
new MutationObserver(() => {
  const g_ = harita.querySelector('#gkey');
  if (g_ && g_.type == 'password') {
    g_.type = 'text';
    g_.autocomplete = 'off';
    g_.style.webkitTextSecurity = 'disc';
  }
}).observe(harita, { childList: true });
