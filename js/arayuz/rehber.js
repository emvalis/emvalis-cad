// Akıllı rehber: adım kartı, seçim çubuğu, komut arama, canlı ölçü, bildirim
const ADIM = {
  AR: ['İlk nokta', 'Sonraki noktalar, Enter ile bitirin'],
  AC: ['Birinci kol', 'Köşe noktası', 'İkinci kol'],
  AL: ['Alanın içine tıklayın'],
  sec: ['Objeye tıklayın veya sürükleyerek pencere çizin'],
  kay: ['Çizimi sürükleyin'],
  P: ['Nokta yerini tıklayın'],
  L: ['Başlangıç noktası', 'Bitiş noktası'],
  PL: ['İlk nokta', 'İkinci nokta', 'Devam edin veya bitirin'],
  PG: ['İlk köşe', 'İkinci köşe', 'Üçüncü köşe', 'Devam edin veya kapatın'],
  C: ['Merkez', 'Yarıçap: tıklayın veya yazın'],
  A: ['Başlangıç', 'Yay üzerinde ara nokta', 'Bitiş'],
  T: ['Yazı yerini tıklayın'],
  M: ['İlk nokta', 'İkinci nokta'],
  mv: ['Baz noktası', 'Hedef nokta'],
  cp: ['Baz noktası', 'Hedef nokta'],
  ro: ['Dönme merkezi'],
  sc: ['Ölçek merkezi'],
  mr: ['Eksenin ilk noktası', 'Eksenin ikinci noktası'],
  OF: ['Objeyi tıklayın', 'Kopyanın tarafını tıklayın'],
  TR: ['Silinecek parçayı tıklayın'],
  EX: ['Uzatılacak ucu tıklayın'],
  IF: ['Alanın ayrım kenarını tıklayın'],
  DK: ['İlk köşe', 'Karşı köşe'],
  OL: ['İlk nokta', 'İkinci nokta', 'Ölçü hattının yeri'],
  ZW: ['İlk köşe', 'Karşı köşe'],
};
const kart = el('div', { id: 'kart' }),
  secBar = el('div', { id: 'secbar' }),
  olcu = el('div', { id: 'olcu', hidden: true }),
  bildirim = el('div', { id: 'bildirim' });
const islem = el('div', { id: 'islem' });
$('main').before(islem);
islem.append(kart, secBar);
$('main').append(olcu);
document.body.append(bildirim);
let bekleyen = null,
  iz = '';
const dg = (ad, f, c = '') => el('button', { textContent: ad, onclick: f, className: c });
const komutCalistir = (ad) => kaynak(ad)?.click();

// Seçim isteyen araçlar: hata vermek yerine önce seçtir
const setTool0 = setTool;
setTool = (t) => {
  if (['mv', 'cp', 'ro', 'sc', 'mr'].includes(t) && !sel.size) {
    setTool0('sec');
    bekleyen = t;
  } else {
    bekleyen = null;
    setTool0(t);
  }
  draw();
};
const devam = () => {
  if (!sel.size) return toast('Önce en az bir obje seçin');
  setTool(bekleyen);
};
const iptal = () => {
  bekleyen = null;
  sel.clear();
  setTool0('sec');
};

function rehber() {
  const n = sel.size,
    kapali = [...sel].filter((e) => e.t == 'L' && e.closed).length;
  const anahtar = [tool, bekleyen, pts.length, !!ot, n, kapali, D.e.length].join();
  if (anahtar == iz) return;
  iz = anahtar;
  kart.textContent = '';
  secBar.textContent = '';
  const ad = TOOLS[bekleyen || tool][0],
    adimlar = bekleyen ? ['Objeleri seçin', 'Enter ile devam edin'] : ADIM[tool] || [];
  const i = bekleyen
    ? n
      ? 1
      : 0
    : tool == 'OF'
      ? ot
        ? 1
        : 0
      : Math.min(pts.length, adimlar.length - 1);
  kart.hidden = tool == 'sec' && !bekleyen && n > 0;
  kart.append(el('b', { textContent: ad }));
  const ol = el('ol');
  adimlar.forEach((a, j) =>
    ol.append(el('li', { textContent: a, className: j < i ? 'bitti' : j == i ? 'simdi' : '' })),
  );
  kart.append(ol);
  const alt_ = el('div');
  if (bekleyen) alt_.append(dg('Devam (Enter)', devam, 'ana'));
  if ((tool == 'PL' && pts.length > 1) || (tool == 'PG' && pts.length > 2))
    alt_.append(dg('Bitir (Enter)', () => finish(), 'ana'));
  if (pts.length)
    alt_.append(
      dg('Geri (⌫)', () => {
        pts.pop();
        draw();
      }),
    );
  if (tool != 'sec' || bekleyen) alt_.append(dg('Vazgeç (Esc)', iptal));
  kart.append(alt_);
  secBar.hidden = !(n && tool == 'sec' && !bekleyen);
  if (secBar.hidden) return;
  secBar.append(el('b', { textContent: `${n} seçili` }));
  const l = ['Taşı', 'Kopyala', 'Döndür', 'Sil'];
  if (n == 1) l.push('Özellikler');
  if (kapali) l.push('Kenar ve alan yaz', 'Tarama');
  if (kapali == 1 && n == 1) l.push('İfraz (alana göre)');
  if (kapali == 2 && n == 2) l.push('Tevhit');
  for (const k of l) secBar.append(dg(k, () => komutCalistir(k)));
}
const draw9 = draw;
draw = () => {
  draw9();
  rehber();
  if (!pts.length) olcu.hidden = true;
};

