// NY-06 nokta kod kütüphanesi ve NY-07 arazi kodlarından çizgi.
// Satır biçimi: KOD; tabaka; #renk; sembol; çizgi | alan   (boş alan: değiştirme)
const KOD_ORNEK = 'BN; BINA; #ff6b6b; ; alan\nYOL; YOL; #ffd34d; ; çizgi\nAG; AGAC; #5ccf6a; ;';
function kodMetni() {
  try {
    return D.kodlar || localStorage.getItem('nokta-kodlari') || KOD_ORNEK;
  } catch {
    return D.kodlar || KOD_ORNEK;
  }
}
const kodAnahtar = (s) => String(s ?? '').trim().toLocaleUpperCase('tr');
function kodTablosu(metin) {
  return new Map(
    metin
      .split('\n')
      .map((s) => s.split(';').map((a) => a.trim()))
      .filter((a) => a[0])
      .map(([kod, tabaka, renk, sem, cizim]) => [kodAnahtar(kod), { tabaka, renk, sem, cizim: kodAnahtar(cizim) }]),
  );
}
async function kodKutuphanesi() {
  const v = await form('Nokta kod kütüphanesi (kod; tabaka; #renk; sembol; çizgi/alan)', [
    { ad: `Semboller: ${Object.keys(SEM).join(', ')}`, deger: kodMetni(), cok: true },
  ]);
  if (!v) return;
  mark();
  D.kodlar = v[0]; // projeyle saklanır; tarayıcıda yeni projeler için de hatırlanır
  try {
    localStorage.setItem('nokta-kodlari', v[0]);
  } catch {}
  refresh();
}
// seçim varsa seçili, yoksa tüm noktalar
const kodNoktalari = () => (sel.size ? [...sel] : D.e).filter((e) => e.t == 'P' && e.kod && !kilitliObje(e) && layer(e.layer).v);
function tabakaHazirla(ad, renk) {
  if (!D.ly.some((l) => l.n == ad)) D.ly.push({ n: ad, c: renk || '#ffd34d', v: true });
  return ad;
}
// "YOL B": yeni çizgi başlat, "YOL K": çizgiyi kapat
function kodAyir(kod) {
  const m = kodAnahtar(kod).match(/^(.*?)(?:\s+([BK]))?$/);
  return { ana: m[1], ek: m[2] };
}
function kodUygula() {
  const tablo = kodTablosu(kodMetni());
  const isler = kodNoktalari().flatMap((e) => {
    const k = tablo.get(kodAyir(e.kod).ana);
    return k ? [[e, k]] : [];
  });
  if (!isler.length) return bildir('Kütüphanedeki kodlarla eşleşen nokta yok.');
  mark();
  for (const [e, k] of isler) {
    if (k.tabaka) e.layer = tabakaHazirla(k.tabaka, k.renk);
    if (/^#[0-9a-f]{6}$/i.test(k.renk || '')) e.renk = k.renk;
    if (k.sem && Object.hasOwn(SEM, k.sem)) e.sem = k.sem;
  }
  refresh();
  bildir(`${isler.length} noktaya kod ayarları uygulandı.`);
}
// noktalar ad sırasıyla (doğal sayı sırası) birleştirilir
function kodGruplari(noktalar, tablo) {
  const acik = new Map(),
    hepsi = [];
  for (const e of [...noktalar].sort((a, b) => String(a.name).localeCompare(String(b.name), 'tr', { numeric: true }))) {
    const { ana, ek } = kodAyir(e.kod),
      k = tablo.get(ana);
    if (!['ÇİZGİ', 'ALAN'].includes(k?.cizim)) continue;
    let grup = acik.get(ana);
    if (!grup || ek == 'B') {
      grup = { k, p: [], kapali: k.cizim == 'ALAN' };
      acik.set(ana, grup);
      hepsi.push(grup);
    }
    grup.p.push([...e.p[0]]);
    if (ek == 'K') {
      grup.kapali = true;
      acik.delete(ana);
    }
  }
  return hepsi.filter((x) => x.p.length > 1);
}
function koddanCizgi() {
  const gruplar = kodGruplari(kodNoktalari(), kodTablosu(kodMetni()));
  if (!gruplar.length) return bildir('Çizgi oluşturacak kodlu nokta yok (kütüphanede kodu “çizgi” veya “alan” yapın).');
  mark();
  for (const { k, p, kapali } of gruplar)
    D.e.push({
      t: 'L',
      layer: k.tabaka ? tabakaHazirla(k.tabaka, k.renk) : D.ly[0].n,
      p,
      ...(kapali && p.length > 2 && { closed: true }),
    });
  refresh();
  bildir(`${gruplar.length} çizgi oluşturuldu.`);
}
for (const [ad, f] of [
  ['Nokta kod kütüphanesi', kodKutuphanesi],
  ['Kodları uygula', kodUygula],
  ['Koddan çizgi oluştur', koddanCizgi],
])
  komutEkle('Objeler', ad, f, 'Giriş', 'Düzenleme');
