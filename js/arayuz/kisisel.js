// GA-22 Kişiselleştirme: hızlı erişime sabitleme, kısayol değiştirme, düzeni hatırlama / sıfırlama
{
  const ANAHTAR = 'emvalis-kisisel',
    EN_COK = 14,
    hizliVarsayilan = [...hizliBar.children].map((b) => b.dataset.komut),
    kisaVarsayilan = { ...KISA };
  let kayit = {};
  try {
    kayit = JSON.parse(localStorage.getItem(ANAHTAR)) || {};
  } catch {}
  kayit.kisa ||= {}; // araç kodu -> kısayol ('' = kısayolsuz)
  if (!Array.isArray(kayit.hizli)) kayit.hizli = null;
  const kaydet = () => yaz(ANAHTAR, JSON.stringify(kayit));
  const hizliListe = () => kayit.hizli || hizliVarsayilan;
  const komutAdlari = () =>
    [...new Set([...hizliVarsayilan, ...[...cubuk.querySelectorAll('details button')].map((b) => b.textContent)])];

  function hizliCiz() {
    hizliBar.replaceChildren(...hizliListe().map((ad) => komutBtn(ad, true)).filter(Boolean));
  }
  function hizliAyarla(liste) {
    kayit.hizli = liste.slice(0, EN_COK);
    kaydet();
    hizliCiz();
  }
  function sabitle(ad) {
    const l = hizliListe();
    if (l.includes(ad)) return hizliAyarla(l.filter((x) => x != ad));
    if (l.length >= EN_COK) return bildir(`Hızlı erişime en çok ${EN_COK} komut sabitlenir.`);
    hizliAyarla([...l, ad]);
  }

  // varsayılanların üstüne kullanıcının seçimleri uygulanır; KISA yerinde değişir
  function kisaUygula() {
    for (const k of Object.keys(KISA)) delete KISA[k];
    Object.assign(KISA, kisaVarsayilan);
    for (const [t, k] of Object.entries(kayit.kisa)) {
      if (!TOOLS[t]) continue;
      for (const [eski, arac] of Object.entries(KISA)) if (arac == t) delete KISA[eski];
      if (k) KISA[k] = t;
    }
    // menü, şerit ve ipuçlarındaki kısayol yazıları
    for (const b of cubuk.querySelectorAll('details button')) {
      const t = b.dataset.t || Object.keys(TOOLS).find((t) => TOOLS[t][0] == b.textContent);
      if (!t) continue;
      const k = kisaBul(t);
      if (k) b.dataset.k = k;
      else delete b.dataset.k;
      if (b.dataset.t) b.title = k ? 'Kısayol: ' + k : '';
    }
    sekme(sekmeler.querySelector('.etkin')?.textContent || 'Giriş');
    hizliCiz();
  }
  const kisaBul = (t) => Object.keys(KISA).find((k) => KISA[k] == t) || '';
  // hata varsa iletisini döndürür
  function kisaAyarla(t, ham) {
    const k = ham.trim().toLocaleLowerCase('tr');
    if (k && !/^\p{L}{1,3}$/u.test(k)) return 'Kısayol 1–3 harf olmalı.';
    if (k && KISA[k] && KISA[k] != t) return `“${k}” zaten “${TOOLS[KISA[k]][0]}” komutunda.`;
    if (k == (Object.keys(kisaVarsayilan).find((x) => kisaVarsayilan[x] == t) || '')) delete kayit.kisa[t];
    else kayit.kisa[t] = k;
    kaydet();
    kisaUygula();
    return '';
  }
  function kisaSifirla() {
    kayit.kisa = {};
    kaydet();
    kisaUygula();
  }
  function duzenSifirla() {
    const genis = innerWidth > 700;
    Object.assign(solDurum, { sekme: 'katman', acik: genis, sabit: genis, gen: genis ? 240 : 190 });
    solUygula();
    kayit.hizli = null;
    delete kayit.sekme;
    kaydet();
    seritGoster(true);
    sekme('Giriş');
    hizliCiz();
  }

  const pencere = el('dialog', { id: 'kisisel' });
  document.body.append(pencere);
  const dugme = (textContent, onclick, title = textContent) =>
    el('button', { type: 'button', textContent, onclick, title });

  function pencereCiz() {
    const l = hizliListe(),
      tasi = (i, d) => {
        const y = [...l];
        [y[i], y[i + d]] = [y[i + d], y[i]];
        hizliAyarla(y);
        pencereCiz();
      };
    const satirlar = l.map((ad, i) => {
      const s = el('div', { className: 'ks-satir' });
      const yukari = dugme('↑', () => tasi(i, -1), ad + ': öne al'),
        asagi = dugme('↓', () => tasi(i, 1), ad + ': arkaya al');
      yukari.disabled = i == 0;
      asagi.disabled = i == l.length - 1;
      s.append(el('span', { textContent: ad }), yukari, asagi, dugme('Kaldır', () => (sabitle(ad), pencereCiz())));
      return s;
    });
    const ekle = el('select', { id: 'ks-ekle' });
    ekle.append(
      new Option('Komut ekle…', ''),
      ...komutAdlari()
        .filter((a) => !l.includes(a))
        .sort((a, b) => a.localeCompare(b, 'tr'))
        .map((a) => new Option(a, a)),
    );
    ekle.onchange = () => ekle.value && (sabitle(ekle.value), pencereCiz());

    const ileti = el('p', { id: 'ks-ileti' });
    ileti.setAttribute('role', 'alert');
    const kisalar = el('div', { id: 'ks-kisa' });
    for (const t of Object.keys(TOOLS).sort((a, b) => TOOLS[a][0].localeCompare(TOOLS[b][0], 'tr'))) {
      const girdi = el('input', { value: kisaBul(t), maxLength: 3, autocomplete: 'off' });
      girdi.dataset.arac = t;
      girdi.onchange = () => {
        ileti.textContent = kisaAyarla(t, girdi.value);
        girdi.value = kisaBul(t);
      };
      // Enter pencereyi kapatmasın, yalnız değeri işlesin
      girdi.onkeydown = (e) => e.key == 'Enter' && (e.preventDefault(), girdi.onchange());
      const s = el('label', { textContent: TOOLS[t][0] });
      s.append(girdi);
      kisalar.append(s);
    }
    const form_ = el('form', { method: 'dialog' });
    form_.append(el('button', { textContent: 'Kapat' }));
    pencere.replaceChildren(
      el('h3', { textContent: 'Kişiselleştir' }),
      el('b', { textContent: 'Hızlı erişim' }),
      ...satirlar,
      ekle,
      el('b', { textContent: 'Kısayollar' }),
      el('small', { textContent: 'Komut satırına yazıp Enter. Boş bırakılırsa kısayol kalkar.' }),
      ileti,
      kisalar,
      dugme('Kısayolları sıfırla', () => (kisaSifirla(), pencereCiz())),
      dugme('Düzeni sıfırla', () => (duzenSifirla(), pencereCiz()), 'Sol panel, şerit, sekme ve hızlı erişim'),
      form_,
    );
  }
  function kisisellestir() {
    pencereCiz();
    pencere.showModal();
  }
  cubuk.append(el('button', { textContent: 'Kişiselleştir', onclick: kisisellestir }));

  // şeritte ya da hızlı erişimde sağ tık (dokunmatikte uzun basma): sabitle / kaldır
  addEventListener('contextmenu', (e) => {
    const b = e.target.closest?.('#serit button[data-komut], #hizli button');
    if (!b) return;
    e.preventDefault();
    const ad = b.dataset.komut;
    sag.replaceChildren(
      dugme(hizliListe().includes(ad) ? 'Hızlı erişimden kaldır' : 'Hızlı erişime sabitle', () => {
        sag.hidden = true;
        sabitle(ad);
      }),
      dugme('Kişiselleştir…', () => {
        sag.hidden = true;
        kisisellestir();
      }),
    );
    sag.hidden = false;
    sag.style.left = Math.max(0, Math.min(e.clientX, innerWidth - sag.offsetWidth)) + 'px';
    sag.style.top = Math.max(0, Math.min(e.clientY, innerHeight - sag.offsetHeight)) + 'px';
  });

  // son açık şerit sekmesi hatırlanır
  sekmeler.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    kayit.sekme = b.textContent;
    kaydet();
  });
  kisaUygula();
  if (kayit.sekme && SERIT[kayit.sekme]) sekme(kayit.sekme);
}
