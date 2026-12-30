// DZ-09: kenara sabitlenen özellik paneli.
// Alanlar Özellikler penceresiyle aynıdır: aynı ozellikler() işlevi panelin kutusuna çizer.
{
  const ANAHTAR = 'emvalis-ozellik-paneli';
  const panel = el('section', { id: 'ozpanel' }),
    baslik = el('button', { id: 'ozbaslik', type: 'button', textContent: 'Özellik paneli' }),
    govde = el('div', { id: 'ozgovde' });
  panel.append(baslik, govde);
  document.querySelector('aside').append(panel);

  let acik = innerWidth > 700;
  try {
    const k = localStorage.getItem(ANAHTAR);
    if (k) acik = k == '1';
  } catch {}
  // panelde en son neyin gösterildiği; aynıysa yeniden çizilmez (yazılan değer kaybolmasın)
  let imza = null,
    gosterilen = null;

  const not = (metin) => govde.append(el('p', { textContent: metin }));
  const ozet = (s) =>
    JSON.stringify([
      tool,
      sel.size,
      D.ly.map((l) => [l.n, !!l.kilit]),
      Object.keys(D.blok || {}),
      s.length == 1 ? s[0] : s.map((e) => e.layer),
    ]);

  const panelCiz = (zorla) => {
    baslik.setAttribute('aria-expanded', acik);
    govde.hidden = !acik;
    if (!acik) return;
    const s = [...sel],
      yeni = ozet(s);
    if (!zorla && yeni == imza && s[0] == gosterilen) return;
    imza = yeni;
    gosterilen = s[0];
    govde.textContent = '';
    if (!s.length) return not('Özelliklerini görmek için bir obje seçin.');
    if (tool != 'sec') return not('Komut sürerken özellikler değiştirilemez.');
    if (s.length > 1) return panelCoklu(s);
    if (layer(s[0].layer).kilit) return not(`“${s[0].layer}” tabakası kilitli.`);
    panelTekli();
  };

  const panelTekli = () => {
    const kutu = el('div');
    govde.append(kutu);
    dlg = kutu;
    let is;
    try {
      // form() ilk await'ten önce, eşzamanlı çizilir
      is = ozellikler();
      const [tamam, vazgec] = ['ok', 'no'].map((v) => kutu.querySelector(`button[value=${v}]`));
      if (tamam) tamam.textContent = 'Uygula';
      if (vazgec) vazgec.textContent = 'Sıfırla';
      kutu.querySelector('h3')?.remove();
    } finally {
      dlg = anaDlg;
    }
    // yalnız düğmeye basıldıysa yeniden çiz; form kendiliğinden biterse sonsuz döngü olmasın
    let basildi = false;
    // yakalama aşaması: bayrak, formun sonucu işlenmeden önce kalkmalı
    kutu.addEventListener('submit', () => (basildi = true), true);
    is.then(
      () => basildi && panelCiz(true),
      (hata) => {
        if (!basildi) return not(String(hata));
        bildir(hata);
        panelCiz(true);
      },
    );
  };

  const panelCoklu = (s) => {
    not(`${s.length} obje seçili`);
    const ayni = s.every((e) => e.layer == s[0].layer),
      liste = el('select'),
      etiket = el('label', { textContent: 'Tabaka' }),
      uygula = el('button', { type: 'button', textContent: 'Uygula' });
    if (!ayni) liste.append(new Option('(farklı)', ''));
    liste.append(...D.ly.map((l) => new Option(l.n, l.n)));
    liste.value = ayni ? s[0].layer : '';
    etiket.append(liste);
    govde.append(etiket, uygula);
    uygula.onclick = () => {
      const hedef = liste.value;
      if (!hedef) return;
      const kilitli = (e) => kilitliNokta(e) || layer(e.layer).kilit,
        degisecek = s.filter((e) => !kilitli(e) && e.layer != hedef),
        atlanan = s.filter(kilitli).length;
      if (degisecek.length) {
        mark();
        for (const e of degisecek) e.layer = hedef;
        refresh();
      }
      if (atlanan) bildir(`${atlanan} kilitli obje değiştirilmedi.`);
    };
  };

  // paneldeki tuşlar çizim kısayollarına (Delete, Ctrl+Z, harfler) gitmesin
  panel.addEventListener('keydown', (v) => {
    v.stopPropagation();
    if (v.key == 'Escape') {
      document.activeElement.blur();
      panelCiz(true);
    }
  });
  const panelAcKapat = () => {
    acik = !acik;
    try {
      localStorage.setItem(ANAHTAR, acik ? '1' : '0');
    } catch {}
    panelCiz(true);
  };
  baslik.onclick = panelAcKapat;
  komutEkle(
    'Görünüm',
    'Özellik paneli',
    // GA-14: panel başka bir sol sekmenin arkasındaysa önce o sekme gösterilir
    async () => {
      if (acik && panel.offsetParent === null) return solGoster('ozellik');
      panelAcKapat();
      if (acik) solGoster('ozellik');
    },
    'Görünüm',
    'Ekran',
  );
  olay.dinle('cizildi', () => panelCiz());
  panelCiz();
}
