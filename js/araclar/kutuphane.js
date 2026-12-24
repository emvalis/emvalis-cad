// Blok kütüphanesi ve çizim istatistiği
// Çizimdeki ve blok tanımlarının içindeki tüm blok örnekleri
const blokOrnekleri = (ad) => [...D.e, ...Object.values(D.blok || {}).flatMap((b) => b.ic)].filter((e) => e.t == 'I' && e.blok == ad);

async function blokKutuphane() {
  const adlar = Object.keys(D.blok || {});
  if (!adlar.length) throw 'Çizimde blok yok';
  const v = await form('Blok kütüphanesi', [
    { ad: 'Blok', secenek: adlar.map((a) => `${a} (${blokOrnekleri(a).length} adet)`) },
    { ad: 'İşlem', secenek: ['Yeniden adlandır', 'Sil', 'Kullanılmayanları temizle'] },
    { ad: 'Yeni ad (yalnız adlandırmada)', deger: '' },
  ]);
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
async function temizle() {
  const imza = (e) => JSON.stringify(e, (k, v) => (k == 'id' || k == 'kimlik' || k == 'kid' ? undefined : v));
  const gorulen = new Set(),
    kalan = D.e.filter((e) => {
      if (layer(e.layer).kilit) return true;
      const k = imza(e);
      return !gorulen.has(k) && gorulen.add(k);
    });
  const hepsi = [...kalan, ...Object.values(D.blok || {}).flatMap((b) => b.ic)],
    dolu = new Set([cur, '0', ...hepsi.map((e) => e.layer)]),
    bos = D.ly.filter((l) => !dolu.has(l.n) && !l.kilit),
    cift = D.e.length - kalan.length;
  if (!cift && !bos.length) return bildir('Temizlenecek bir şey yok.');
  if (!(await onay(`${cift} çift nesne ve ${bos.length} boş tabaka silinsin mi?`))) return;
  mark();
  D.e = kalan;
  D.ly = D.ly.filter((l) => !bos.includes(l));
  sel.clear();
  refresh();
}
komutEkle('Objeler', 'Temizlik', temizle, 'Araçlar', 'Bakım');
