// RF-01..03 referans yöneticisi: başka bir DXF ya da .emv çizimi altlık olarak bağlanır.
// Referans, kilitli REF_ tabakasında tek bir blok örneğidir: proje ile saklanır, geri alınabilir.

// dosya metnini projeye dokunmadan okur: { ic, blok, ly }
function refOku(metin, dosya) {
  if (/\.(emv|json)$/i.test(dosya)) {
    const p = JSON.parse(metin);
    if (!Array.isArray(p.e)) throw 'Proje dosyası okunamadı';
    return { ic: p.e, blok: p.blok || {}, ly: p.ly || [] };
  }
  const once = { e: D.e, blok: D.blok, ly: JSON.stringify(D.ly) };
  D.e = [];
  D.blok = {};
  try {
    readDxf(metin);
    return { ic: D.e, blok: D.blok, ly: D.ly };
  } finally {
    D.e = once.e;
    D.blok = once.blok;
    D.ly = JSON.parse(once.ly);
  }
}

// bağlar ya da aynı adlıysa içeriğini yeniler
function refBagla(metin, dosya) {
  const kisa = dosya.replace(/\.[^.]+$/, '').replace(/[<>/\\":;?*|,=`]/g, '_'),
    ad = 'REF_' + kisa,
    k = refOku(metin, dosya),
    renk = Object.fromEntries(k.ly.map((l) => [l.n, l.c])),
    yeniAd = (b) => `${ad}__${b}`,
    // resimler alınmaz; her nesne referans tabakasına geçer, rengi korunur
    cevir = (l) =>
      l
        .filter((e) => e.t != 'R')
        .map((e) => ({ ...e, layer: ad, renk: e.renk || renk[e.layer], ...(e.t == 'I' && { blok: yeniAd(e.blok) }) })),
    ic = cevir(k.ic);
  if (!ic.length) throw 'Dosyada bağlanacak obje yok';
  mark();
  D.blok ||= {};
  for (const b of Object.keys(D.blok)) if (b.startsWith(ad + '__')) delete D.blok[b];
  for (const [b, v] of Object.entries(k.blok)) D.blok[yeniAd(b)] = { taban: v.taban, ic: cevir(v.ic) };
  D.blok[ad] = { taban: [0, 0, 0], ic };
  if (!D.e.some((e) => e.ref == ad)) {
    ensure(ad);
    layer(ad).kilit = true;
    D.e.unshift({ t: 'I', layer: ad, blok: ad, p: [[0, 0, 0]], ref: ad });
  }
  refresh();
  return ic.length;
}

function refKaldir(ad) {
  mark();
  D.e = D.e.filter((e) => e.ref != ad);
  for (const b of Object.keys(D.blok || {})) if (b == ad || b.startsWith(ad + '__')) delete D.blok[b];
  D.ly = D.ly.filter((l) => l.n != ad || D.e.some((e) => e.layer == ad));
  sel = new Set();
  refresh();
}

// hedef verilirse seçilen dosya o referansın yerine geçer
function refDosyaSec(hedef) {
  const i = el('input', { type: 'file', accept: '.dxf,.emv,.json' });
  i.onchange = async () => {
    try {
      const f = i.files[0],
        bayt = await f.arrayBuffer();
      let metin;
      try {
        metin = new TextDecoder('utf-8', { fatal: true }).decode(bayt);
      } catch {
        metin = new TextDecoder('windows-1254').decode(bayt);
      }
      const dosya = hedef ? hedef.slice(4) + f.name.slice(f.name.lastIndexOf('.')) : f.name;
      if (!hedef && D.e.some((e) => e.ref == 'REF_' + f.name.replace(/\.[^.]+$/, '')))
        throw 'Bu referans zaten bağlı. Yenilemek için “Referans yöneticisi”ni kullanın.';
      bildir(`Referans ${hedef ? 'yenilendi' : 'bağlandı'}: ${refBagla(metin, dosya)} obje.`);
      if (!hedef) fit();
    } catch (x) {
      bildir(x.message || x);
    }
  };
  i.click();
}

async function refYonet() {
  const adlar = D.e.filter((e) => e.ref).map((e) => e.ref);
  if (!adlar.length) return bildir('Bağlı referans yok. Önce “Referans bağla” komutunu kullanın.');
  const v = await form('Referans yöneticisi', [
    { ad: 'Referans', secenek: adlar },
    { ad: 'İşlem', secenek: ['göster / gizle', 'yenile (dosyayı yeniden seç)', 'kaldır'] },
  ]);
  if (!v) return;
  const [ad, islem] = v;
  if (islem == 'kaldır') return refKaldir(ad);
  if (islem.startsWith('yenile')) return refDosyaSec(ad);
  mark();
  layer(ad).v = !layer(ad).v;
  refresh();
}
komutEkle('Proje', 'Referans bağla', async () => refDosyaSec(), 'Proje', 'Referans');
komutEkle('Proje', 'Referans yöneticisi', refYonet, 'Proje', 'Referans');
