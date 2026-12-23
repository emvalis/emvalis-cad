// Menüler, kısayollar, ekrandan nokta seçme
const tum = [
  ...document.querySelectorAll(
    'header button,#tools button,#hesap button,#cikti button,#parsel button,#araclar button',
  ),
].filter((b) => b.id != 'kayit');
const MENU = {
  Dosya: [
    'Yeni',
    'Aç / içe aktar',
    'Projeyi kaydet',
    'DXF ver',
    'NCN ver',
    'KML ver',
    'Pafta / PDF',
  ],
  Çizim: [
    'Nokta',
    'Çoklu çizgi',
    'Daire',
    'Yay',
    'Yazı',
    'Dikdörtgen',
    'Elips',
    'Ölçülendir',
    'Tarama',
    'Karelaj',
  ],
  Düzenle: [
    'Sil',
    'Taşı',
    'Kopyala',
    'Döndür',
    'Ölçekle',
    'Aynala',
    'Paralel',
    'Buda',
    'Uzat',
    'Birleştir',
    'Patlat',
    'Köşe yuvarlat',
  ],
  Hesap: [
    'Kutupsal alım',
    'Aplikasyon',
    'Önden kestirme',
    'Dik inme',
    'Kesişim',
    'Poligon hesabı',
    'Nokta bul',
    'Datum / dilim dönüşümü',
    'Ortak noktayla dönüşüm',
  ],
  Parsel: [
    'İfraz (alana göre)',
    'Tevhit',
    'Kenar ve alan yaz',
    'Köşe noktası üret',
    'Alan raporu',
    'Eşyükselti',
  ],
  'Tabaka / altlık': [
    'Seçileni aktif tabakaya al',
    'Tabaka adı değiştir',
    'Tabaka sil',
    'Altlık harita',
    'Görüntü altlığı',
  ],
};
const hizli = tum.filter(
  (b) =>
    ['Seç', 'Kaydır', 'Çizgi', 'Alan', 'Ölç', 'Geri al', 'Yinele', 'Tümünü göster'].includes(
      b.textContent,
    ) || b.textContent.startsWith('Yakalama'),
);
const cubuk = document.createElement('nav');
$('header b').after(cubuk);
for (const [ad, l] of Object.entries(MENU)) {
  const d = document.createElement('details'),
    s = document.createElement('summary'),
    k = document.createElement('div');
  d.name = 'menu';
  s.textContent = ad;
  d.append(s, k);
  for (const n of l) {
    const b = tum.find((b) => b.textContent == n);
    if (b) k.append(b);
  }
  k.onclick = () => (d.open = false);
  cubuk.append(d);
}
$('#tools').textContent = '';
$('#tools').append(...hizli);
for (const id of ['#hesap', '#cikti', '#parsel', '#araclar']) {
  const x = $(id);
  if (!x.children.length) x.remove();
}
addEventListener('pointerdown', (v) => {
  for (const d of cubuk.children) if (!d.contains(v.target)) d.open = false;
});
// komut satırı kısayolları
const KISA = {
  s: 'sec',
  n: 'P',
  c: 'L',
  cc: 'PL',
  a: 'PG',
  d: 'C',
  y: 'A',
  t: 'T',
  o: 'M',
  m: 'mv',
  k: 'cp',
  r: 'ro',
  ol: 'sc',
  ay: 'mr',
  p: 'OF',
  b: 'TR',
  u: 'EX',
  dk: 'DK',
  ou: 'OL',
};
let son = null;
const inp = $('#in'),
  eskiKey = inp.onkeydown;
inp.placeholder = 'Komut (c, a, d, m, k…) veya Y,X[,Z] | @dY,dX | mesafe<semt';
inp.onkeydown = (v) => {
  if (v.key != 'Enter' && v.key != ' ') return;
  const s = inp.value.trim().toLocaleLowerCase('tr');
  if (KISA[s]) {
    v.preventDefault();
    inp.value = '';
    son = KISA[s];
    setTool(son);
    return;
  }
  if (v.key == ' ') return;
  if (!s && !pts.length && son) {
    setTool(son);
    return;
  }
  eskiKey(v);
};
for (const b of document.querySelectorAll('[data-t]')) {
  const k = Object.keys(KISA).find((k) => KISA[k] == b.dataset.t);
  if (k) b.title = 'Kısayol: ' + k;
  b.addEventListener('click', () => {
    if (b.dataset.t != 'sec') son = b.dataset.t;
  });
}
addEventListener('keydown', (v) => {
  if (
    !document.querySelector('dialog[open]') &&
    v.target.tagName != 'INPUT' &&
    !v.ctrlKey &&
    !v.metaKey &&
    /^\p{L}$/u.test(v.key)
  )
    inp.focus();
});
// formlarda ekrandan seçme
const eskiForm = form;
form = (baslik, alanlar) => {
  const sonuc = eskiForm(baslik, alanlar);
  dlg.querySelectorAll('label').forEach((l) => {
    const t = l.firstChild.textContent;
    if (/Ortak/.test(t) || !/noktası|nokta( \(|$)|doğru (başı|sonu)|^Merkez/i.test(t)) return;
    const i = l.querySelector('input'),
      b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Ekrandan seç';
    l.after(b);
    b.onclick = () => {
      const kapat = dlg.onclose;
      dlg.onclose = null;
      dlg.close();
      $('#hint').textContent = t + ': ekrandan tıklayın (Esc: vazgeç)';
      const bitir = () => {
        removeEventListener('pointerdown', tik, true);
        removeEventListener('keydown', esc_, true);
        dlg.onclose = kapat;
        dlg.showModal();
        $('#hint').textContent = TOOLS[tool][1];
      };
      const tik = (e) => {
        if (e.target != cv || e.button != 0) return;
        e.stopPropagation();
        e.preventDefault();
        const p = snapped(e.offsetX, e.offsetY);
        i.value = [p[0], p[1], p[2] || 0].map(f3).join(',');
        bitir();
      };
      const esc_ = (e) => {
        if (e.key == 'Escape') {
          e.stopPropagation();
          bitir();
        }
      };
      addEventListener('pointerdown', tik, true);
      addEventListener('keydown', esc_, true);
    };
  });
  return sonuc;
};
