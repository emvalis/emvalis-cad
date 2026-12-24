// Şerit (ribbon) arayüz: mevcut komut butonlarını kullanır
const SERIT = {
  Proje: {
    Dosya: ['Yeni*', 'Aç / içe aktar*', 'Projeyi kaydet*', 'Örnek proje aç'],
    'Dışa aktar': ['DXF ver', 'NCN ver', 'KML ver', 'Pafta / PDF*'],
    'İçe aktar': ['Excel / CSV nokta al', 'KML al'],
  },
  Giriş: {
    Seçim: ['Seç*', 'Kaydır'],
    Çizim: [
      'Nokta*',
      'Çizgi*',
      'Çoklu çizgi*',
      'Alan*',
      'Daire*',
      'Yay',
      'Dikdörtgen',
      'Elips',
      'Elips yayı',
      'Yazı*',
    ],
    Düzenle: ['Taşı*', 'Kopyala', 'Sil*', 'Paralel', 'Buda', 'Uzat'],
    Sorgu: [
      'Ölç*',
      'Özellikler*',
      'Nokta bul',
      'Nokta editörü*',
      'Ardışık mesafe',
      'Açı sor',
      'Alan sor',
      'Filtreyle seç',
    ],
  },
  Düzenle: {
    Geçmiş: ['Geri al*', 'Yinele*'],
    Dönüştür: ['Taşı*', 'Kopyala*', 'Döndür*', 'Ölçekle*', 'Aynala*'],
    Geometri: ['Paralel', 'Buda', 'Uzat', 'Birleştir', 'Patlat', 'Köşe yuvarlat'],
    Açıklama: ['Ölçülendir*', 'Tarama', 'Karelaj', 'Nokta sembolü'],
  },
  Hesap: {
    Nokta: ['Kutupsal alım*', 'Aplikasyon*', 'Dik inme', 'Kesişim'],
    Kestirme: ['Önden kestirme', 'Geriden kestirme'],
    Ağ: ['Poligon hesabı*', 'Dayalı poligon (açı dengeli)', 'Nivelman'],
    Dönüşüm: ['Datum / dilim dönüşümü', 'Ortak noktayla dönüşüm'],
  },
  Parsel: {
    'İfraz ve tevhit': ['İfraz (alana göre)*', 'İfraz (sabit noktadan)*', 'Tevhit*'],
    Raporlama: ['Kenar ve alan yaz', 'Köşe noktası üret', 'Alan raporu', 'Eşyükselti'],
  },
  Rapor: {
    'Netcad raporları': ['Koordinat çizelgesi*', 'Alan hesap cetveli*', 'Alan krokisi*'],
    Parsel: ['Kenar ve alan yaz*', 'Köşe noktası üret*'],
  },
  Araçlar: {
    Altlık: ['Altlık harita*', 'Görüntü altlığı*'],
    Tabaka: [
      'Seçileni aktif tabakaya al',
      'Tabaka adı değiştir',
      'Tabaka çizgi stili',
      'Tabaka sil',
    ],
  },
  Görünüm: {
    Yakınlaştırma: [
      'Yakınlaştır*',
      'Uzaklaştır*',
      'Pencere büyüt*',
      'Ekrana sığdır*',
      'Önceki görünüm',
    ],
    Ekran: ['Açık / koyu mod*'],
  },
};
const YOL = {
  Seç: 'M5 3l14 8-6 1.5L10 19z',
  Kaydır: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  Çizgi: 'M5 19L19 5M3 19h4M17 5h4',
  'Çoklu çizgi': 'M3 18l6-10 5 7 7-11',
  Alan: 'M4 8l8-5 8 6-3 11H7z',
  Yay: 'M4 18A14 14 0 0118 4M3 18h2M18 3v2',
  Elips: 'M3 12a9 6 0 1018 0a9 6 0 10-18 0',
  'Elips yayı': 'M3 12a9 6 0 0118 0M3 12v3M21 12v3',
  Yinele: 'M15 7l5 5-5 5M20 12H10a6 6 0 000 8',
  'Geri al': 'M9 7L4 12l5 5M4 12h10a6 6 0 010 8',
  Ölç: 'M3 16L16 3l5 5L8 21zM8 11l2 2M11 8l2 2',
  Döndür: 'M19 12a7 7 0 11-3-5.700M17 3v4h-4',
  Ölçekle: 'M4 14h6v6H4zM4 10V4h16v16h-6M12 12l5-5M13 7h4v4',
  Aynala: 'M12 3v18M9 7L3 17h6zM15 7l6 10h-6z',
  Uzat: 'M4 12h11M11 8l4 4-4 4M20 4v16',
  Birleştir: 'M3 7h6l6 10h6M3 17h6',
  Patlat: 'M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',
  'Köşe yuvarlat': 'M4 20V12a8 8 0 018-8h8',
  Özellikler: 'M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4',
  'Nokta bul': 'M10 4a6 6 0 100 12a6 6 0 100-12M15 15l5 5M10 8v4M8 10h4',
  Ölçülendir: 'M4 6v12M20 6v12M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3',
  Tarama: 'M4 4h16v16H4zM4 12l8-8M4 20L20 4M12 20l8-8',
  Karelaj: 'M4 4h16v16H4zM4 12h16M12 4v16',
  'Nokta sembolü': 'M12 3l9 16H3zM12 13v.1',
  'KML al': 'M12 3v12M7 10l5 5 5-5M4 20h16',
  'Excel / CSV nokta al': 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16',
  'Örnek proje aç': 'M12 3l3 6 6 .8-4.500 4.200 1.200 6-5.700-3-5.700 3 1.200-6L3 9.800 9 9z',
  'Altlık harita': 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  'Görüntü altlığı': 'M3 5h18v14H3zM3 17l6-6 5 5 3-3 4 4',
  'Açık / koyu mod': 'M20 14A8 8 0 1110 4a7 7 0 0010 10z',
  Tabaka: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  Kilit: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  Acik: 'M6 11h12v9H6zM8 11V8a4 4 0 017.500-2',
};
const kaynak = (ad) =>
  [...cubuk.querySelectorAll('details button')].find((b) => b.textContent == ad) ||
  [...rail_.children].find((b) => b.title == ad);
