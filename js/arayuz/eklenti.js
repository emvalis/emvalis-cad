// VM-05 Eklenti / komut kayıt arayüzü. Kullanımı: eklentiler/OKUBENI.md
const EKLENTILER = {};
function eklentiKur({ ad, komutlar = [] }) {
  if (!ad || EKLENTILER[ad]) throw 'Eklenti adı boş ya da zaten kurulu: ' + ad;
  if (komutlar.some((k) => !k.ad || typeof k.calistir != 'function')) throw 'Her komutta "ad" ve "calistir" olmalı';
  EKLENTILER[ad] = komutlar;
  for (const k of komutlar) komutEkle('Objeler', k.ad, k.calistir, k.sekme || 'Giriş', k.grup || 'Eklenti');
}

// K-05: tabaka kilitlenince o tabakadaki nesneler seçimden düşer (sil, stil vb. onlara dokunamaz)
olay.dinle('degisti', () => {
  let cikan = 0;
  for (const e of sel) if (layer(e.layer).kilit) cikan += sel.delete(e);
  if (cikan) draw();
});
