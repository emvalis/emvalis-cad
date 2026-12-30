// IN-01 Açılış ekranı. Diğer betiklerden önce, ertelenmeden (defer’siz) çalışır.
// İlerleme: yüklenen betik sayısı; son adım kayıtlı projenin açılması.
(() => {
  const kutu = document.getElementById('acilis'),
    cubuk = kutu.querySelector('.olcek i'),
    durum = kutu.querySelector('p[role=status]'),
    EN_AZ = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 3200, // harita ve nirengi ağı tamamlansın (ms)
    bas = performance.now();
  let yuklenen = 0,
    hazir = false,
    atla = false,
    hata = false,
    sayac = 0;

  // tema.js henüz çalışmadı: kayıtlı koyu tema ilk karede uygulanır
  try {
    if (localStorage.getItem('tema-acik') && localStorage.getItem('tema') == 'koyu')
      document.documentElement.dataset.tema = 'koyu';
  } catch {}

  const ilerle = (oran, metin) => {
    cubuk.style.width = oran * 100 + '%';
    if (metin && !hata) durum.textContent = metin;
  };
  function kapat() {
    if (kutu.classList.contains('bitti')) return;
    clearTimeout(sayac);
    clearTimeout(bekci);
    kutu.classList.add('bitti');
    removeEventListener('keydown', tus, true);
    removeEventListener('error', yakala, true);
    document.removeEventListener('load', betik, true);
    setTimeout(() => kutu.remove(), 400);
  }
  function sorunGoster(metin) {
    if (hata) return;
    hata = true;
    clearTimeout(sayac);
    durum.textContent = metin;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Yine de aç';
    b.onclick = kapat;
    kutu.append(b);
  }
  const gec = () => {
    atla = true;
    if (hazir && !hata) kapat();
  };
  // açılış sürerken basılan tuşlar çizim komutu olmasın
  function tus(e) {
    e.stopImmediatePropagation();
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key) || e.key == 'Tab') return;
    if (e.target.closest?.('#acilis button')) return;
    e.preventDefault();
    gec();
  }
  function yakala(e) {
    const t = e.target;
    if (t.tagName == 'SCRIPT' || t.tagName == 'LINK')
      sorunGoster('Dosya yüklenemedi: ' + (t.getAttribute('src') || t.getAttribute('href')));
    else if (e.message) sorunGoster('Açılışta hata: ' + e.message);
  }
  function betik(e) {
    if (e.target.tagName != 'SCRIPT' || !e.target.defer) return;
    // defer’li betikler sayfanın tamamı okunduktan sonra çalışır: toplam sayı bellidir
    const toplam = document.querySelectorAll('script[defer]').length;
    ilerle((0.9 * ++yuklenen) / toplam, `Modüller yükleniyor: ${yuklenen} / ${toplam}`);
  }

  addEventListener('keydown', tus, true);
  addEventListener('error', yakala, true);
  document.addEventListener('load', betik, true);
  kutu.addEventListener('click', (e) => e.target.tagName != 'BUTTON' && gec());
  const bekci = setTimeout(() => sorunGoster('Açılış uzun sürüyor.'), 15000);

  document.addEventListener('DOMContentLoaded', async () => {
    ilerle(0.9, 'Son proje açılıyor');
    // kayitHazirSoz: cad.js’in sonunda başlatılan kayıtlı proje okuması
    if (typeof kayitHazirSoz != 'undefined') await kayitHazirSoz;
    if (hata) return;
    clearTimeout(bekci);
    hazir = true;
    ilerle(1, 'Hazır');
    if (atla) kapat();
    else sayac = setTimeout(kapat, Math.max(0, EN_AZ - (performance.now() - bas)));
  });
})();
