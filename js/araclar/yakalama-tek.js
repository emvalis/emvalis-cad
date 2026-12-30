// YK-02 Tek seferlik yakalama: nokta verirken Shift (ya da Ctrl) + sağ tık ile tür seçilir.
// Seçilen tür yalnız sıradaki nokta için geçerlidir; öbür türler o sırada kapalıdır.
const TEK_TUR = [
  ['uc', 'Uç / nokta'],
  ['orta', 'Orta'],
  ['kes', 'Kesişim'],
  ['mer', 'Merkez'],
  ['ceyrek', 'Çeyrek'],
  ['agirlik', 'Alan ağırlık merkezi'],
  ['dik', 'Dik'],
  ['teg', 'Teğet'],
  ['yakin', 'En yakın'],
  ['uzanti', 'Uzantı'],
  ['paralel', 'Paralel'],
  ['yok', 'Yakalamasız'],
];
// nokta istemeyen (obje seçtiren ya da ham nokta isteyen) araçlar
const TEK_YOK = ['sec', 'kay', 'OF', 'TR', 'EX', 'IF', 'AL', 'AB', 'UC', 'YI', 'BB', 'KE', 'KS', 'KR', 'UD', 'YV', 'PH', 'TTY', 'TTT', 'MT', 'OR', 'OC', 'ZW'];
let tekYakalama = null; // { tur, ad, yak, snap }

const tekUygun = () => !TEK_YOK.includes(tool) && !(tool == 'ES' && pts.length < 2);

function tekBitir() {
  if (!tekYakalama) return;
  Object.assign(YAK, tekYakalama.yak);
  snap = tekYakalama.snap;
  tekYakalama = null;
  draw();
}
function tekBasla(tur, ad) {
  tekBitir();
  tekYakalama = { tur, ad, yak: { ...YAK }, snap };
  for (const k of Object.keys(YAK)) YAK[k] = k == tur;
  snap = tur != 'yok';
  draw();
}
function tekMenu(x, y) {
  sag.replaceChildren(
    ...TEK_TUR.map(([tur, ad]) => {
      const b = el('button', { type: 'button', textContent: ad, onclick: () => ((sag.hidden = true), tekBasla(tur, ad)) });
      // dik ve teğet, önceki bir noktaya göre hesaplanır
      b.disabled = (tur == 'dik' || tur == 'teg' || tur == 'paralel') && !pts.length;
      b.dataset.tek = tur;
      return b;
    }),
  );
  sag.hidden = false;
  sag.style.maxHeight = '90vh';
  sag.style.overflowY = 'auto';
  sag.style.left = Math.max(0, Math.min(x, innerWidth - sag.offsetWidth)) + 'px';
  sag.style.top = Math.max(0, Math.min(y, innerHeight - sag.offsetHeight)) + 'px';
}

// tuvalin kendi işleyicilerinden önce çalışır: sağ tık çizimi bitirmesin, ıskalayan tık nokta olmasın
addEventListener(
  'pointerdown',
  (v) => {
    if (v.target != cv) return;
    if (v.button == 2 && (v.shiftKey || v.ctrlKey) && tekUygun()) {
      v.preventDefault();
      v.stopImmediatePropagation();
      return tekMenu(v.clientX, v.clientY);
    }
    sag.hidden = true;
    if (!tekYakalama) return;
    if (v.button == 2) return tekBitir();
    if (v.button != 0) return;
    if (tekYakalama.tur != 'yok' && !snapped(v.offsetX, v.offsetY).s) {
      v.stopImmediatePropagation();
      return toast(`${tekYakalama.ad}: yakalanacak yer yok (Esc: vazgeç)`);
    }
    setTimeout(tekBitir); // nokta bu olayda alınır, sonra eski ayarlara dönülür
  },
  true,
);
addEventListener(
  'keydown',
  (v) => {
    if (v.key == 'Escape' && (tekYakalama || (!sag.hidden && sag.querySelector('[data-tek]')))) {
      v.preventDefault();
      v.stopImmediatePropagation(); // yalnız tek yakalama iptal edilir, çizim sürer
      sag.hidden = true;
      tekBitir();
    } else if (v.key == 'Enter' && v.target == $('#in')) setTimeout(tekBitir); // nokta klavyeden verildi
  },
  true,
);
olay.dinle('arac-istendi', tekBitir);
// yakalama ayar penceresi geçici değerleri göstermesin / kaydetmesin
document.querySelector('input[data-y]').closest('dialog').addEventListener('toggle', tekBitir);
addEventListener('click', (v) => v.target.textContent == 'Yakalama türleri' && tekBitir(), true);

olay.dinle('cizildi', () => {
  if (!tekYakalama) return;
  const metin = `Tek seferlik yakalama: ${tekYakalama.ad}  (Esc: vazgeç)`;
  g.save();
  g.setLineDash([]);
  g.font = '13px sans-serif';
  g.fillStyle = '#d97a00';
  g.fillRect(8, 8, g.measureText(metin).width + 16, 24);
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.fillText(metin, 16, 20);
  g.restore();
});
yardim.querySelector('pre').textContent += '\nNokta verirken Shift / Ctrl + sağ tık: tek seferlik yakalama türü';