const yolu = (ad) =>
  YOL[ad] ||
  IK2[ad] ||
  G_[ad]?.[0] ||
  (/ver$/.test(ad)
    ? 'M12 15V3M7 8l5-5 5 5M4 20h16'
    : /Tabaka|tabaka/.test(ad)
      ? YOL.Tabaka
      : /İfraz|Tevhit|Alan|Köşe|Kenar|Eş/.test(ad)
        ? 'M4 5h16v14H4zM12 5l-2 14'
        : 'M12 4v4M12 16v4M4 12h4M16 12h4M12 9a3 3 0 100 6a3 3 0 100-6');
const serit = el('div', { id: 'serit' }),
  sekmeler = el('div', { id: 'sekmeler' }),
  hizliBar = el('div', { id: 'hizli' });
const komutBtn = (ham, kucukYazi) => {
  const ad = ham.replace('*', ''),
    h = kaynak(ad);
  if (!h) return;
  const b = el('button', { title: ad + (h.dataset.k ? `  (${h.dataset.k})` : '') });
  b.innerHTML =
    ik(yolu(ad)) + (kucukYazi ? '' : `<span>${ad.replace(' (açı dengeli)', '')}</span>`);
  const t = Object.keys(TOOLS).find((k) => TOOLS[k][0] == ad);
  if (t && !kucukYazi) {
    b.dataset.t = t;
    if (tool == t) b.className = 'on';
  }
  b.onclick = () => h.click();
  return b;
};
function sekme(ad) {
  serit.textContent = '';
  for (const b of sekmeler.children) b.classList.toggle('etkin', b.textContent == ad);
  let i = 0;
  for (const [baslik, l] of Object.entries(SERIT[ad])) {
    const g_ = el('div', { className: 'grup' }),
      ic = el('div'),
      kucukler = el('div', { className: 'kucukler' });
    for (const n of l) {
      const b = komutBtn(n);
      if (!b) continue;
      b.style.setProperty('--i', i++);
      if (n.endsWith('*')) {
        b.setAttribute('data-buyuk', '');
        ic.append(b);
      } else kucukler.append(b);
    }
    if (kucukler.children.length) ic.append(kucukler);
    g_.append(ic, el('small', { textContent: baslik }));
    serit.append(g_);
  }
}
for (const ad of Object.keys(SERIT))
  sekmeler.append(el('button', { textContent: ad, onclick: () => sekme(ad) }));
for (const ad of ['Yeni', 'Aç / içe aktar', 'Projeyi kaydet', 'Geri al', 'Yinele'])
  hizliBar.append(komutBtn(ad, true));
cubuk.hidden = true;
rail_.hidden = true;
const sag_ = el('div', { id: 'sagust' });
for (const ad of ['Ayarlar', 'Yardım']) {
  const h = [...cubuk.children].find((b) => b.textContent == ad);
  sag_.append(el('button', { textContent: ad, onclick: () => h.click() }));
}
sag_.prepend(tb);
sag_.append(tamBtn);
tb.style.margin = '';
$('header b').after(hizliBar, sekmeler);
$('header').append(sag_);
$('header').after(serit);
$('#beta').textContent = 'Beta: resmî işte kullanmayın';
$('#beta').style.margin = '';
$('#cmd').append($('#beta'));
// Sol panel
bas.innerHTML = ik(YOL.Tabaka) + '<span>Tabakalar</span>';
olay.dinle('tabakalar', () => {
  [...$('#layers').children].forEach((d, i) => {
    const b = d.querySelector('button');
    if (b) b.innerHTML = ik(D.ly[i].kilit ? YOL.Kilit : YOL.Acik);
  });
});
// Yeni görünüm ilk açılışta koyu (Netcad alışkanlığı); sonradan değiştirilebilir
if (!oku('serit')) {
  yaz('serit', '1');
  tema('koyu');
}
// Tek komut kaydı: menü (Ctrl+K araması) ve şerit birlikte güncellenir
function komutEkle(menu, ad, is, sekmeAdi, grup) {
  const b = el('button', { textContent: ad });
  if (typeof is == 'string') {
    b.dataset.t = is;
    const k = Object.keys(KISA).find((k) => KISA[k] == is);
    if (k) b.dataset.k = k;
    b.onclick = () => setTool(is);
  } else b.onclick = () => is().catch((e) => bildir(e));
  [...cubuk.querySelectorAll('details')]
    .find((d) => d.firstChild.textContent == menu)
    .lastChild.append(b);
  (SERIT[sekmeAdi][grup] ||= []).push(ad);
  sekme(sekmeler.querySelector('.etkin')?.textContent || 'Giriş');
}
sekme('Giriş');
layers();
draw();
