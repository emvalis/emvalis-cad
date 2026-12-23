// Tam ekran, ayarlar, durum çubuğu (F3/F7/F8), seçim penceresi, taşınabilir pencereler
const ayar = { zemin: '', imlec: 100, ondalik: 3, izgara: false, dik: false, animasyon: true };
try {
  Object.assign(ayar, JSON.parse(oku('ayar')));
} catch {}
const el = (t, o = {}) => Object.assign(document.createElement(t), o);

// Tam ekran (F11)
const tamBtn = el('button', { textContent: '⛶ Tam ekran', title: 'Tam ekran (F11)' });
$('header').append(tamBtn);
const tamEkran = () => {
  const p = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
  if (!p) bildir('Bu tarayıcı tam ekranı desteklemiyor.');
  else p.catch(() => bildir('Tam ekran açılamadı.'));
};
tamBtn.onclick = tamEkran;
document.addEventListener(
  'fullscreenchange',
  () => (tamBtn.textContent = document.fullscreenElement ? '🗗 Tam ekrandan çık' : '⛶ Tam ekran'),
);

// Zemin ve ızgara
const renk0 = renk;
window.renk = (c) => (ayar.zemin ? c : renk0(c));
const altlik0 = altlikCiz;
altlikCiz = () => {
  altlik0();
  if (!ayar.izgara) return;
  const d = 10 ** Math.ceil(Math.log10(40 / view.k)),
    [y0, x0] = U(0, H),
    [y1, x1] = U(W, 0);
  g.save();
  g.strokeStyle = '#8884';
  g.lineWidth = 1;
  g.beginPath();
  for (let y = Math.ceil(y0 / d) * d; y <= y1; y += d) {
    const a = S([y, x0])[0];
    g.moveTo(a, 0);
    g.lineTo(a, H);
  }
  for (let x = Math.ceil(x0 / d) * d; x <= x1; x += d) {
    const b = S([y0, x])[1];
    g.moveTo(0, b);
    g.lineTo(W, b);
  }
  g.stroke();
  g.restore();
};

// Dik mod

function uygulaAyar() {
  cv.style.background = ayar.zemin;
  document.documentElement.classList.toggle('sakin', !ayar.animasyon);
  yaz('ayar', JSON.stringify(ayar));
  durumCiz();
  draw();
}

// Durum çubuğu
[...document.querySelectorAll('button')]
  .find((b) => b.textContent.startsWith('Yakalama'))
  ?.remove();
const durum = el('div', { id: 'durum' });
$('#xy').before(durum);
const MOD = [
  ['F3', 'YAKALA', () => snap, () => (snap = !snap)],
  ['F7', 'IZGARA', () => ayar.izgara, () => (ayar.izgara = !ayar.izgara)],
  ['F8', 'DİK', () => ayar.dik, () => (ayar.dik = !ayar.dik)],
];
function durumCiz() {
  durum.textContent = '';
  for (const [k, ad, acikMi, degis] of MOD)
    durum.append(
      el('button', {
        textContent: ad,
        title: k,
        className: acikMi() ? 'on' : '',
        onclick: () => {
          degis();
          uygulaAyar();
        },
      }),
    );
}

// Ayarlar penceresi
const ap = el('dialog', { id: 'ayar' });
document.body.append(ap);
const secenek = (id, ad, l, v) =>
  `<label>${ad}<select id="${id}">${l.map(([d, a]) => `<option value="${d}" ${String(d) == String(v) ? 'selected' : ''}>${a}</option>`).join('')}</select></label>`;
function ayarlar() {
  ap.innerHTML =
    '<h3>Ayarlar</h3>' +
    secenek(
      'tema',
      'Tema',
      [
        ['acik', 'Açık'],
        ['koyu', 'Koyu'],
      ],
      acik() ? 'acik' : 'koyu',
    ) +
    secenek(
      'zemin',
      'Çizim zemini',
      [
        ['', 'Temaya göre'],
        ['#000000', 'Siyah'],
        ['#2b2f36', 'Koyu gri'],
        ['#0c1f33', 'Lacivert'],
      ],
      ayar.zemin,
    ) +
    secenek(
      'imlec',
      'Artı imleç',
      [
        [100, 'Tam ekran boyu'],
        [120, 'Orta'],
        [40, 'Küçük'],
      ],
      ayar.imlec,
    ) +
    secenek(
      'ondalik',
      'Koordinat ondalığı',
      [
        [2, '2'],
        [3, '3'],
        [4, '4'],
      ],
      ayar.ondalik,
    ) +
    secenek(
      'animasyon',
      'Animasyonlar',
      [
        [1, 'Açık'],
        [0, 'Kapalı'],
      ],
      +ayar.animasyon,
    ) +
    '<form method="dialog"><button>Kapat</button></form>';
  ap.onchange = (e) => {
    const { id, value: v } = e.target;
    if (id == 'tema') tema(v);
    else ayar[id] = id == 'zemin' ? v : id == 'animasyon' ? v == '1' : +v;
    uygulaAyar();
  };
  ap.showModal();
}
cubuk.append(el('button', { textContent: 'Ayarlar', onclick: ayarlar }));

