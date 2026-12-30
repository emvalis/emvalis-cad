// KS-02 jeoit grid dosyası, KS-03 ülke pafta indeksi. Coğrafi değerler projenin kendi datumundadır
let jeoit = null;
// satır: enlem boylam N (boşluk, ; veya sekme ayraçlı; diğer satırlar atlanır)
function jeoitOku(metin) {
  const N = new Map(),
    E = new Set(),
    B = new Set();
  for (const s of metin.split('\n')) {
    const a = s.trim().split(/[;\s]+/).map((x) => Number(x.replace(',', '.')));
    if (a.length < 3 || !a.slice(0, 3).every(Number.isFinite) || Math.abs(a[0]) > 90) continue;
    E.add(a[0]);
    B.add(a[1]);
    N.set(a[0] + ' ' + a[1], a[2]);
  }
  if (E.size < 2 || B.size < 2) throw new Error('en az 2×2 düzenli grid gerekli');
  const sira = (s) => [...s].sort((a, b) => a - b);
  return { E: sira(E), B: sira(B), N };
}
// çift doğrusal enterpolasyon; grid dışında null
function jeoitN(g_, e, b) {
  const ara = (d, v) => d.findIndex((x, i) => i < d.length - 1 && v >= x && v <= d[i + 1]),
    i = ara(g_.E, e),
    j = ara(g_.B, b);
  if (i < 0 || j < 0) return null;
  const [e0, e1, b0, b1] = [g_.E[i], g_.E[i + 1], g_.B[j], g_.B[j + 1]],
    q = [e0 + ' ' + b0, e0 + ' ' + b1, e1 + ' ' + b0, e1 + ' ' + b1].map((k) => g_.N.get(k));
  if (q.some((x) => x === undefined)) return null;
  const u = (b - b0) / (b1 - b0),
    v = (e - e0) / (e1 - e0);
  return (q[0] * (1 - u) + q[1] * u) * (1 - v) + (q[2] * (1 - u) + q[3] * u) * v;
}
function jeoitYukle() {
  const g_ = document.createElement('input');
  g_.type = 'file';
  g_.accept = '.txt,.csv,.xyz,.dat';
  g_.onchange = async () => {
    try {
      jeoit = jeoitOku(await g_.files[0].text());
      bildir(`Grid yüklendi: ${jeoit.E.length} × ${jeoit.B.length} (oturum boyunca geçerli).`);
    } catch (x) {
      bildir('Grid okunamadı: ' + x.message);
    }
  };
  g_.click();
}
// yon = -1: H = h − N, yon = +1: h = H + N. Kotsuz (Z = 0) yerler atlanır
function jeoitUygula(yon) {
  const d = projeDilimi();
  if (!d || !jeoit) return bildir('Önce projenin koordinat sistemini seçin ve jeoit grid dosyasını yükleyin.');
  const liste = kotObjeleri();
  if (!liste.length) return bildir('Önce nokta veya çizgi seçin.');
  let disarida_ = 0;
  const is = liste.flatMap((e) =>
    e.p.flatMap((q, i) => {
      if (!q[2]) return [];
      const n = jeoitN(jeoit, ...d.geri(q[0], q[1]));
      if (n === null) {
        disarida_++;
        return [];
      }
      return [[e, i, q[2] + yon * n]];
    }),
  );
  uygula(is, disarida_ ? ` ${disarida_} yer grid dışında.` : '');
}
// ---- KS-03 ----
const PAFTA_HARF = 'DEFGHIJKLMNOPR';
// ölçek: [kenar (saniye), kaç kaça bölünür, etiket türü, üst ölçek]
const PAFTA = {
  50000: [900, 2, 'abcd', 100000],
  25000: [450, 2, '1234', 50000],
  10000: [180, 5, '25', 50000],
  5000: [90, 2, 'abcd', 10000],
  2000: [45, 2, '1234', 5000],
  1000: [22.5, 2, 'abcd', 2000],
};
const paftaZinciri = (olcek) => (olcek == 100000 ? [] : [...paftaZinciri(PAFTA[olcek][3]), olcek]);
// 2×2 bölmede sıra saat yönünde: sol üst, sağ üst, sağ alt, sol alt
const dilim = (tur, x, y) => (tur == '25' ? String(y * 5 + x + 1).padStart(2, '0') : tur[y ? 3 - x : x]);
function paftaBul(enlem, boylam, olcek) {
  const satir = Math.floor((42.5 - enlem) * 2),
    sutun = Math.floor((boylam - 25.5) * 2);
  if (satir < 0 || satir >= PAFTA_HARF.length || sutun < 0 || sutun > 39) return null;
  let kuzey = (42.5 - satir / 2) * 3600,
    bati = (25.5 + sutun / 2) * 3600,
    ad = PAFTA_HARF[satir] + (15 + sutun),
    boy = 1800;
  for (const o of paftaZinciri(olcek)) {
    const [b, n, tur] = PAFTA[o],
      x = Math.min(n - 1, Math.floor((boylam * 3600 - bati) / b)),
      y = Math.min(n - 1, Math.floor((kuzey - enlem * 3600) / b));
    ad += (o == 25000 ? '' : '-') + dilim(tur, x, y);
    bati += x * b;
    kuzey -= y * b;
    boy = b;
  }
  return { ad, kuzey: kuzey / 3600, guney: (kuzey - boy) / 3600, bati: bati / 3600, dogu: (bati + boy) / 3600 };
}
function paftaCiz(f) {
  const d = projeDilimi(),
    kose = [[f.kuzey, f.bati], [f.kuzey, f.dogu], [f.guney, f.dogu], [f.guney, f.bati]],
    // meridyen ve paraleller düzlemde eğri olduğundan her kenar 8 parçaya bölünür
    p = kose.flatMap(([e, b], i) => {
      const [e2, b2] = kose[(i + 1) % 4];
      return Array.from({ length: 8 }, (_, k) => [...d.ileri(e + ((e2 - e) * k) / 8, b + ((b2 - b) * k) / 8), 0]);
    }),
    orta = d.ileri((f.kuzey + f.guney) / 2, (f.bati + f.dogu) / 2);
  mark();
  ensure('PAFTA');
  D.e.push({ t: 'L', layer: 'PAFTA', p, closed: true }, { t: 'T', layer: 'PAFTA', p: [[...orta, 0]], text: f.ad, h: (p[0][0] - p[8][0] ? Math.abs(p[8][0] - p[0][0]) : 100) / 15, hiza: 'orta' });
  refresh();
  bildir(
    `Pafta ${f.ad}\n` +
      ['KB', 'KD', 'GD', 'GB'].map((a, i) => `${a}: Y ${p[i * 8][0].toFixed(2)}  X ${p[i * 8][1].toFixed(2)}`).join('\n'),
  );
}
TOOLS.PF = ['Pafta bul / çiz', 'Paftasını istediğiniz yeri tıklayın'];
ARAC.PF = async (q) => {
  const d = projeDilimi();
  if (!d) return bildir('Önce projenin koordinat sistemini seçin.');
  const v = await form('Pafta bul / çiz', [{ ad: 'Ölçek', secenek: ['1/5000', '1/1000', '1/2000', '1/10000', '1/25000', '1/50000', '1/100000'] }]);
  if (!v) return;
  const f = paftaBul(...d.geri(q[0], q[1]), +v[0].slice(2));
  if (!f) return bildir('Bu yer pafta indeksinin dışında.');
  paftaCiz(f);
};
komutEkle('Hesap', 'Pafta bul / çiz', 'PF', 'Hesap', 'Saha');
komutEkle('Hesap', 'Jeoit grid yükle', jeoitYukle, 'Hesap', 'Saha');
komutEkle('Hesap', 'Jeoit: elipsoitten ortometriğe', () => jeoitUygula(-1), 'Hesap', 'Saha');
komutEkle('Hesap', 'Jeoit: ortometrikten elipsoide', () => jeoitUygula(1), 'Hesap', 'Saha');
