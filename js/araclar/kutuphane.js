// Blok kütüphanesi ve çizim istatistiği
// Çizimdeki ve blok tanımlarının içindeki tüm blok örnekleri
const blokOrnekleri = (ad) => [...D.e, ...Object.values(D.blok || {}).flatMap((b) => b.ic)].filter((e) => e.t == 'I' && e.blok == ad);

async function blokKutuphane() {
  const adlar = Object.keys(D.blok || {});
  if (!adlar.length) throw 'Çizimde blok yok';
  const s = form('Blok kütüphanesi', [
    { ad: 'Blok', secenek: adlar.map((a) => `${a} (${blokOrnekleri(a).length} adet)`) },
    { ad: 'İşlem', secenek: ['Yeniden adlandır', 'Sil', 'Kullanılmayanları temizle'] },
    { ad: 'Yeni ad (yalnız adlandırmada)', deger: '', bos: true },
  ]);
  blokKucukResim((v) => v.replace(/ \(\d+ adet\)$/, ''));
  const v = await s;
  if (!v) return;
  const ad = v[0].replace(/ \(\d+ adet\)$/, '');
  if (v[1] == 'Yeniden adlandır') {
    const yeni = v[2].trim();
    if (!yeni) throw 'Yeni ad gerekli';
    if (D.blok[yeni]) throw 'Bu adda blok zaten var';
    mark();
    for (const e of blokOrnekleri(ad)) e.blok = yeni;
    D.blok[yeni] = D.blok[ad];
    delete D.blok[ad];
  } else if (v[1] == 'Sil') {
    if (blokOrnekleri(ad).length) throw 'Bu blok kullanılıyor; önce çizimdeki örneklerini silin';
    mark();
    delete D.blok[ad];
  } else {
    let bos = Object.keys(D.blok).filter((a) => !blokOrnekleri(a).length);
    if (!bos.length) return bildir('Kullanılmayan blok yok.');
    mark();
    let n = 0;
    // silinen blok başka bir bloğu boşa çıkarabilir
    for (; bos.length; bos = Object.keys(D.blok).filter((a) => !blokOrnekleri(a).length))
      for (const a of bos) {
        delete D.blok[a];
        n++;
      }
    bildir(n + ' blok temizlendi.');
  }
  refresh();
}
komutEkle('Objeler', 'Blok kütüphanesi', blokKutuphane, 'Araçlar', 'Bakım');

function istatistik() {
  const TUR = { P: 'Nokta', L: 'Çizgi', C: 'Daire', A: 'Yay', E: 'Elips', T: 'Yazı', I: 'Blok', R: 'Resim', TB: 'Tablo' };
  const say = (anahtar) => {
    const s = {};
    for (const e of D.e) s[anahtar(e)] = (s[anahtar(e)] || 0) + 1;
    return Object.entries(s).map(([a, n]) => `${a}: ${n}`).join('\n') || '-';
  };
  return bildir(`Toplam nesne: ${D.e.length}\n\nTürler\n${say((e) => TUR[e.t] || e.t)}\n\nTabakalar\n${say((e) => e.layer)}`);
}
komutEkle('Objeler', 'Çizim istatistiği', istatistik, 'Araçlar', 'Bakım');

// Temizlik: birebir aynı (üst üste) nesneleri ve boş tabakaları siler
// Silinecek/düzeltilecek olanları çizime dokunmadan hesaplar. Kilitli tabaka olduğu gibi kalır.
function temizlikPlani() {
  const imza = (e) => JSON.stringify(e, (k, v) => (k == 'id' || k == 'kimlik' || k == 'kid' ? undefined : v));
  // aynı nokta: yatayda ve kotta 1 mm içinde
  const ayni = (a, b) => dist(a, b) < 0.001 && Math.abs((a[2] || 0) - (b[2] || 0)) < 0.001;
  const gorulen = new Set(),
    kalan = [];
  let cift = 0,
    bozuk = 0,
    kose = 0;
  for (let e of D.e) {
    if (!layer(e.layer).kilit) {
      if (
        (e.t == 'L' && e.p.every((q) => ayni(q, e.p[0]))) ||
        ((e.t == 'C' || e.t == 'A') && !(e.r >= 0.001)) ||
        (e.t == 'T' && !String(e.text ?? '').trim())
      ) {
        bozuk++;
        continue;
      }
      if (e.t == 'L' && !e.olcu) {
        const p = e.p.filter((q, i) => !i || !ayni(q, e.p[i - 1]));
        if (e.closed && p.length > 3 && ayni(p[0], p.at(-1))) p.pop();
        if (p.length < e.p.length) {
          kose += e.p.length - p.length;
          e = { ...e, p };
        }
      }
      const k = imza(e);
      if (gorulen.has(k)) {
        cift++;
        continue;
      }
      gorulen.add(k);
    }
    kalan.push(e);
  }
  const hepsi = [...kalan, ...Object.values(D.blok || {}).flatMap((b) => b.ic)],
    dolu = new Set([cur, '0', ...hepsi.map((e) => e.layer)]),
    bos = D.ly.filter((l) => !dolu.has(l.n) && !l.kilit);
  return { kalan, cift, bozuk, kose, bos };
}
async function temizle() {
  const { kalan, cift, bozuk, kose, bos } = temizlikPlani();
  if (!cift && !bozuk && !kose && !bos.length) return bildir('Temizlenecek bir şey yok.');
  const soru = `Silinecek: ${cift} çift nesne, ${bozuk} boş/sıfır boylu nesne, ${kose} yinelenen köşe, ${bos.length} boş tabaka. Devam edilsin mi?`;
  if (!(await onay(soru))) return;
  mark();
  D.e = kalan;
  D.ly = D.ly.filter((l) => !bos.includes(l));
  sel.clear();
  refresh();
}
komutEkle('Objeler', 'Temizlik', temizle, 'Araçlar', 'Bakım');