// İmleç yanında canlı mesafe ve semt
cv.addEventListener('pointermove', (v) => {
  const l = pts.at(-1);
  olcu.hidden = !(l && mouse);
  if (olcu.hidden) return;
  olcu.textContent = `${dist(l, mouse).toFixed(2)} m   ${semt(l, mouse).toFixed(4)}g`;
  olcu.style.left = Math.min(cv.offsetLeft + v.offsetX + 18, cv.offsetLeft + W - 170) + 'px';
  olcu.style.top = cv.offsetTop + v.offsetY + 18 + 'px';
});

// Kısa iletiler bildirim olur, uzun sonuçlar panelde kalır
let zaman;
function toast(m) {
  bildirim.textContent = m;
  bildirim.className = 'goster';
  clearTimeout(zaman);
  zaman = setTimeout(() => (bildirim.className = ''), 3500);
}
const alert0 = window.alert;
window.alert = (m) => {
  const s = String(m);
  s.includes('\n') || s.length > 120 ? alert0(s) : toast(s);
};

// Komut arama (Ctrl+K)
const palet = el('dialog', { id: 'palet' }),
  ara_ = el('input', { placeholder: 'Ne yapmak istiyorsunuz? ör. parsel böl, excel, ölç' }),
  liste = el('div');
palet.append(ara_, liste);
document.body.append(palet);
const ES = {
  'İfraz (alana göre)': 'parsel böl ayır',
  Tevhit: 'parsel birleştir',
  'Excel / CSV nokta al': 'koordinat listesi içe aktar',
  Ölç: 'mesafe semt uzunluk',
  'Pafta / PDF': 'yazdır çıktı',
  Paralel: 'ofset',
  Buda: 'kes trim',
  Aplikasyon: 'açı mesafe araziye',
  'Datum / dilim dönüşümü': 'ed50 itrf koordinat',
  'Projeyi kaydet': 'sakla',
  'Aç / içe aktar': 'dxf ncn yükle',
  'Alan raporu': 'metrekare liste',
  Eşyükselti: 'kot eğri',
};
const sade = (s) =>
  s.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (c) => 'cgiosu'['çğıöşü'.indexOf(c)]);
let sonuclar = [],
  sira = 0;
function listele() {
  const q = sade(ara_.value).split(/\s+/);
  sonuclar = [
    ...new Set([...cubuk.querySelectorAll('details button')].map((b) => b.textContent)),
  ].filter((a) => q.every((k) => sade(a + ' ' + (ES[a] || '')).includes(k)));
  sira = Math.max(0, Math.min(sira, sonuclar.length - 1));
  liste.textContent = '';
  sonuclar.forEach((a, i) => {
    const b = dg('', () => sec_(a), i == sira ? 'on' : '');
    b.innerHTML = ik(yolu(a));
    b.append(a, el('small', { textContent: ES[a] || '' }));
    liste.append(b);
  });
  if (!sonuclar.length) liste.textContent = 'Eşleşen komut yok';
  liste.children[sira]?.scrollIntoView?.({ block: 'nearest' });
}
const sec_ = (a) => {
    palet.close();
    if (a) komutCalistir(a);
  },
  paletAc = () => {
    if (document.querySelector('dialog[open]')) return;
    ara_.value = '';
    sira = 0;
    listele();
    palet.showModal();
    ara_.focus();
  };
ara_.oninput = () => {
  sira = 0;
  listele();
};
ara_.onkeydown = (e) => {
  if (e.key == 'ArrowDown' || e.key == 'ArrowUp') {
    e.preventDefault();
    sira += e.key == 'ArrowDown' ? 1 : -1;
    listele();
  } else if (e.key == 'Enter') {
    e.preventDefault();
    sec_(sonuclar[sira]);
  }
};
palet.onclick = (e) => {
  if (e.target == palet) palet.close();
};
sag_.prepend(dg('⌕ Komut ara  Ctrl+K', paletAc, 'ara'));

// Dosyaya kaydedilmemiş değişiklik göstergesi
const kirli = el('span', { id: 'kirli', textContent: '● Dosyaya kaydedilmedi', hidden: true });
$('#cmd').append(kirli);
const mark0 = mark;
mark = () => {
  mark0();
  kirli.hidden = false;
};
const kaydet0 = $('#save').onclick;
$('#save').onclick = () => {
  kaydet0();
  kirli.hidden = true;
  toast('Proje dosyası indirildi');
};

addEventListener(
  'keydown',
  (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() == 'k') {
      e.preventDefault();
      paletAc();
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    const bos_ = !e.target.value;
    if (e.key == 'Escape') {
      bekleyen = null;
      draw();
    } else if (e.key == 'Enter' && bekleyen && bos_) {
      e.preventDefault();
      e.stopPropagation();
      devam();
    } else if (e.key == 'Backspace' && pts.length && bos_) {
      e.preventDefault();
      pts.pop();
      draw();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() == 'a' && bos_) {
      e.preventDefault();
      setTool('sec');
      sel = new Set(D.e.filter((o) => layer(o.layer).v && !layer(o.layer).kilit));
      draw();
    }
  },
  true,
);
yardim.querySelector('pre').textContent +=
  '\nCtrl+K komut ara   Ctrl+A tümünü seç   Backspace son noktayı sil';
draw();
