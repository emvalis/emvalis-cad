// AH-10: çevrimdışı altlık, resim karolu MBTiles (SQLite). Dosyanın tamamı belleğe alınır
let sqlKutuphane;
function sqlYukle() {
  sqlKutuphane ||= new Promise((tamam, hata) => {
    const s = el('script', { src: 'kutuphane/sqljs/sql-asm.js' });
    s.onload = () => initSqlJs().then(tamam, hata);
    s.onerror = () => {
      sqlKutuphane = null;
      s.remove();
      hata('SQLite kütüphanesi yüklenemedi');
    };
    document.head.append(s);
  });
  return sqlKutuphane;
}
async function mbtilesKur(dosya, sistemYazi) {
  const SQL = await sqlYukle(),
    db = new SQL.Database(new Uint8Array(await dosya.arrayBuffer())),
    meta = Object.fromEntries(db.exec('select name, value from metadata')[0]?.values || []),
    [alt_, ust] = db.exec('select min(zoom_level), max(zoom_level) from tiles')[0].values[0];
  if (ust == null) throw 'Dosyada karo yok';
  if (meta.format == 'pbf') throw 'Vektör karolu MBTiles desteklenmiyor';
  const [d, m, w] = sistem(sistemYazi),
    sorgu = db.prepare('select tile_data from tiles where zoom_level=? and tile_column=? and tile_row=?'),
    okuyucu = async (z, x, y) => {
      sorgu.bind([z, x, 2 ** z - 1 - y]); // MBTiles satırları güneyden sayılır
      const veri = sorgu.step() ? sorgu.get()[0] : null;
      sorgu.reset();
      return veri ? URL.createObjectURL(new Blob([veri])) : null;
    };
  KAYNAK.pmtiles = [`mbtiles:${++pmtSayac}/{z}/{x}/{y}`, 'Çevrimdışı: ' + dosya.name, ust, okuyucu];
  alt = { src: 'pmtiles', dat: d, P: tm(d, m, w) };
  const [bati, guney, dogu, kuzey] = String(meta.bounds || '').split(',').map(Number);
  if (!D.e.length && Number.isFinite(kuzey)) {
    const lat = (guney + kuzey) / 2,
      q = alt.P.ileri(...datum(lat, (bati + dogu) / 2, 0, 'ITRF', d).slice(0, 2));
    view = { y: q[0], x: q[1], k: 2 ** Math.max(alt_, 5) / (156543 * Math.cos(lat * R)) };
  }
  draw();
}
komutEkle('Proje', 'Çevrimdışı altlık (MBTiles)', async () => {
  const v = await form('Çevrimdışı altlık (MBTiles)', [sistemAlani('Çizimin sistemi')]);
  if (!v) return;
  const i = el('input', { type: 'file', accept: '.mbtiles', id: 'mbGirdi' });
  i.onchange = () => i.files[0] && mbtilesKur(i.files[0], v[0]).catch((e) => bildir(e.message || e));
  i.click();
}, 'Proje', 'Referans');
