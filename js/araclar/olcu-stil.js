// OL-01 ölçü stili
// D.ostil = { ad: stil }, D.ostilEtkin = yeni ölçülerin stili, e.stil = ölçünün stili (yoksa Standart)
// Uzunluklar metredir. h = 0: sabit boy yazı. Standart'ın varsayılanı eski görünümle aynıdır.
var OSTIL = { h: 0, hane: 2, carpan: 1, on: '', son: '', yazi: 'yatay', ok: 'yok', okBoy: 0.5, bosluk: 0, tasma: 0 };
const olcuStili = (ad) => ({ ...OSTIL, ...D.ostil?.[ad || 'Standart'] });
const olcuKilitli = () => {
  const kilit = !!D.ly.find((l) => l.n == 'OLCU')?.kilit;
  if (kilit) $('#hint').textContent = '“OLCU” tabakası kilitli: ölçü yazılamaz';
  return kilit;
};
// yeni uzunluk ölçüsüne etkin stil adı
const olcuStilAlani = () => (D.ostil?.[D.ostilEtkin] && D.ostilEtkin != 'Standart' ? { stil: D.ostilEtkin } : {});

// a, b: ölçülen noktalar; qa, qb: ölçü hattının uçları
function olcuParcalari(e, a, b, qa, qb, ortak) {
  const s = olcuStili(e.stil),
    l = dist(a, b),
    u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    cizgi = (...p) => ({ ...ortak, t: 'L', p }),
    // p'den, yon vektörünü aci kadar döndürüp boy kadar git
    git = (p, yon, aci, boy) => [
      p[0] + boy * (yon[0] * Math.cos(aci) - yon[1] * Math.sin(aci)),
      p[1] + boy * (yon[0] * Math.sin(aci) + yon[1] * Math.cos(aci)),
      0,
    ];
  const uzatma = (p, q) => {
    const h = dist(p, q);
    if (!h) return cizgi(p, q);
    const n = [(q[0] - p[0]) / h, (q[1] - p[1]) / h],
      bas = Math.min(s.bosluk, h),
      son = h + s.tasma;
    return cizgi(bas ? [p[0] + n[0] * bas, p[1] + n[1] * bas, p[2] || 0] : p, s.tasma ? [p[0] + n[0] * son, p[1] + n[1] * son, 0] : q);
  };
  const out = [uzatma(a, qa), uzatma(b, qb), cizgi(qa, qb)];
  for (const [q, yon] of [
    [qa, u],
    [qb, [-u[0], -u[1]]],
  ]) {
    if (s.ok == 'ok') for (const k of [0.3, -0.3]) out.push(cizgi(q, git(q, yon, k, s.okBoy)));
    else if (s.ok == 'eğik') out.push(cizgi(git(q, u, Math.PI / 4, -s.okBoy / 2), git(q, u, Math.PI / 4, s.okBoy / 2)));
    else if (s.ok == 'nokta') out.push(cizgi(...Array.from({ length: 9 }, (_, i) => git(q, [1, 0], (i * Math.PI) / 4, s.okBoy / 4))));
  }
  const yazi = { ...ortak, t: 'T', p: [lerp(qa, qb, 0.5)], text: s.on + (l * s.carpan).toFixed(s.hane) + s.son };
  if (s.h) yazi.h = s.h;
  if (s.yazi == 'hizalı') {
    // ölçü hattına paralel, baş aşağı gelmeyecek açıda, hattın biraz üstünde
    let f = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (f > Math.PI / 2 + 1e-9) f -= Math.PI;
    if (f <= -Math.PI / 2 + 1e-9) f += Math.PI;
    yazi.rot = (f * 200) / Math.PI;
    yazi.hiza = 'orta';
    const m = yazi.p[0];
    yazi.p = [[m[0] - 0.3 * s.h * Math.sin(f), m[1] + 0.3 * s.h * Math.cos(f), m[2] || 0]];
  }
  return [...out, yazi];
}

// geri al/yinele stilleri de kapsar
KARE_EK.push({
  al: (k) => (k.os = JSON.stringify([D.ostil, D.ostilEtkin])),
  kur: (k) => {
    const [stil, etkin] = JSON.parse(k.os);
    if (stil) D.ostil = stil;
    if (etkin) D.ostilEtkin = etkin;
  },
});

