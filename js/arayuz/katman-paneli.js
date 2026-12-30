// GA-12 Katman paneli: araç düğmeleri, satır simgeleri, çift tıkla ad değiştirme, sağ tık menüsü
const KATMAN_IKON = {
  ekle: 'M12 5v14M5 12h14',
  sil: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  ac: 'M2 12q10-13 20 0q-10 13-20 0zM9 12a3 3 0 106 0a3 3 0 10-6 0',
  kapat: 'M2 12q10-13 20 0q-10 13-20 0zM4 20L20 4',
  kilitle: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  suz: 'M4 5h16l-6 8v6l-4-2v-4z',
  yazici: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z',
};
const katmanIkon = (ad) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${KATMAN_IKON[ad]}"/></svg>`;

const katmanAra = el('input', { type: 'search', id: 'katman-ara', placeholder: 'Tabaka süz', hidden: true });
function katmanSuz() {
  const q = katmanAra.hidden ? '' : katmanAra.value.trim().toLocaleLowerCase('tr');
  const satirlar = [...$('#layers').querySelectorAll('.ly')];
  satirlar.forEach((d, i) => (d.hidden = !!q && !D.ly[i].n.toLocaleLowerCase('tr').includes(q)));
  for (const h of $('#layers').querySelectorAll('.lygrup')) h.hidden = !!q;
}
katmanAra.oninput = katmanSuz;

function katmanDegis(is) {
  mark();
  is();
  sel.clear();
  refresh();
}
const tumunuGoster = (acik) => katmanDegis(() => D.ly.forEach((l) => (l.v = acik && !l.don)));

async function katmanAdDegistir(ad) {
  const v = await sor(`"${ad}" tabakasının yeni adı`, ad);
  if (v === null) return;
  try {
    tabakaYenidenAdlandir(ad, v);
  } catch (h) {
    bildir(h);
  }
}

{
  const cubukK = el('div', { id: 'katman-arac' }),
    ekle = $('#addly');
  const dugme = (ikon, ad, is, b = el('button')) => {
    b.innerHTML = katmanIkon(ikon);
    b.title = ad;
    b.setAttribute('aria-label', ad);
    if (is) b.onclick = is;
    cubukK.append(b);
  };
  $('#layers').before(cubukK, katmanAra);
  katmanAra.after($('#tyonac'));
  dugme('ekle', 'Tabaka ekle', null, ekle); // mevcut ekleme işlevi korunur
  dugme('sil', 'Etkin tabakayı sil', () => tabakalariSil(new Set([cur])));
  dugme('ac', 'Tümünü aç', () => tumunuGoster(true));
  dugme('kapat', 'Tümünü kapat', () => tumunuGoster(false));
  dugme('kilitle', 'Etkin tabakayı kilitle / aç', () => katmanDegis(() => (layer(cur).kilit = !layer(cur).kilit)));
  dugme('suz', 'Tabaka süz', () => {
    katmanAra.hidden = !katmanAra.hidden;
    katmanAra.value = '';
    katmanSuz();
    if (!katmanAra.hidden) katmanAra.focus();
  });
}

// sağ tık menüsü
const katmanMenu = el('div', { id: 'katman-menu', hidden: true });
document.body.append(katmanMenu);
function katmanMenuAc(l, x, y) {
  const maddeler = [
    ['Etkin yap', () => (l.don ? bildir('Donmuş tabaka etkin yapılamaz.') : ((cur = l.n), layers()))],
    ['Adını değiştir…', () => katmanAdDegistir(l.n)],
    !l.don && [l.v ? 'Gizle' : 'Göster', () => katmanDegis(() => (l.v = !l.v))],
    !l.don && ['Yalnız bunu göster', () => katmanDegis(() => D.ly.forEach((x_) => (x_.v = x_ == l)))],
    [l.kilit ? 'Kilidi aç' : 'Kilitle', () => katmanDegis(() => (l.kilit = !l.kilit))],
    [l.yazdir === false ? 'Yazdırmaya aç' : 'Yazdırmaya kapat', () => katmanYazdir(l)],
    [
      'Objelerini seç',
      () => {
        const s = D.e.filter((e) => e.layer == l.n);
        if (!s.length || !l.v || l.kilit) return bildir('Seçilebilecek obje yok (tabaka boş, gizli ya da kilitli).');
        setTool('sec');
        sel = new Set(s);
        draw();
      },
    ],
    ['Sil…', () => tabakalariSil(new Set([l.n]))],
    ['Tabaka yöneticisi…', () => $('#tyonac').click()],
  ].filter(Boolean);
  katmanMenu.replaceChildren(
    ...maddeler.map(([ad, is]) =>
      el('button', {
        textContent: ad,
        onclick: () => {
          katmanMenu.hidden = true;
          is();
        },
      }),
    ),
  );
  katmanMenu.hidden = false;
  katmanMenu.style.left = Math.max(4, Math.min(x, innerWidth - katmanMenu.offsetWidth - 4)) + 'px';
  katmanMenu.style.top = Math.max(4, Math.min(y, innerHeight - katmanMenu.offsetHeight - 4)) + 'px';
}
addEventListener('pointerdown', (e) => katmanMenu.contains(e.target) || (katmanMenu.hidden = true));
addEventListener('keydown', (e) => e.key == 'Escape' && (katmanMenu.hidden = true), true);

function katmanYazdir(l) {
  katmanDegis(() => (l.yazdir === false ? delete l.yazdir : (l.yazdir = false)));
}

let sonTik = { ad: null, an: 0 };
olay.dinle('tabakalar', () => {
  [...$('#layers').querySelectorAll('.ly')].forEach((d, i) => {
    const l = D.ly[i],
      goz = d.querySelector('input[type=checkbox]'),
      ad = d.querySelector('span'),
      etkinYap = ad.onclick;
    goz.className = 'gor';
    goz.title = l.v ? 'Gizle' : 'Göster';
    ad.title = 'Tıkla: etkin yap, çift tıkla: adını değiştir';
    // ilk tık listeyi yeniden kurduğu için çift tık burada zamanla ayırt edilir
    ad.onclick = (e) => {
      const cift = sonTik.ad == l.n && Date.now() - sonTik.an < 400;
      sonTik = { ad: cift ? null : l.n, an: Date.now() };
      if (cift) katmanAdDegistir(l.n);
      else etkinYap?.call(ad, e);
    };
    d.oncontextmenu = (e) => {
      e.preventDefault();
      katmanMenuAc(l, e.clientX, e.clientY);
    };
    const y = el('button', { className: 'yaz' + (l.yazdir === false ? ' kapali' : '') });
    y.innerHTML = katmanIkon('yazici');
    y.title = l.yazdir === false ? 'Yazdırılmıyor (aç)' : 'Yazdırılıyor (kapat)';
    y.setAttribute('aria-pressed', l.yazdir !== false);
    y.onclick = () => katmanYazdir(l);
    d.append(y);
  });
  katmanSuz();
});
layers();
