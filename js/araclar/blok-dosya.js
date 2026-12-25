// Blok güncelleme (yeniden tanımlama) ve blokları dosyaya verme / dosyadan alma (.emvblk)

// bir bloğun doğrudan ve dolaylı kullandığı blokların adları (kendisi dahil)
function blokBagimli(ad, liste = D.blok, adlar = new Set()) {
  if (adlar.has(ad) || !liste?.[ad]) return adlar;
  adlar.add(ad);
  for (const e of liste[ad].ic) if (e.t == 'I') blokBagimli(e.blok, liste, adlar);
  return adlar;
}
// iç içe bloklarda üst bloğun boyutu da değiştiği için hepsi yeniden hesaplanır
const blokYaricapSifirla = () => Object.values(D.blok || {}).forEach((b) => delete b.yaricap);

async function blokGuncelle() {
  const s = secili();
  if (!Object.keys(D.blok || {}).length) throw 'Çizimde blok yok';
  if (s.some(kilitliNokta)) throw 'Seçimde kilitli nokta var; önce kilidi açın';
  const v = await form('Blok güncelle (seçim yeni içerik olur)', [
    { ad: 'Blok', secenek: Object.keys(D.blok) },
    { ad: 'Taban noktası (Y,X[,Z] veya nokta adı)', deger: '' },
  ]);
  if (!v) return;
  const ad = v[0],
    taban = nokta(v[1].trim());
  if (s.some((e) => e.t == 'I' && blokBagimli(e.blok).has(ad))) throw 'Blok kendisini içeremez; önce o örneği patlatın';
  mark();
  D.blok[ad] = { taban, ic: s.map((e) => structuredClone(e)) };
  blokYaricapSifirla();
  D.e = D.e.filter((e) => !s.includes(e));
  D.e.push({ layer: cur, id: yeniKimlik(), t: 'I', p: [[...taban]], blok: ad, sx: 1, sy: 1, rot: 0 });
  sel.clear();
  refresh();
}
komutEkle('Objeler', 'Blok güncelle', blokGuncelle, 'Araçlar', 'Bakım');

// seçilen blok (veya hepsi), bağımlı blokları, tabakaları ve resimleriyle
function blokDosyaMetni(ad) {
  const adlar = ad ? [...blokBagimli(ad)] : Object.keys(D.blok || {}),
    blok = Object.fromEntries(adlar.map((a) => [a, { taban: D.blok[a].taban, ic: D.blok[a].ic }])),
    ic = Object.values(blok).flatMap((b) => b.ic),
    tabakalar = new Set(ic.map((e) => e.layer)),
    resim = Object.fromEntries(ic.filter((e) => e.t == 'R').map((e) => [e.rid, D.resim?.[e.rid]]));
  return JSON.stringify({ tur: 'emvalis-blok', surum: SURUM, blok, ly: D.ly.filter((l) => tabakalar.has(l.n)), resim,
    ctip: Object.fromEntries(Object.entries(D.ctip || {}).filter(([a]) => ic.some((e) => e.tip == a))) });
}

// Dosya dışarıdan gelir: önce tümü denetlenir, hata varsa çizime hiç dokunulmaz
function blokDosyaOku(metin) {
  let d;
  try {
    d = JSON.parse(metin);
  } catch {
    throw 'Blok dosyası okunamadı';
  }
  if (d?.tur != 'emvalis-blok' || !d.blok || typeof d.blok != 'object') throw 'Bu bir blok dosyası değil';
  if (d.surum > SURUM) throw 'Dosya programın daha yeni bir sürümüyle yazılmış, alınmadı';
  const nokta3 = (p) => Array.isArray(p) && p.length > 1 && p.every(Number.isFinite),
    obje = (e) =>
      e && ['P', 'L', 'C', 'A', 'E', 'T', 'I', 'R', 'TB'].includes(e.t) && typeof e.layer == 'string' &&
      Array.isArray(e.p) && e.p.length && e.p.every(nokta3) && (e.t != 'I' || Object.hasOwn(d.blok, e.blok)) &&
      (e.t != 'R' || resimGecerli(d.resim?.[e.rid]));
  const girdiler = Object.entries(d.blok);
  if (!girdiler.length) throw 'Dosyada blok yok';
  for (const [ad, b] of girdiler)
    if (ad == '__proto__' || !nokta3(b?.taban) || !Array.isArray(b.ic) || !b.ic.every(obje)) throw `Dosyadaki "${ad}" bloğu bozuk`;
  const dongu = (ad, yol) => yol.has(ad) || d.blok[ad].ic.some((e) => e.t == 'I' && dongu(e.blok, new Set([...yol, ad])));
  if (girdiler.some(([ad]) => dongu(ad, new Set()))) throw 'Dosyada kendisini içeren blok var';
  return d;
}