{
  const adlar = () => ['Standart', ...Object.keys(D.ostil || {}).filter((a) => a != 'Standart')],
    etkin = () => (adlar().includes(D.ostilEtkin) ? D.ostilEtkin : 'Standart'),
    // çizimdeki ve blok tanımlarındaki ölçüler
    olculer = () => [D.e, ...Object.values(D.blok || {}).map((b) => b.ic)].flat().filter((e) => e.olcu),
    ata = (e, ad) => (ad == 'Standart' ? delete e.stil : (e.stil = ad));

  async function stilDuzenle(ad, yeni) {
    const s = olcuStili(ad),
      onerilen = (2 * (D.ayar?.olcek || 1000)) / 1000;
    if (yeni && !s.h) Object.assign(s, { h: onerilen, okBoy: onerilen, ok: 'ok', yazi: 'hizalı' });
    const sonuc = form(yeni ? 'Yeni ölçü stili' : `Ölçü stili: ${ad}`, [
      { ad: 'Stil adı', deger: yeni ? '' : ad },
      { ad: 'Yazı yüksekliği (m, 0: sabit boy)', deger: s.h },
      { ad: 'Ondalık basamak (0-4)', deger: s.hane },
      { ad: 'Ölçü katsayısı (cm için 100)', deger: s.carpan },
      { ad: 'Ön ek', deger: s.on, bos: true, ham: true },
      { ad: 'Son ek (örnek: m)', deger: s.son, bos: true, ham: true },
      { ad: 'Yazı yönü', secenek: ['yatay', 'hizalı'], deger: s.yazi },
      { ad: 'Uç işareti', secenek: ['yok', 'ok', 'eğik', 'nokta'], deger: s.ok },
      { ad: 'Uç işareti boyu (m)', deger: s.okBoy },
      { ad: 'Uzatma çizgisi boşluğu (m)', deger: s.bosluk },
      { ad: 'Uzatma çizgisi taşması (m)', deger: s.tasma },
    ]);
    const v = await sonuc;
    if (!v) return;
    const [yeniAd, h, hane, carpan] = [v[0], num_(v[1]), num_(v[2]), num_(v[3])],
      [okBoy, bosluk, tasma] = v.slice(8).map(num_);
    if (!yeniAd) throw 'Stil adı gerekli';
    if (ad == 'Standart' && !yeni && yeniAd != ad) throw 'Standart stilin adı değiştirilemez';
    if ((yeni || yeniAd != ad) && adlar().includes(yeniAd)) throw 'Bu adda bir stil var: ' + yeniAd;
    if (!(h >= 0 && bosluk >= 0 && tasma >= 0)) throw 'Yükseklik, boşluk ve taşma sıfır ya da büyük olmalı';
    if (!Number.isInteger(hane) || hane < 0 || hane > 4) throw 'Ondalık basamak 0 ile 4 arasında olmalı';
    if (!(carpan > 0 && okBoy > 0)) throw 'Katsayı ve uç işareti boyu sıfırdan büyük olmalı';
    mark();
    D.ostil = { ...D.ostil, [yeniAd]: { h, hane, carpan, on: v[4], son: v[5], yazi: v[6], ok: v[7], okBoy, bosluk, tasma } };
    if (!yeni && yeniAd != ad) {
      delete D.ostil[ad];
      for (const e of olculer()) if (e.stil == ad) e.stil = yeniAd;
      if (D.ostilEtkin == ad) D.ostilEtkin = yeniAd;
    }
    if (yeni) D.ostilEtkin = yeniAd;
    refresh();
  }

  async function olcuStiliKomutu() {
    const secili = [...sel].filter((e) => e.olcu && !layer(e.layer).kilit),
      uygula = secili.length ? `${secili.length} seçili ölçüye uygula ve etkin yap` : 'etkin yap';
    const v = await form(`Ölçü stili (etkin: ${etkin()})`, [
      { ad: 'Stil', secenek: adlar(), deger: secili.length == 1 ? secili[0].stil || 'Standart' : etkin() },
      { ad: 'İşlem', secenek: secili.length ? [uygula, 'düzenle', 'yeni stil (bundan kopya)', 'sil'] : ['düzenle', 'yeni stil (bundan kopya)', uygula, 'sil'] },
    ]);
    if (!v) return;
    const [ad, islem] = v;
    if (islem == 'düzenle') return stilDuzenle(ad, false);
    if (islem.startsWith('yeni')) return stilDuzenle(ad, true);
    if (islem == 'sil') {
      if (ad == 'Standart') throw 'Standart stil silinemez';
      if (!(await onay(`“${ad}” silinsin mi? Bu stildeki ölçüler Standart olur.`))) return;
      mark();
      delete D.ostil[ad];
      for (const e of olculer()) if (e.stil == ad) delete e.stil;
      if (D.ostilEtkin == ad) D.ostilEtkin = 'Standart';
    } else {
      mark();
      D.ostilEtkin = ad;
      for (const e of secili) ata(e, ad);
    }
    refresh();
  }
  komutEkle('Objeler', 'Ölçü stili', olcuStiliKomutu, 'Düzenle', 'Stil');
}
