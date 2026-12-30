// GA-03: başlık satırı (hızlı erişim, proje adı) ve uygulama menüsü
const UYG_MENU = [
  ['Yeni'],
  ['Aç / içe aktar', 'Aç…'],
  ['Projeyi kaydet', 'Kaydet'],
  ['Projelerim'],
  ['İçe aktar', null, ['Excel / CSV nokta al', 'KML / KMZ / GPX al', 'GeoJSON / Shapefile al']],
  ['Dışa aktar', null, ['DXF ver', 'NCN ver', 'KML ver', 'GeoJSON ver', 'Shapefile ver', 'GPX ver', 'Ekran görüntüsü (PNG) ver']],
  ['Pafta / PDF', 'Yazdır (Pafta / PDF)…'],
  ['Ayarlar'],
  ['Kişiselleştir'],
];
const uygKomut = (ad) => (kaynak(ad) || [...cubuk.children].find((b) => b.textContent == ad))?.click();
const uygDugme = el('button', { id: 'uyg', textContent: 'Emvalis ▾', title: 'Uygulama menüsü' }),
  uygMenu = el('div', { id: 'uygmenu', hidden: true });
const uygKapat = () => (uygMenu.hidden = true);
const uygSatir = (yazi, is) =>
  el('button', {
    textContent: yazi,
    onclick: () => {
      uygKapat();
      is();
    },
  });

function uygAc() {
  uygMenu.replaceChildren();
  for (const [ad, yazi, alt_] of UYG_MENU) {
    if (!alt_) {
      uygMenu.append(uygSatir(yazi || ad, () => uygKomut(ad)));
      continue;
    }
    const d = el('details', { name: 'uyg-alt' });
    d.append(el('summary', { textContent: ad }), ...alt_.map((a) => uygSatir(a, () => uygKomut(a))));
    uygMenu.append(d);
  }
  // tarayıcı dosya yolunu saklayamaz: burada tarayıcıda kayıtlı son projeler listelenir
  if (acikProjeler.length) {
    uygMenu.append(el('small', { textContent: 'Son projeler' }));
    for (const ad of [...acikProjeler].reverse())
      uygMenu.append(uygSatir(ad, () => [...projeSeridi.children].find((b) => b.textContent == ad)?.click()));
  }
  uygMenu.hidden = false;
}
uygDugme.onclick = () => (uygMenu.hidden ? uygAc() : uygKapat());
addEventListener('pointerdown', (e) => {
  if (!uygMenu.contains(e.target) && e.target != uygDugme) uygKapat();
});
addEventListener('keydown', (e) => e.key == 'Escape' && uygKapat(), true);

hizliBar.replaceChildren(
  ...['Yeni', 'Aç / içe aktar', 'Projeyi kaydet', 'Pafta / PDF', 'Geri al', 'Yinele', 'Özellikler', 'Ekrana sığdır', 'Pencere büyüt']
    .map((ad) => komutBtn(ad, true))
    .filter(Boolean),
);

const projeBasligi = el('div', { id: 'baslik-proje' }),
  sekmeSatiri = el('div', { id: 'sekme-satiri' });
function baslikYaz() {
  const ad = D.ad || 'Adsız proje';
  projeBasligi.textContent = (kirli.hidden ? '' : '● ') + ad + ' - Emvalis CAD';
  projeBasligi.title = kirli.hidden ? ad : ad + ' (dosyaya kaydedilmedi)';
  document.title = projeBasligi.textContent + ' (Beta)';
}
new MutationObserver(baslikYaz).observe(kirli, { attributes: true });
olay.dinle('degisti', baslikYaz);
$('header b').remove();
sekmeSatiri.append(uygDugme, sekmeler, seritDugme);
$('header').prepend(hizliBar, projeBasligi);
$('header').append(sag_, sekmeSatiri);
document.body.append(uygMenu);
baslikYaz();
seritGoster(!oku('serit-gizli'));