function blokDosyaAl(metin) {
  const d = blokDosyaOku(metin),
    yeniAd = new Map(),
    imza = (b) => JSON.stringify([b.taban, b.ic]);
  let eklenen = 0;
  mark();
  D.blok ||= {};
  for (const [rid, veri] of Object.entries(d.resim || {}))
    if (resimGecerli(veri)) (D.resim ||= {})[rid] = resimDepo[rid] = veri;
  for (const l of Array.isArray(d.ly) ? d.ly : [])
    if (typeof l?.n == 'string' && !D.ly.some((x) => x.n == l.n)) {
      ensure(l.n);
      const y = D.ly.find((x) => x.n == l.n);
      if (/^#[0-9a-f]{6}$/i.test(l.c)) y.c = l.c;
    }
  for (const [a, desen] of Object.entries(d.ctip || {}))
    if (desenGecerli(desen) && !tipAdiHatasi(a)) (D.ctip ||= {})[a] = desen;
  ctipEsitle();
  // önce alt bloklar alınır: adı değişen alt blok üst blokta da güncellenir
  const al = (ad) => {
    if (yeniAd.has(ad)) return yeniAd.get(ad);
    const b = {
      taban: d.blok[ad].taban,
      ic: d.blok[ad].ic.map((e) => (e.t == 'I' ? { ...e, blok: al(e.blok) } : e)),
    };
    let a = ad,
      i = 2;
    while (Object.hasOwn(D.blok, a) && imza(D.blok[a]) != imza(b)) a = `${ad}_${i++}`;
    if (!Object.hasOwn(D.blok, a)) {
      D.blok[a] = b;
      b.ic.forEach((e) => ensure(e.layer));
      eklenen++;
    }
    yeniAd.set(ad, a);
    return a;
  };
  Object.keys(d.blok).forEach(al);
  refresh();
  return { eklenen, ayni: yeniAd.size - eklenen, degisen: [...yeniAd].filter(([a, b]) => a != b) };
}

async function blokDosyaVer() {
  const adlar = Object.keys(D.blok || {});
  if (!adlar.length) throw 'Çizimde blok yok';
  const v = await form('Blok dosyası ver', [{ ad: 'Blok', secenek: ['(tümü)', ...adlar] }]);
  if (!v) return;
  const ad = v[0] == '(tümü)' ? null : v[0];
  down((ad ? ad.replace(/[\\/:*?"<>|]+/g, '_') : 'bloklar') + '.emvblk', blokDosyaMetni(ad));
}
komutEkle('Objeler', 'Blok dosyası ver', blokDosyaVer, 'Araçlar', 'Bakım');

const blokDosyaGirdi = Object.assign(document.createElement('input'), { type: 'file', accept: '.emvblk', hidden: true, id: 'blok-dosya' });
document.body.append(blokDosyaGirdi);
blokDosyaGirdi.onchange = async () => {
  const f = blokDosyaGirdi.files[0];
  if (!f) return;
  try {
    const r = blokDosyaAl(await f.text());
    bildir(
      `${r.eklenen} blok alındı, ${r.ayni} blok zaten vardı.` +
        r.degisen.map(([a, b]) => `\n"${a}" → "${b}"`).join(''),
    );
  } catch (x) {
    bildir(x);
  }
  blokDosyaGirdi.value = '';
};
komutEkle('Objeler', 'Blok dosyası al', async () => blokDosyaGirdi.click(), 'Araçlar', 'Bakım');
