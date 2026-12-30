// CZ-05 çizgi / alan dönüşümleri. Alan = kapalı 'L' objesi (closed: true)
function seciliCizgiler(kosul) {
  return [...sel].filter((e) => e.t == 'L' && !e.olcu && !e.lider && !kilitliObje(e) && kosul(e));
}
function cizgiDonustur(liste, hata, islem) {
  if (!liste.length) return bildir(hata);
  mark(); // hepsi tek adımda geri alınır
  liste.forEach(islem);
  refresh();
}
const ayniYer = (a, b) => dist(a, b) < 0.001;
// ilk noktada biten çizgide yinelenen son köşe alana alınmaz
const alanKoseleri = (e) => (e.p.length > 1 && ayniYer(e.p[0], e.p.at(-1)) ? e.p.slice(0, -1) : e.p);
function cizgiKapat() {
  cizgiDonustur(
    seciliCizgiler((e) => !e.closed && alanKoseleri(e).length >= 3 && area(alanKoseleri(e)) > 1e-6),
    'Önce en az 3 köşeli, alan oluşturan açık bir çizgi seçin.',
    (e) => {
      e.p = alanKoseleri(e);
      e.closed = true;
    },
  );
}
function alanBilgisiniSil(e) {
  e.closed = false;
  delete e.tarama;
  delete e.delik;
}
// son kenar (son köşe – ilk köşe) silinir
function cizgiAc() {
  cizgiDonustur(
    seciliCizgiler((e) => e.closed && !e.delik?.length),
    'Önce deliksiz bir alan seçin (delikli alan için “Alanı çizgiye çevir”).',
    alanBilgisiniSil,
  );
}
// sınır aynen kalır: ilk köşe sona eklenir, delikler ayrı çizgi olur
function alanCizgiye() {
  cizgiDonustur(
    seciliCizgiler((e) => e.closed),
    'Önce bir alan seçin.',
    (e) => {
      const halka = (p) => [...p, [...p[0]]];
      for (const h of e.delik || []) D.e.push({ layer: e.layer, renk: e.renk, kal: e.kal, tip: e.tip, t: 'L', p: halka(h) });
      e.p = halka(e.p);
      alanBilgisiniSil(e);
    },
  );
}
komutEkle('Objeler', 'Çizgiyi kapat (alan yap)', cizgiKapat, 'Giriş', 'Düzenleme');
komutEkle('Objeler', 'Çizgiyi aç', cizgiAc, 'Giriş', 'Düzenleme');
komutEkle('Objeler', 'Alanı çizgiye çevir', alanCizgiye, 'Giriş', 'Düzenleme');
