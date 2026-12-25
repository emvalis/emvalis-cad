// Geri alma kareleri, IndexedDB otomatik kayıt, yakın obje süzgeci
// Değişmeyen objenin metni kareler arasında paylaşılır (bellek tasarrufu)
const onbellek = new WeakMap();
// Proje dosyası sürümü. Biçim değişirse artırılır ve yukselt() içine dönüşüm eklenir.
const SURUM = 15; // 2: delikli alan, 3: tablo, 4: resim, 5: tablo biçimi, 6: nokta kilidi, 7: resim kırpma/ayna, 8: eliptik yay, 9: kapalı spline, 10: NURBS spline, 11: tabaka durumları, 12: ölçü stilleri, 13: dolu ve sembol taramalar, 14: yazı stilleri, 15: çizgi tipleri
const yeniKimlik = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
// Eski projeyi günceller; her objeye benzersiz ve kalıcı kimlik verir.
// Kopyalar dizide sonra geldiği için asıl obje kimliğini korur.
function yukselt(d) {
  d.surum = SURUM;
  const gorulen = new Set();
  for (const e of d.e) {
    while (!e.id || gorulen.has(e.id)) e.id = yeniKimlik();
    gorulen.add(e.id);
  }
}
// Geri alma karesine ek veri koyanlar: { al(kare), kur(kare) }
const KARE_EK = [];
// tabaka durumları (D.tdurum) da geri alınır
KARE_EK.push({
  al: (k) => (k.td = JSON.stringify(D.tdurum || [])),
  kur: (k) => (D.tdurum = JSON.parse(k.td)),
});
function kareAl() {
  const kare = {
    ly: JSON.stringify(D.ly),
    e: D.e.map((o) => {
      const s = JSON.stringify(o),
        k = onbellek.get(o);
      if (k === s) return k;
      onbellek.set(o, s);
      return s;
    }),
  };
  for (const ek of KARE_EK) ek.al?.(kare);
  return kare;
}
function kareKur(k) {
  D = {
    ayar: D.ayar,
    ad: D.ad,
    surum: D.surum,
    ly: JSON.parse(k.ly),
    e: k.e.map((s) => {
      const o = JSON.parse(s);
      onbellek.set(o, s);
      return o;
    }),
  };
  for (const ek of KARE_EK) ek.kur?.(k);
}

let vt = null,
  kayitHazir = false,
  kayitBekleyen = null;
function kayitUyar() {
  if ($('#kayit')) return;
  const u = document.createElement('button');
  u.id = 'kayit';
  u.textContent = 'Otomatik kayıt yapılamıyor: projeyi kaydet';
  u.style.background = '#ffb4a9';
  u.onclick = () => $('#save').click();
  $('header').append(u);
}
function kaydetSimdi() {
  clearTimeout(kayitBekleyen);
  kayitBekleyen = null;
  if (!kayitHazir) return;
  try {
    const t = vt.transaction('proje', 'readwrite');
    t.objectStore('proje').put(D, 'son');
    if (D.ad) t.objectStore('proje').put(D, 'p:' + D.ad);
    t.oncomplete = () => $('#kayit')?.remove();
    t.onabort = kayitUyar;
  } catch {
    kayitUyar();
  }
}
function kaydet() {
  if (D.ayar?.helmert) $('#datum-uyari')?.remove();
  clearTimeout(kayitBekleyen);
  kayitBekleyen = setTimeout(kaydetSimdi, 500);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && kayitBekleyen) kaydetSimdi();
});
const istek = (r) =>
  new Promise((ok, hata) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => hata(r.error);
  });
async function kayitAc() {
  try {
    const r = indexedDB.open('emvaliscad', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('proje');
    vt = await istek(r);
    let s = await istek(vt.transaction('proje').objectStore('proje').get('son'));
    if (!s)
      try {
        s = JSON.parse(localStorage.getItem('emvaliscad'));
      } catch {} // eski sürümün kaydı
    kayitHazir = true;
    if (s?.ly && s?.e && !D.e.length && !hist.length) D = s;
    refresh();
  } catch {
    kayitUyar();
  }
}
