// ST-01 çizgi tipi düzenleyicisi: D.ctip = { ad: [çizgi, boşluk, ...] } (ekran pikseli)
// Kullanıcı tipleri DASH (ekran, pafta, seçim listeleri) ve DXF_TIP (DXF LTYPE) tablolarına eklenir.
const HAZIR_TIP = ['düz', 'kesik', 'noktalı'];
const dxfTipAdi = (ad) =>
  ad
    .replace(/[çğıİöşü]/gi, (h) => ({ ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u' })[h] || { Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u' }[h] || h)
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '_');
const desenGecerli = (d) =>
  Array.isArray(d) && d.length >= 2 && d.length <= 8 && d.length % 2 == 0 && d.every((n) => Number.isInteger(n) && n >= 1 && n <= 100);
// ad kullanılamıyorsa nedenini döndürür; eski: adı değiştirilen tip
function tipAdiHatasi(ad, eski) {
  if (!ad || ad.length > 30) return 'Tip adı 1-30 karakter olmalı';
  if ([...HAZIR_TIP, 'tabakadan', 'değiştirme', '__proto__'].includes(ad)) return 'Bu ad kullanılamaz';
  const dxf = dxfTipAdi(ad);
  if (['CONTINUOUS', 'BYLAYER', 'BYBLOCK', 'KESIK', 'NOKTALI'].includes(dxf)) return 'Bu ad kullanılamaz';
  if (Object.keys(D.ctip || {}).some((a) => a != eski && dxfTipAdi(a) == dxf)) return 'Bu adda (veya DXF’te aynı olan) bir tip var';
}
function ctipEsitle() {
  for (const ad of Object.keys(DASH))
    if (!HAZIR_TIP.includes(ad)) {
      delete DASH[ad];
      delete DXF_TIP[ad];
    }
  for (const [ad, d] of Object.entries(D.ctip || {})) {
    if (HAZIR_TIP.includes(ad) || ad == '__proto__' || !desenGecerli(d)) continue;
    DASH[ad] = d;
    DXF_TIP[ad] = [dxfTipAdi(ad), ...d.map((n, i) => ((i % 2 ? -1 : 1) * n) / 8)];
  }
}
for (const o of ['degisti', 'cizilecek', 'tabakalar-once', 'form-acildi']) olay.dinle(o, ctipEsitle);
KARE_EK.push({
  al: (k) => (k.ct = JSON.stringify(D.ctip || {})),
  kur: (k) => {
    D.ctip = JSON.parse(k.ct);
    ctipEsitle();
  },
});

// DXF'in LTYPE tablosundaki tanımadığımız desenli tipler projeye eklenir (nesneler okunmadan önce)
function cizgiTipiDxfAl(r) {
  ctipEsitle();
  let c = null;
  const bitir = () => {
    if (!c?.ad || !c.u.length || Object.values(DXF_TIP).some((t) => t[0] == c.ad.toUpperCase())) return;
    const d = c.u.map((n) => Math.min(100, Math.max(1, Math.round(Math.abs(n) * 8)))),
      ad = c.ad.toLowerCase();
    if (desenGecerli(d) && !tipAdiHatasi(ad)) {
      (D.ctip ||= {})[ad] = d;
      ctipEsitle();
    }
  };
  for (let i = 0; i + 1 < r.length; i += 2) {
    const k = +r[i],
      v = r[i + 1].trim();
    if (k == 0) {
      bitir();
      c = v == 'LTYPE' ? { ad: '', u: [] } : null;
    } else if (c && k == 2) c.ad = unesc(v);
    else if (c && k == 49) c.u.push(+v);
  }
}

// tipi kullanan her şey: nesneler, blok içleri, tabakalar, kayıtlı tabaka durumları
const tipKullananlar = (ad) =>
  [D.e, ...Object.values(D.blok || {}).map((b) => b.ic), D.ly, ...(D.tdurum || []).map((t) => t.ly)].flat().filter((e) => e.tip == ad);

async function cizgiTipiDuzenle(ad) {
  const s = form(ad ? `Çizgi tipi: ${ad}` : 'Yeni çizgi tipi', [
    { ad: 'Tip adı', deger: ad || '' },
    { ad: 'Desen (çizgi;boşluk;… piksel, örnek: 12;4;2;4)', deger: (D.ctip?.[ad] || [12, 4, 2, 4]).join(';') },
  ]);
  const oku = (m) => String(m).split(/[;\s]+/).filter(Boolean).map(Number);
  // canlı önizleme
  const girdi = dlg.querySelectorAll('input')[1];
  if (girdi) {
    const c = Object.assign(document.createElement('canvas'), { width: 240, height: 24, className: 'tip-onizleme' });
    c.style.cssText = 'display:block;margin:6px auto;max-width:100%';
    girdi.parentElement.after(c);
    const ciz = () => {
      const k = c.getContext('2d'),
        d = oku(girdi.value);
      k.clearRect(0, 0, c.width, c.height);
      if (!desenGecerli(d)) return;
      k.strokeStyle = getComputedStyle(c).color;
      k.lineWidth = 2;
      k.setLineDash(d);
      k.beginPath();
      k.moveTo(0, 12);
      k.lineTo(c.width, 12);
      k.stroke();
    };
    girdi.addEventListener('input', ciz);
    ciz();
  }
  const v = await s;
  if (!v) return;
  const yeniAd = v[0].trim(),
    d = oku(v[1]),
    hata = tipAdiHatasi(yeniAd, ad);
  if (hata) throw hata;
  if (!desenGecerli(d)) throw 'Desen 2, 4, 6 veya 8 tam sayı olmalı (her biri 1-100)';
  mark();
  (D.ctip ||= {})[yeniAd] = d;
  if (ad && yeniAd != ad) {
    for (const e of tipKullananlar(ad)) e.tip = yeniAd;
    delete D.ctip[ad];
  }
  ctipEsitle();
  refresh();
}

async function cizgiTipleriKomutu() {
  ctipEsitle();
  const adlar = Object.keys(D.ctip || {});
  if (!adlar.length) return cizgiTipiDuzenle(null);
  const v = await form('Çizgi tipleri', [
    { ad: 'Tip', secenek: adlar },
    { ad: 'İşlem', secenek: ['düzenle', 'yeni tip', `“${cur}” tabakasına uygula`, 'sil'] },
  ]);
  if (!v) return;
  const [ad, islem] = v;
  if (islem == 'düzenle') return cizgiTipiDuzenle(ad);
  if (islem == 'yeni tip') return cizgiTipiDuzenle(null);
  if (islem == 'sil') {
    const k = tipKullananlar(ad);
    if (k.some((e) => e.layer && layer(e.layer).kilit) || k.some((e) => e.n && e.kilit)) throw 'Bu tip kilitli tabakada kullanılıyor';
    if (!(await onay(`“${ad}” silinsin mi? Kullanan tabakalar “düz”, nesneler tabakanın tipi olur.`))) return;
    mark();
    for (const e of tipKullananlar(ad))
      if (e.layer) delete e.tip;
      else e.tip = 'düz';
    delete D.ctip[ad];
  } else {
    if (layer(cur).kilit) throw 'Etkin tabaka kilitli';
    mark();
    layer(cur).tip = ad;
  }
  ctipEsitle();
  refresh();
}
komutEkle('Objeler', 'Çizgi tipleri', cizgiTipleriKomutu, 'Düzenle', 'Stil');