// İmleç boyu, ondalık, seçim penceresi
const secim = el('div', { id: 'secim', hidden: true });
$('main').append(secim);
cv.addEventListener('pointermove', (v) => {
  const x = v.offsetX,
    y = v.offsetY,
    n = ayar.imlec;
  if (mouse)
    $('#xy').textContent =
      `Y: ${mouse[0].toFixed(ayar.ondalik)}   X: ${mouse[1].toFixed(ayar.ondalik)}`;
  if (n > 100) {
    Object.assign(yatay.style, { left: cv.offsetLeft + x - n / 2 + 'px', width: n + 'px' });
    Object.assign(dikey.style, { top: cv.offsetTop + y - n / 2 + 'px', height: n + 'px' });
  } else if (n < 100) {
    Object.assign(yatay.style, { left: cv.offsetLeft + x - n / 2 + 'px', width: n + 'px' });
    Object.assign(dikey.style, { top: cv.offsetTop + y - n / 2 + 'px', height: n + 'px' });
  }
  if (!kutu) return;
  const [a, b] = kutu;
  secim.hidden = false;
  secim.className = x < a ? 'kesen' : '';
  Object.assign(secim.style, {
    left: cv.offsetLeft + Math.min(a, x) + 'px',
    top: cv.offsetTop + Math.min(b, y) + 'px',
    width: Math.abs(x - a) + 'px',
    height: Math.abs(y - b) + 'px',
  });
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => (secim.hidden = true));

// Yumuşak "ekrana sığdır"
let kare = 0;
const sigdir = fit;
fit = () => {
  cancelAnimationFrame(kare);
  const a = { ...view };
  sigdir();
  const b = { ...view };
  if (!ayar.animasyon || (a.k == b.k && a.y == b.y && a.x == b.x)) return;
  view = { ...a };
  const t0 = performance.now();
  const adim = (t) => {
    const u = Math.min(1, Math.max(0, (t - t0) / 280)),
      e = 1 - (1 - u) ** 3;
    view = { y: a.y + (b.y - a.y) * e, x: a.x + (b.x - a.x) * e, k: a.k * (b.k / a.k) ** e };
    draw();
    if (u < 1) kare = requestAnimationFrame(adim);
  };
  kare = requestAnimationFrame(adim);
};
for (const t of ['wheel', 'pointerdown']) cv.addEventListener(t, () => cancelAnimationFrame(kare));

// Pencereleri başlığından taşıma
addEventListener('pointerdown', (e) => {
  const h = e.target.closest?.('dialog h3');
  if (!h) return;
  const d = h.closest('dialog'),
    [px = 0, py = 0] = (d.style.translate || '')
      .split(' ')
      .map(parseFloat)
      .map((n) => n || 0),
    x = e.clientX,
    y = e.clientY;
  h.setPointerCapture(e.pointerId);
  h.onpointermove = (m) => (d.style.translate = `${px + m.clientX - x}px ${py + m.clientY - y}px`);
  h.onpointerup = h.onpointercancel = () => (h.onpointermove = null);
});

// Kısayollar
addEventListener(
  'keydown',
  (e) => {
    if (e.key == 'F11') {
      e.preventDefault();
      tamEkran();
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    const m = MOD.find((m) => m[0] == e.key);
    if (m) {
      e.preventDefault();
      m[3]();
      uygulaAyar();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() == 's') {
      e.preventDefault();
      $('#save').click();
    } else if (e.key == 'Escape') for (const d of cubuk.querySelectorAll('details')) d.open = false;
  },
  true,
);
yardim.querySelector('pre').textContent +=
  '\nF3 yakalama   F7 ızgara   F8 dik mod\nF11 tam ekran   Ctrl+S projeyi kaydet';
uygulaAyar();
