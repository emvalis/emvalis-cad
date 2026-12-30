// RF-01..03 referans yöneticisi: başka bir DXF ya da .emv çizimi altlık olarak bağlanır.
// Referans, kilitli REF_ tabakasında tek bir blok örneğidir: proje ile saklanır, geri alınabilir.

// dosya metnini projeye dokunmadan okur: { ic, blok, ly }
function refOku(metin, dosya) {
  if (/\.(emv|json)$/i.test(dosya)) {
    const p = JSON.parse(metin);
    if (!Array.isArray(p.e)) throw 'Proje dosyası okunamadı';
    return { ic: p.e, blok: p.blok || {}, ly: p.ly || [], resim: p.resim || {} };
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
    // her nesne referans tabakasına geçer, rengi korunur; resim yalnız verisi varsa alınır (.emv).
    // Yenilemede eski önbellek görünmesin diye resim kimliğine sürüm eklenir
    surum = Date.now().toString(36),
    resimAdi = (rid) => `${ad}__${surum}_${rid}`,
    cevir = (l) =>
      l
        .filter((e) => e.t != 'R' || k.resim?.[e.rid])
        .map((e) => ({ ...e, layer: ad, renk: e.renk || renk[e.layer], ...(e.t == 'I' && { blok: yeniAd(e.blok) }), ...(e.t == 'R' && { rid: resimAdi(e.rid) }) })),
    ic = cevir(k.ic);
  if (!ic.length) throw 'Dosyada bağlanacak obje yok';
  mark();
  D.blok ||= {};
  refResimSil(ad);
  D.resim ||= {};
  for (const [rid, v] of Object.entries(k.resim || {})) D.resim[resimAdi(rid)] = v;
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

function refResimSil(ad) {
  for (const r of Object.keys(D.resim || {})) if (r.startsWith(ad + '__')) delete D.resim[r];
}

function refKaldir(ad) {
  mark();
  D.e = D.e.filter((e) => e.ref != ad);
  refResimSil(ad);
  for (const b of Object.keys(D.blok || {})) if (b == ad || b.startsWith(ad + '__')) delete D.blok[b];
  D.ly = D.ly.filter((l) => l.n != ad || D.e.some((e) => e.layer == ad));
  sel = new Set();
  refresh();
}

function refKirp(ad, ekranaGore) {
  mark();
  const koseler = [U(0, 0), U(W, H)],
    uc = (i, f) => f(...koseler.map((p) => p[i]));
  D.e = D.e.map((e) => {
    if (e.ref != ad) return e;
    const yeni = { ...e };
    if (ekranaGore) yeni.kirp = [uc(0, Math.min), uc(1, Math.min), uc(0, Math.max), uc(1, Math.max)];
    else delete yeni.kirp;
    return yeni;
  });
  sel = new Set();
  refresh();
}

// hedef verilirse seçilen dosya o referansın yerine geçer
// Dosyayı izlemek için tutamaç gerekir (Chrome / Edge); diğer tarayıcılarda yalnız elle yenilenir.
// İzleme sayfa açık olduğu sürece sürer
const refIzlenen = new Map();
async function refDenetle() {
  for (const [ad, k] of refIzlenen) {
    if (!D.e.some((e) => e.ref == ad)) continue;
    try {
      const f = await k.tutamac.getFile();
      if (f.lastModified == k.zaman) continue;
      k.zaman = f.lastModified;
      bildir(`${ad}: dosya değişti. Güncellemek için “Referans yöneticisi” > yenile.`);
    } catch {
      // dosya o an yazılıyor ya da taşınmış olabilir; sonraki turda yine bakılır
    }
  }
}
setInterval(refDenetle, 5000);

async function refDosyaSec(hedef) {
  const oku = (f, tutamac) => bekleterek(f, () => yukle(f, tutamac));
  const yukle = async (f, tutamac) => {
    try {
      const bayt = await f.arrayBuffer();
      let metin;
      if (/\.dwg$/i.test(f.name)) metin = await dwgMetni(bayt);
      else
        try {
          metin = new TextDecoder('utf-8', { fatal: true }).decode(bayt);
        } catch {
          metin = new TextDecoder('windows-1254').decode(bayt);
        }
      const dosya = hedef ? hedef.slice(4) + f.name.slice(f.name.lastIndexOf('.')) : f.name;
      if (!hedef && D.e.some((e) => e.ref == 'REF_' + f.name.replace(/\.[^.]+$/, '')))
        throw 'Bu referans zaten bağlı. Yenilemek için “Referans yöneticisi”ni kullanın.';
      bildir(`Referans ${hedef ? 'yenilendi' : 'bağlandı'}: ${refBagla(metin, dosya)} obje.`);
      const ad = hedef || 'REF_' + dosya.replace(/\.[^.]+$/, '').replace(/[<>/\\":;?*|,=`]/g, '_');
      if (tutamac) refIzlenen.set(ad, { tutamac, zaman: f.lastModified });
      else refIzlenen.delete(ad);
      if (!hedef) fit();
    } catch (x) {
      bildir(x.message || x);
    }
  };
  if (window.showOpenFilePicker) {
    try {
      const [t] = await showOpenFilePicker({ types: [{ description: 'Çizim', accept: { 'application/octet-stream': ['.dxf', '.dwg', '.emv', '.json'] } }] });
      return await oku(await t.getFile(), t);
    } catch (x) {
      if (x.name == 'AbortError') return;
      // ör. iframe içinde izin yoksa sıradan dosya penceresine dönülür
    }
  }
  const i = el('input', { type: 'file', accept: '.dxf,.dwg,.emv,.json' });
  i.onchange = () => oku(i.files[0]);
  i.click();
}

async function refYonet() {
  const adlar = D.e.filter((e) => e.ref).map((e) => e.ref);
  if (!adlar.length) return bildir('Bağlı referans yok. Önce “Referans bağla” komutunu kullanın.');
  const v = await form('Referans yöneticisi', [
    { ad: 'Referans', secenek: adlar },
    { ad: 'İşlem', secenek: ['göster / gizle', 'yenile (dosyayı yeniden seç)', 'ekrandaki alana kırp', 'kırpmayı kaldır', 'kaldır'] },
  ]);
  if (!v) return;
  const [ad, islem] = v;
  if (islem == 'kaldır') return refKaldir(ad);
  if (islem.startsWith('yenile')) return refDosyaSec(ad);
  if (islem.includes('kırp')) return refKirp(ad, islem.startsWith('ekran'));
  mark();
  layer(ad).v = !layer(ad).v;
  refresh();
}
komutEkle('Proje', 'Referans bağla', async () => refDosyaSec(), 'Proje', 'Referans');
komutEkle('Proje', 'Referans yöneticisi', refYonet, 'Proje', 'Referans');
