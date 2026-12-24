// VM-06 olay sistemi: fonksiyon ezmeden değişiklikten haberdar olmak için
// Olaylar:
//   degisti         çizim verisi yenilendi (refresh sonu)
//   cizim-istendi   draw() her çağrıldığında, hemen (arayüz güncellemeleri için)
//   cizilecek       tuval çizilmeden önce
//   cizildi         tuval çizildikten sonra (üstüne çizmek için)
//   bilgi           sol alttaki bilgi metni yazıldıktan sonra
//   tabakalar-once  tabaka listesi kurulmadan önce
//   tabakalar       tabaka listesi kurulduktan sonra
//   altlik-cizildi  altlık çizildi, objeler henüz çizilmedi (ızgara, önizleme)
//   isaretlendi     geri al kaydı alındı (çizim değişecek)
//   arac-istendi    bir araç seçildi (bekleyen araç varsa iptal edilir)
//   secim-gerekli   seçim isteyen araç seçimsiz istendi (veri: araç kodu)
//   form-acildi     veri giriş penceresi açıldı
const OLAYLAR = {};
const olay = {
  dinle: (ad, f) => (OLAYLAR[ad] ||= new Set()).add(f),
  birak: (ad, f) => OLAYLAR[ad]?.delete(f),
  yay(ad, veri) {
    for (const f of OLAYLAR[ad] || [])
      try {
        f(veri);
      } catch (h) {
        console.error('Olay dinleyici hatası:', ad, h);
      }
  },
};
