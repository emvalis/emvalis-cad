// Klasik CAD düzeni, açık/koyu mod, imleç
const rail_ = $('#rail');
$('main').before(rail_);
const IK2 = {
  Yeni: 'M6 3h9l4 4v14H6zM15 3v4h4',
  'Aç / içe aktar': 'M3 7V5h6l2 2h10v12H3z',
  'Projeyi kaydet': 'M4 4h13l3 3v13H4zM8 4v5h8V4M8 20v-6h8v6',
  'Pafta / PDF': 'M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z',
  Nokta: 'M12 4v16M4 12h16',
  Daire: 'M12 4a8 8 0 100 16 8 8 0 100-16',
  Yazı: 'M5 6V4h14v2M12 4v16M9 20h6',
  Dikdörtgen: 'M4 6h16v12H4z',
  Taşı: 'M5 19l9-9M14 16V10H8',
  Kopyala: 'M8 8h12v12H8zM16 8V4H4v12h4',
  Sil: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  Paralel: 'M4 16L16 4M8 20L20 8',
  Buda: 'M6 6a2 2 0 100 .1M6 18a2 2 0 100 .1M8 7l12 10M8 17L20 7',
  'İfraz (alana göre)': 'M4 5h16v14H4zM12 5v14',
};
const ana = (ad) =>
  [...document.querySelectorAll('details button')].find((b) => b.textContent == ad);
const ikonBtn = (ad) => {
  const h = ana(ad);
  if (!h) return;
  const b = document.createElement('button');
  b.title = ad;
  b.innerHTML = ik(IK2[ad]);
  b.onclick = () => h.click();
  return b;
};
const ayir = () => document.createElement('i'),
  grup = (l) => l.map(ikonBtn).filter(Boolean);
rail_.prepend(...grup(['Yeni', 'Aç / içe aktar', 'Projeyi kaydet', 'Pafta / PDF']), ayir());
rail_.append(
  ayir(),
  ...grup(['Nokta', 'Daire', 'Yazı', 'Dikdörtgen']),
  ayir(),
  ...grup(['Taşı', 'Kopyala', 'Sil', 'Paralel', 'Buda', 'İfraz (alana göre)']),
  ayir(),
);
for (const b of [...yuzen.children]) {
  b.title = b.textContent;
  const s = b.textContent;
  b.textContent = '';
  b.innerHTML = ik(
    s == 'Harita'
      ? 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'
      : 'M12 21s7-6 7-11a7 7 0 00-14 0c0 5 7 11 7 11zM12 8v4M10 10h4',
  );
  rail_.append(b);
}
const acik = () => document.documentElement.dataset.tema != 'koyu';
// renkli zemin seçiliyse ya da koyu temada renkler olduğu gibi kalır
window.renk = (c) => {
  if ((typeof ayar != 'undefined' && ayar.zemin) || !acik()) return c;
  if (c.toLowerCase() == '#ffffff') return '#000000';
  const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2] > 140
    ? 'rgb(' + v.map((n) => (n * 0.55) | 0) + ')'
    : c;
};
const tb = document.createElement('button');
function tema(t) {
  document.documentElement.dataset.tema = t;
  tb.textContent = t == 'koyu' ? 'Açık mod' : 'Koyu mod';
  yaz('tema', t);
  draw();
}
tb.onclick = () => tema(acik() ? 'koyu' : 'acik');
$('#beta').before(tb);
tb.style.marginLeft = 'auto';
$('#beta').style.marginLeft = '8px';
const yatay = document.createElement('div'),
  dikey = document.createElement('div');
yatay.className = dikey.className = 'art';
$('main').append(yatay, dikey);
cv.addEventListener('pointermove', (v) => {
  if (v.pointerType == 'touch') return;
  const x = cv.offsetLeft + v.offsetX,
    y = cv.offsetTop + v.offsetY;
  Object.assign(yatay.style, {
    display: 'block',
    left: cv.offsetLeft + 'px',
    top: y + 'px',
    width: cv.clientWidth + 'px',
    height: '1px',
  });
  Object.assign(dikey.style, {
    display: 'block',
    top: cv.offsetTop + 'px',
    left: x + 'px',
    height: cv.clientHeight + 'px',
    width: '1px',
  });
});
cv.addEventListener('pointerleave', () => (yatay.style.display = dikey.style.display = 'none'));
tema(oku('tema') || 'acik');
