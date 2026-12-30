// HS-02 kenar indirgemeleri, HS-03 poligon hata sınırları, HS-04 yazdırılabilir çizelgeler
const R_YER = 6373000; // ortalama yer yarıçapı (m)
// s: eğik kenar, z: başucu açısı (grad), p: hPa, t: °C, h: ortalama elipsoit yüksekliği, y: sağa değer
// Atmosfer formülü Leica tipi aletlere özgüdür; aletinizin kılavuzuyla karşılaştırın
function kenarIndirge({ s, z, p, t, h, y, m0 }) {
  const ppm = Number.isFinite(p) && Number.isFinite(t) ? 281.8 - (0.29065 * p) / (1 + 0.00366 * t) : 0,
    atm = s * (1 + ppm * 1e-6),
    yatay = atm * Math.sin((z * Math.PI) / 200),
    elipsoit = (yatay * R_YER) / (R_YER + h),
    olcek = m0 * (1 + (y - 500000) ** 2 / (2 * R_YER ** 2));
  return { ppm, atm, yatay, elipsoit, olcek, projeksiyon: elipsoit * olcek };
}
async function kenarIndirgemeKomutu() {
  const v = await form('Kenar indirgeme', [
    { ad: 'Kenarlar (her satır: eğik mesafe  başucu açısı)', deger: '', cok: true },
    { ad: 'Basınç hPa (alete girildiyse boş)', deger: '', bos: true },
    { ad: 'Sıcaklık °C (alete girildiyse boş)', deger: '', bos: true },
    { ad: 'Ortalama elipsoit yüksekliği (m)', deger: 0 },
    { ad: 'Ortalama sağa değer Y (m)', deger: 500000 },
    { ad: 'Projeksiyon', secenek: ['TM 3° (ölçek 1)', 'UTM 6° (ölçek 0.9996)'] },
  ]);
  if (!v) return;
  const sayiOku = (a) => parseFloat(String(a).replace(',', '.')),
    ortak = { p: sayiOku(v[1]), t: sayiOku(v[2]), h: sayiOku(v[3]), y: sayiOku(v[4]), m0: v[5].startsWith('UTM') ? 0.9996 : 1 },
    kenarlar = v[0].split('\n').filter((a) => a.trim()).map((a) => a.trim().split(/[;\s]+/).map(sayiOku));
  if (!kenarlar.length || kenarlar.some(([s, z]) => !(s > 0 && z > 0 && z < 200)) || !Number.isFinite(ortak.h + ortak.y))
    return bildir('Her satıra eğik mesafe ve başucu açısı (0–200 grad) yazın.');
  const satir = kenarlar.map(([s, z]) => {
    const r = kenarIndirge({ s, z, ...ortak });
    return [s.toFixed(3), z.toFixed(4), r.ppm.toFixed(1), r.yatay.toFixed(3), r.elipsoit.toFixed(3), r.olcek.toFixed(6), r.projeksiyon.toFixed(3)];
  });
  const basliklar = ['Eğik', 'Başucu', 'ppm', 'Yatay', 'Elipsoit', 'Ölçek', 'Projeksiyon'];
  cizelgeKaydet('Kenar indirgeme', basliklar, satir);
  bildir(satir.map((x, i) => `${i + 1}: yatay ${x[3]}  →  projeksiyon ${x[6]} m`).join('\n') + '\n\nÇizelge için: “Son hesap çizelgesi”.');
}
// HS-03: BÖHHBÜY madde 28/1-d (4.10.2025 değişikliklerini içeren metin). fb grad, diğerleri metre
function poligonDenetle({ fb, fy, fx, dY, dX, kenarlar }) {
  const n = kenarlar.length + 1,
    top = kenarlar.reduce((a, b) => a + b, 0),
    S = Math.hypot(dY, dX),
    kapali = S < 0.01,
    FB = 0.015 * Math.sqrt(n), // 1.5c√n
    FQ = 0.05 + 0.15 * Math.sqrt(S / 1000),
    FL = 0.05 + 0.04 * Math.sqrt(n - 1),
    fQ = kapali ? 0 : (fy * dX - fx * dY) / S,
    fL = kapali ? Math.hypot(fy, fx) : (fy * dY + fx * dX) / S;
  const satir = (ad, v, s, h, birim) => `${ad} = ${Math.abs(v).toFixed(h)} / ${s.toFixed(h)} ${birim}  ${Math.abs(v) <= s ? 'UYGUN' : 'AŞILDI'}`;
  const tur = top <= 600 ? 'yardımcı, ara veya ana' : top <= 1000 ? 'ara veya ana' : top <= 1600 ? 'ana' : null;
  return [
    satir('Açı kapanması', fb, FB, 4, 'grad'),
    satir('Enine hata', fQ, FQ, 3, 'm'),
    satir('Boyuna hata', fL, FL, 3, 'm'),
    `Geçki ${top.toFixed(1)} m: ${tur ? tur + ' geçki sınırı içinde' : 'en uzun sınır (1600 m) AŞILDI'}`,
    ...(Math.max(...kenarlar) > 500 ? ['500 m’den uzun kenar var: AŞILDI'] : []),
  ];
}
// HS-04
let sonCizelge = null;
const kacis = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
function cizelgeKaydet(baslik, basliklar, satirlar, notlar = []) {
  const tr = (h, t) => `<tr>${h.map((x) => `<${t}>${kacis(x)}</${t}>`).join('')}</tr>`;
  sonCizelge = `<!doctype html><meta charset="utf-8"><title>${kacis(baslik)}</title><style>body{font:12px sans-serif;margin:2em}table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:3px 8px;text-align:right}thead{display:table-header-group}</style><h2>${kacis(baslik)} çizelgesi</h2><p>${new Date().toLocaleString('tr-TR')}</p><table><thead>${tr(basliklar, 'th')}</thead><tbody>${satirlar.map((s) => tr(s, 'td')).join('')}</tbody></table>${notlar.map((n) => `<p>${kacis(n)}</p>`).join('')}<p>Hesaplayan: ................ Kontrol eden: ................</p>`;
}
komutEkle('Hesap', 'Kenar indirgeme', () => kenarIndirgemeKomutu().catch((e) => bildir(e)), 'Hesap', 'Saha');
komutEkle('Hesap', 'Son hesap çizelgesi', () => (sonCizelge ? down('cizelge.html', sonCizelge) : bildir('Önce kenar indirgeme, dayalı poligon veya nivelman hesabı yapın.')), 'Hesap', 'Saha');
