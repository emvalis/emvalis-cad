// YK-03 Kutupsal izleme (F4): imleç, son noktadan açı adımının katlarına yaklaşınca doğrultuya kilitlenir.
// Açı semt yönündedir: kuzeyden (X ekseni) saat yönüne; ya da son kenara göre ölçülür.
const KUTUP_ADIM = ['5°', '10°', '15°', '30°', '45°', '90°', '5g', '10g', '25g', '50g'];
const KUTUP_REF = ['kuzeye göre (semt)', 'son kenara göre'];
ayar.kutup ??= false;
ayar.kutupAdim ??= '45°';
ayar.kutupRef ??= KUTUP_REF[0];
if (ayar.kutup) ayar.dik = false;
let kutupHat = null; // { bas, aci (grad) }: imleç bir kutupsal hattın üstündeyse

// sağa yukarı yön: semt açısı (radyan) → [dY, dX]
function kutupAcisi(q, l, onceki) {
  const adim = parseFloat(ayar.kutupAdim) * (ayar.kutupAdim.endsWith('g') ? Math.PI / 200 : Math.PI / 180),
    taban = ayar.kutupRef == KUTUP_REF[1] && onceki ? Math.atan2(l[0] - onceki[0], l[1] - onceki[1]) : 0;
  return taban + Math.round((Math.atan2(q[0] - l[0], q[1] - l[1]) - taban) / adim) * adim;
}

NOKTA_SON.push((q) => {
  kutupHat = null;
  if (!ayar.kutup || q.s || !pts.length || kilitGecerli() || IZ_YOK.includes(tool) || tool == 'C') return q;
  const l = pts.at(-1),
    a = kutupAcisi(q, l, pts.at(-2)),
    d = [Math.sin(a), Math.cos(a)];
  let t = (q[0] - l[0]) * d[0] + (q[1] - l[1]) * d[1];
  if (!(t > 0) || Math.hypot(q[0] - l[0] - d[0] * t, q[1] - l[1] - d[1] * t) > (8 * dokunmaPay) / view.k) return q;
  // nokta izleme bir koordinatı hizaladıysa o değer korunur, öbürü hattan bulunur
  if (IZ.hat.length > 1) return q;
  if (IZ.hat.length) {
    const i = q[0] === IZ.hat[0][0] ? 0 : 1,
      u = (q[i] - l[i]) / d[i];
    if (!(Math.abs(d[i]) > 1e-9 && u > 0)) return q;
    t = u;
  }
  q[0] = l[0] + d[0] * t;
  q[1] = l[1] + d[1] * t;
  kutupHat = { bas: l, aci: (((a * 200) / Math.PI) % 400 + 400) % 400 };
  return q;
});

olay.dinle('cizildi', () => {
  if (!kutupHat || !mouse || mouse.s || pts.at(-1) !== kutupHat.bas) return;
  const [a, b] = S(kutupHat.bas),
    [c, d] = S(mouse),
    boy = Math.hypot(c - a, d - b) || 1;
  g.save();
  g.strokeStyle = g.fillStyle = '#19a35b';
  g.lineWidth = 1;
  g.setLineDash([2, 4]);
  g.beginPath();
  g.moveTo(a, b);
  g.lineTo(c + ((c - a) / boy) * 2000, d + ((d - b) / boy) * 2000);
  g.stroke();
  g.font = '12px sans-serif';
  g.fillText(`Kutupsal ${+kutupHat.aci.toFixed(4)}g`, c + 14, d - 28);
  g.restore();
});

// dik mod ile kutupsal izleme birlikte açık olmaz
const kutupDik = MOD.find((m) => m[0] == 'F8'),
  kutupDikDegis = kutupDik[3];
kutupDik[3] = () => {
  kutupDikDegis();
  if (ayar.dik) ayar.kutup = false;
};
MOD.push([
  'F4',
  'KUTUPSAL',
  () => ayar.kutup,
  () => {
    ayar.kutup = !ayar.kutup;
    if (ayar.kutup) ayar.dik = false;
  },
]);

async function kutupKur() {
  const v = await form('Kutupsal izleme', [
    { ad: 'Açı adımı (° derece, g grad)', secenek: KUTUP_ADIM, deger: ayar.kutupAdim },
    { ad: 'Açı başlangıcı', secenek: KUTUP_REF, deger: ayar.kutupRef },
  ]);
  if (!v) return;
  [ayar.kutupAdim, ayar.kutupRef] = v;
  ayar.kutup = true;
  ayar.dik = false;
  uygulaAyar();
}
// durum çubuğundaki düğmeye sağ tık (dokunmatikte uzun basma): açı adımı
durum.addEventListener('contextmenu', (e) => {
  if (e.target.textContent != 'KUTUPSAL') return;
  e.preventDefault();
  kutupKur();
});
olay.dinle('cizim-istendi', () => {
  for (const b of durum.children)
    if (b.textContent == 'KUTUPSAL') b.title = `F4 · ${ayar.kutupAdim} · sağ tık: açı adımı`;
});
uygulaAyar();
yardim.querySelector('pre').textContent += '\nF4 kutupsal izleme (açı adımı: KUTUPSAL düğmesine sağ tık)';
