// CZ-02 Açıortay (AOR), orta dikme (ODK) ve verilen semtte çizgi (SMT).
// Üçünde de önce doğrultu belirlenir, son adımda boy tıklanır ya da yazılır.
Object.assign(TOOLS, {
  AOR: ['Açıortay', 'Birinci kenarı tıklayın'],
  ODK: ['Orta dikme', 'Birinci noktayı verin'],
  SMT: ['Semtte çizgi', 'Başlangıç noktasını verin'],
});
const CY_ARAC = ['AOR', 'ODK', 'SMT'];
CY_ARAC.forEach((t) => CIZEN.add(t));
let cyDurum = null, // { ilk } ya da { bas: [y, x, z], u: [dY, dX] }
  cyHam = null;

function cyAdim(metin) {
  ADIM[tool] = [metin];
  iz = '';
  draw();
}
function cySifirla() {
  cyDurum = null;
  for (const t of CY_ARAC) ADIM[t] = [TOOLS[t][1]];
  iz = '';
}
cySifirla();

function cyBoyaGec(bas, u) {
  cyDurum = { bas, u };
  cyAdim(tool == 'ODK' ? 'Boy için nokta verin ya da toplam boyu yazıp Enter’a basın' : 'Boy için nokta verin ya da boyu yazıp Enter’a basın');
}
// q'nun gösterdiği boy: doğrultu üzerindeki izdüşüm
const cyIzdusum = (q) => (q[0] - cyDurum.bas[0]) * cyDurum.u[0] + (q[1] - cyDurum.bas[1]) * cyDurum.u[1];
// boydan parça: orta dikme iki yana eşit uzar, öbürleri başlangıçtan ileri
function cyParca(boy) {
  const { bas, u } = cyDurum,
    git = (m) => [bas[0] + u[0] * m, bas[1] + u[1] * m, bas[2] || 0];
  return tool == 'ODK' ? [git(-boy / 2), git(boy / 2)] : [git(0), git(boy)];
}
const cyTiklananBoy = (q) => (tool == 'ODK' ? 2 * Math.abs(cyIzdusum(q)) : cyIzdusum(q));

function cyCiz(boy) {
  if (layer(cur).kilit) return toast(`“${cur}” tabakası kilitli: çizim yapılamaz`);
  if (!(boy >= 0.001)) return toast(tool == 'ODK' ? 'Boy sıfır: doğrultudan ayrı bir nokta verin' : 'Nokta doğrultunun ileri yönünde olmalı');
  const l = cyParca(boy);
  cySifirla();
  add({ t: 'L', p: l });
}

// iki kenarın (sonsuz doğru) kesişiminden, tıklanan taraflara bakan açıortay
function cyAciortay(k1, k2) {
  const yon = (k) => [k.b[0] - k.a[0], k.b[1] - k.a[1]],
    d1 = yon(k1.kenar),
    d2 = yon(k2.kenar),
    payda = d1[0] * d2[1] - d1[1] * d2[0];
  if (Math.abs(payda) < 1e-9 * Math.hypot(...d1) * Math.hypot(...d2)) return { hata: 'Kenarlar paralel: açıortay yok' };
  const t = ((k2.kenar.a[0] - k1.kenar.a[0]) * d2[1] - (k2.kenar.a[1] - k1.kenar.a[1]) * d2[0]) / payda,
    v = [k1.kenar.a[0] + d1[0] * t, k1.kenar.a[1] + d1[1] * t],
    // kot yalnız köşe birinci kenarın üstündeyse alınır: dışarıda kalan yer için kot uydurulmaz
    z = t >= -1e-6 && t <= 1 + 1e-6 ? (k1.kenar.a[2] || 0) + ((k1.kenar.b[2] || 0) - (k1.kenar.a[2] || 0)) * t : 0,
    kol = (k) => {
      const q = cgAyak(k.kenar.a, k.kenar.b, k.ham),
        m = dist(v, q);
      return m > 1e-6 ? [(q[0] - v[0]) / m, (q[1] - v[1]) / m] : null;
    },
    a = kol(k1),
    b = kol(k2);
  if (!a || !b) return { hata: 'Kenarı köşeden uzak bir yerinden tıklayın' };
  const top = [a[0] + b[0], a[1] + b[1]],
    l = Math.hypot(...top);
  return l > 1e-9 ? { bas: [...v, z], u: [top[0] / l, top[1] / l] } : { hata: 'Kenarlar aynı doğruda: açıortay belirsiz' };
}

