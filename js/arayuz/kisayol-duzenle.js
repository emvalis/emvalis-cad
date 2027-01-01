// UI-03 kullanıcının kendi kısayolları ve komut adları (bu tarayıcıda saklanır)
{
  const asil = { ...KISA },
    kucuk = (s) => s.trim().toLocaleLowerCase('tr'),
    girdi = $('#in');
  let metin = '', ozel = {};
  const uygula = () => {
    for (const k of Object.keys(KISA)) delete KISA[k];
    Object.assign(KISA, asil);
    ozel = {};
    for (const parca of metin.split(';')) {
      const [kisa, ad] = parca.split('=').map((s) => kucuk(s || ''));
      if (!/^\p{L}+$/u.test(kisa) || !ad) continue;
      const arac = Object.keys(TOOLS).find((k) => kucuk(TOOLS[k][0]) == ad);
      if (arac) KISA[kisa] = arac;
      else {
        delete KISA[kisa];
        ozel[kisa] = ad;
      }
    }
  };
  try {
    metin = localStorage.getItem('emvalisKisayol') || '';
  } catch {}
  uygula();
  // araç olmayan komutlarda takma ad, Enter'dan önce tam ada çevrilir
  addEventListener('keydown', (v) => {
    const ad = ozel[kucuk(girdi.value)];
    if (v.target != girdi || v.key != 'Enter' || !ad) return;
    girdi.value = ad;
    girdi.dispatchEvent(new Event('input'));
  }, true);
  komutEkle('Proje', 'Kısayolları düzenle', async () => {
    const v = await form('Kısayollar', [{ ad: 'kısayol=komut adı; … (örnek: z=Çizgi; lx=LandXML ver)', deger: metin }]);
    if (!v) return;
    metin = v[0];
    uygula();
    try {
      localStorage.setItem('emvalisKisayol', metin);
    } catch {
      bildir('Kısayollar bu oturum için geçerli, tarayıcıya kaydedilemedi.');
    }
  }, 'Giriş', 'Görünüm');
}
