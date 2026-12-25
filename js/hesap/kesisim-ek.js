// HS-01..04 ek hesaplar: kenar kestirme (daire–daire), doğru–daire kesişimi, iki nokta bilgisi
// çözüm[0]: A→B yönüne göre sağda, çözüm[1]: solda
function kenarKestirme(A, ra, B, rb) {
  const d = dist(A, B);
  if (!d) throw 'İki nokta aynı';
  if (!(ra > 0 && rb > 0)) throw 'Mesafeler sıfırdan büyük olmalı';
  const a = (ra * ra - rb * rb + d * d) / (2 * d),
    h2 = ra * ra - a * a;
  if (h2 < -1e-6) throw 'Mesafeler kesişmiyor';
  const h = Math.sqrt(Math.max(0, h2)),
    uy = (B[0] - A[0]) / d,
    ux = (B[1] - A[1]) / d;
  return [1, -1].map((s) => [A[0] + a * uy + s * h * ux, A[1] + a * ux - s * h * uy, 0]);
}

// çözümler A'dan B'ye doğru sıralıdır
function dogruDaire(A, B, M, r) {
  const d = dist(A, B);
  if (!d) throw 'Doğru noktaları aynı';
  const uy = (B[0] - A[0]) / d,
    ux = (B[1] - A[1]) / d,
    t = (M[0] - A[0]) * uy + (M[1] - A[1]) * ux,
    uzak = Math.abs((M[0] - A[0]) * ux - (M[1] - A[1]) * uy);
  if (!(r > 0) || uzak > r + 1e-6) throw 'Doğru daireyi kesmiyor';
  const h = Math.sqrt(Math.max(0, r * r - uzak * uzak));
  return [t - h, t + h].map((s) => [A[0] + s * uy, A[1] + s * ux, 0]);
}

async function kenarKestirmeKomutu() {
  const v = await form('Kenar kestirme', [
    'A noktası',
    'A’dan mesafe (m)',
    'B noktası',
    'B’den mesafe (m)',
    { ad: 'Aranan nokta (A→B yönüne göre)', secenek: ['sağda', 'solda'] },
  ]);
  if (v) await ekle(kenarKestirme(nokta(v[0]), num_(v[1]), nokta(v[2]), num_(v[3]))[v[4] == 'solda' ? 1 : 0]);
}

async function dogruDaireKomutu() {
  const v = await form('Doğru–daire kesişimi', [
    'Doğru başı',
    'Doğru sonu',
    'Daire merkezi',
    'Yarıçap (m)',
    { ad: 'Çözüm', secenek: ['doğru başına yakın', 'doğru sonuna yakın'] },
  ]);
  if (v) await ekle(dogruDaire(nokta(v[0]), nokta(v[1]), nokta(v[2]), num_(v[3]))[v[4] == 'doğru sonuna yakın' ? 1 : 0]);
}

function ikiNoktaMetni(A, B) {
  const yatay = dist(A, B),
    dz = (B[2] || 0) - (A[2] || 0);
  return `Yatay mesafe: ${f3(yatay)} m\nSemt: ${semt(A, B).toFixed(4)} grad\nΔY: ${f3(B[0] - A[0])}  ΔX: ${f3(B[1] - A[1])}\nKot farkı: ${f3(dz)} m\nEğik mesafe: ${f3(Math.hypot(yatay, dz))} m` + (yatay ? `\nEğim: %${((100 * dz) / yatay).toFixed(2)}` : '');
}
async function ikiNoktaKomutu() {
  const v = await form('İki nokta bilgisi', ['1. nokta', '2. nokta']);
  if (v) bildir(ikiNoktaMetni(nokta(v[0]), nokta(v[1])));
}

for (const [ad, f] of [
  ['Kenar kestirme', kenarKestirmeKomutu],
  ['Doğru–daire kesişimi', dogruDaireKomutu],
  ['İki nokta bilgisi', ikiNoktaKomutu],
])
  komutEkle('Hesap', ad, () => f().catch((e) => bildir(e)), 'Hesap', 'Saha');