async function cySemtSor(bas) {
  cyDurum = { soruluyor: true };
  const v = await form('Semtte çizgi', [
    { ad: 'Semt (grad, kuzeyden saat yönüne)' },
    { ad: 'Boy (m), boş: tıklayarak', deger: '', bos: true },
  ]);
  if (tool != 'SMT') return;
  if (!v) return cySifirla();
  const s = hesapla(v[0].trim()),
    boy = v[1].trim() ? hesapla(v[1].trim()) : null;
  if (!v[0].trim() || Number.isNaN(s) || (boy !== null && !(boy >= 0.001))) {
    cySifirla();
    return toast(v[0].trim() && !Number.isNaN(s) ? 'Boy sıfırdan büyük olmalı' : 'Semt okunamadı');
  }
  cyBoyaGec(bas, [Math.sin((s * Math.PI) / 200), Math.cos((s * Math.PI) / 200)]);
  if (boy !== null) cyCiz(boy);
}

ARAC.AOR = ARAC.ODK = ARAC.SMT = (p) => {
  const ham = cyHam && dist(cyHam.p, p) < 1e-9 ? cyHam.u : p;
  cyHam = null;
  if (cyDurum?.soruluyor) return;
  if (cyDurum?.u) return cyCiz(cyTiklananBoy(p));
  if (tool == 'SMT') return cySemtSor(p);
  if (tool == 'ODK') {
    if (!cyDurum) {
      cyDurum = { ilk: p };
      return cyAdim('İkinci noktayı verin');
    }
    const a = cyDurum.ilk,
      m = dist(a, p);
    if (m < 0.001) return toast('İki nokta aynı yerde');
    return cyBoyaGec([(a[0] + p[0]) / 2, (a[1] + p[1]) / 2, ((a[2] || 0) + (p[2] || 0)) / 2], [-(p[1] - a[1]) / m, (p[0] - a[0]) / m]);
  }
  const kenar = cgSec(ham, false);
  if (!kenar?.a) return toast('Düz bir kenar tıklayın');
  if (!cyDurum) {
    cyDurum = { ilk: { kenar, ham } };
    return cyAdim('İkinci kenarı tıklayın');
  }
  const r = cyAciortay(cyDurum.ilk, { kenar, ham });
  if (r.hata) return toast(r.hata);
  cyBoyaGec(r.bas, r.u);
};

addEventListener(
  'pointerdown',
  (v) => {
    if (!CY_ARAC.includes(tool) || v.target != cv || v.button != 0) return;
    cyHam = { p: snapped(v.offsetX, v.offsetY), u: U(v.offsetX, v.offsetY) };
  },
  true,
);
olay.dinle('arac-istendi', cySifirla);

// boy adımında tuvale yazılan sayı komut satırına gider
const cyBoyBekliyor = () => CY_ARAC.includes(tool) && !!cyDurum?.u;
const cyTusEski = $('#in').onkeydown;
$('#in').onkeydown = (v) => {
  if (v.key != 'Enter' || !cyBoyBekliyor()) return cyTusEski(v);
  const m = hesapla(v.target.value.trim());
  if (!(m > 0)) return cyTusEski(v);
  v.target.value = '';
  cyCiz(m);
};

olay.dinle('cizildi', () => {
  if (!CY_ARAC.includes(tool) || !cyDurum) return;
  g.save();
  g.strokeStyle = '#d6336c';
  const { ilk, bas, u } = cyDurum;
  if (ilk?.kenar) {
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(...S(ilk.kenar.a));
    g.lineTo(...S(ilk.kenar.b));
    g.stroke();
  } else if (ilk) {
    const [a, b] = S(ilk);
    g.strokeRect(a - 4, b - 4, 8, 8);
  }
  if (u) {
    g.lineWidth = 1;
    g.setLineDash([2, 5]);
    // doğrultu kılavuzu
    const m = 3000 / view.k;
    g.beginPath();
    g.moveTo(...S(tool == 'ODK' ? [bas[0] - u[0] * m, bas[1] - u[1] * m] : bas));
    g.lineTo(...S([bas[0] + u[0] * m, bas[1] + u[1] * m]));
    g.stroke();
    const boy = mouse && cyTiklananBoy(mouse);
    if (boy > 0) {
      const l = cyParca(boy);
      g.lineWidth = 2;
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(...S(l[0]));
      g.lineTo(...S(l[1]));
      g.stroke();
    }
  }
  g.restore();
});

KISA.ao = 'AOR';
KISA.od = 'ODK';
KISA.sm = 'SMT';
IKON2['Açıortay'] = 'M5 4v15h15|M5 19L19 5';
IKON2['Orta dikme'] = 'M3 16h18M3 13v6M21 13v6|M12 16V3';
IKON2['Semtte çizgi'] = 'M7 20V3M4 6l3-3 3 3|M7 20L20 9';
for (const [t, [ad]] of CY_ARAC.map((t) => [t, TOOLS[t]])) komutEkle('Proje', ad, t, 'Giriş', 'Çizim Araçları');
