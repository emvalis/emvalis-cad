// TB-01..04 tabaka ve seçim araçları
// TB-01: obje tıklayarak tabaka işlemi
for (const [kod, ad, islem] of [
  ['TA', 'Objenin tabakasını etkin yap', (l) => (cur = l.n)],
  ['TK', 'Objenin tabakasını kapat', (l) => (l.v = false)],
  ['TL', 'Objenin tabakasını kilitle', (l) => (l.kilit = true)],
  ['TY', 'Yalnız objenin tabakasını göster', (l) => D.ly.forEach((x) => (x.v = x === l))],
]) {
  TOOLS[kod] = [ad, 'Bir objeye tıklayın (Esc: bitir)'];
  ARAC[kod] = (p) => {
    const e = hit(...S(p));
    if (!e) return void ($('#hint').textContent = 'Bir objeye tıklayın');
    mark();
    const l = layer(e.layer);
    islem(l);
    // kapanan tabaka etkin kalmasın
    if (!layer(cur).v) cur = D.ly.find((x) => x.v && !x.don)?.n || cur;
    sel.clear();
    refresh();
    bildir(`${ad}: ${l.n}`);
  };
  komutEkle('Objeler', ad, kod, 'Giriş', 'Düzenleme');
}
// TB-02
const secilebilirObje = (e) => layer(e.layer).v && !layer(e.layer).kilit && !layer(e.layer).don && !e.gizli;
let simdikiSecim = [],
  oncekiSecim = [];
olay.dinle('cizildi', () => {
  if (!sel.size || (sel.size == simdikiSecim.length && simdikiSecim.every((e) => sel.has(e)))) return;
  oncekiSecim = simdikiSecim;
  simdikiSecim = [...sel];
});
function secimiTersCevir() {
  setTool('sec');
  sel = new Set(D.e.filter((e) => secilebilirObje(e) && !sel.has(e)));
  draw();
}
function oncekiSecimiGetir() {
  const liste = (sel.size ? oncekiSecim : simdikiSecim).filter((e) => D.e.includes(e) && secilebilirObje(e));
  if (!liste.length) return bildir('Geri getirilecek seçim yok.');
  setTool('sec');
  sel = new Set(liste);
  draw();
}
// TB-03: 'gecici' işareti, Referanslar ağacından kapatılanlardan ayırır
function seciliGizle() {
  if (!sel.size) return bildir('Önce gizlenecek objeleri seçin.');
  mark();
  for (const e of sel) e.gizli = 'gecici';
  sel.clear();
  refresh();
}
function gizlenenleriGoster() {
  const liste = D.e.filter((e) => e.gizli == 'gecici');
  if (!liste.length) return bildir('Gizlenmiş obje yok.');
  mark();
  for (const e of liste) delete e.gizli;
  sel = new Set(liste);
  refresh();
}
// TB-04
const tabakaKaydet = () => down('tabakalar.json', JSON.stringify({ tur: 'emvalis-tabaka', ly: D.ly }, null, 2));
// .json tabaka listesi veya .emv proje dosyası
function tabakaOku(metin) {
  const ly = JSON.parse(metin).ly;
  if (!Array.isArray(ly)) throw new Error('tabaka listesi yok');
  return ly.filter((l) => l && typeof l.n == 'string' && l.n.trim());
}
function tabakaAl() {
  const g = document.createElement('input');
  g.type = 'file';
  g.accept = '.json,.emv';
  g.onchange = async () => {
    try {
      const ly = tabakaOku(await g.files[0].text());
      mark();
      let yeni = 0;
      for (const l of ly) {
        const var_ = D.ly.find((x) => x.n == l.n);
        if (var_) Object.assign(var_, l);
        else {
          D.ly.push({ c: '#ffd34d', v: true, ...l });
          yeni++;
        }
      }
      refresh();
      bildir(`${yeni} tabaka eklendi, ${ly.length - yeni} tabaka güncellendi.`);
    } catch (x) {
      bildir('Tabaka dosyası okunamadı: ' + x.message);
    }
  };
  g.click();
}
for (const [ad, f] of [
  ['Seçimi ters çevir', secimiTersCevir],
  ['Önceki seçim', oncekiSecimiGetir],
  ['Seçilileri gizle', seciliGizle],
  ['Gizlenenleri göster', gizlenenleriGoster],
  ['Tabakaları kaydet', tabakaKaydet],
  ['Tabakaları dosyadan al', tabakaAl],
])
  komutEkle('Objeler', ad, f, 'Giriş', 'Düzenleme');
