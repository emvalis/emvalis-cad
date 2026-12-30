// KG-01..05: nokta izleme. Yakalanan bir noktada kısa süre beklenince nokta işaretlenir;
// imleç o noktanın yatay/düşey hizasına gelince hizaya kilitlenir (F10).
ayar.izleme ??= true;
const IZ = { noktalar: [], hat: [], bekle: null, aday: null };
const IZ_YOK = ['sec', 'kay', 'OF', 'TR', 'EX', 'IF', 'AL', 'AB', 'CB', 'CU', 'YI', 'UC', 'ZW', 'DK', 'ES'];
const izAcik = () => ayar.izleme && !IZ_YOK.includes(tool);
const ayniNokta = (a, b) => a && b && dist(a, b) < 1e-6;

function izDurdur() {
  clearTimeout(IZ.bekle);
  IZ.aday = null;
}
function izTemizle() {
  izDurdur();
  IZ.noktalar = [];
  IZ.hat = [];
}
// işaretli noktayı tekrar beklemek işareti kaldırır; en çok 4 nokta tutulur
function izIsaretle(p) {
  const i = IZ.noktalar.findIndex((q) => ayniNokta(p, q));
  if (i < 0) IZ.noktalar = [...IZ.noktalar, [p[0], p[1], p[2] || 0]].slice(-4);
  else IZ.noktalar.splice(i, 1);
  draw();
}

NOKTA_SON.push((q) => {
  IZ.hat = [];
  if (!izAcik() || q.s || !IZ.noktalar.length || kilitGecerli()) return q;
  const son = ayar.dik && pts.at(-1);
  // i = 0: Y eşitlenir (düşey hat), i = 1: X eşitlenir (yatay hat)
  for (const i of [0, 1]) {
    if (son && q[i] === son[i]) continue; // dik mod bu koordinatı zaten kilitledi
    let en = null,
      m = 8 / view.k;
    for (const p of IZ.noktalar) {
      const d = Math.abs(q[i] - p[i]);
      if (d < m) {
        m = d;
        en = p;
      }
    }
    if (en) {
      q[i] = en[i];
      IZ.hat.push(en);
    }
  }
  return q;
});

cv.addEventListener('pointermove', (v) => {
  if (!izAcik() || pan) return izDurdur();
  const p = snapped(v.offsetX, v.offsetY);
  if (!p.s || p.hat) return izDurdur();
  if (ayniNokta(p, IZ.aday)) return;
  izDurdur();
  IZ.aday = p;
  IZ.bekle = setTimeout(() => izIsaretle(p), 350);
});
cv.addEventListener('pointerleave', izDurdur);
// sol tıklamayla nokta verilince işaretler silinir (bu dinleyici noktayı aldıktan sonra çalışır)
cv.addEventListener('pointerdown', (v) => v.button == 0 && izTemizle());
olay.dinle('arac-istendi', izTemizle);
addEventListener('keydown', (v) => v.key == 'Escape' && izTemizle());

olay.dinle('cizildi', () => {
  if (!izAcik() || !IZ.noktalar.length) return;
  g.save();
  g.strokeStyle = '#19a35b';
  g.lineWidth = 1;
  g.setLineDash([]);
  for (const p of IZ.noktalar) {
    const [a, b] = S(p);
    g.beginPath();
    g.moveTo(a - 6, b);
    g.lineTo(a + 6, b);
    g.moveTo(a, b - 6);
    g.lineTo(a, b + 6);
    g.stroke();
  }
  if (mouse && !mouse.s) {
    g.setLineDash([3, 5]);
    for (const p of IZ.hat) {
      g.beginPath();
      g.moveTo(...S(p));
      g.lineTo(...S(mouse));
      g.stroke();
    }
  }
  g.restore();
});

// tek hat üzerindeyken yazılan sayı, izlenen noktadan imleç yönüne mesafedir
const izTusEski = $('#in').onkeydown;
$('#in').onkeydown = (v) => {
  if (v.key != 'Enter') return izTusEski(v);
  const m = hesapla(v.target.value.trim()),
    bas = IZ.hat.length == 1 && IZ.hat[0];
  if (izAcik() && bas && m > 0 && tool != 'C' && imlec && dist(bas, imlec)) {
    const p = yonde(bas, semt(bas, imlec), m);
    v.target.value = '';
    izTemizle();
    return point(p);
  }
  const yazildi = v.target.value.trim();
  izTusEski(v);
  if (yazildi && !'=<'.includes(yazildi[0])) izTemizle();
};

MOD.push(['F10', 'İZLEME', () => ayar.izleme, () => ((ayar.izleme = !ayar.izleme), izTemizle())]);
durumCiz();
yardim.querySelector('pre').textContent +=
  '\nF10 nokta izleme: yakalanan noktada bekleyin, yatay/düşey hizasından nokta verin';
