// AH-10: çevrimdışı altlık. Raster (PNG/JPEG/WebP) PMTiles v3 dosyası; dosyanın yalnız gereken parçaları okunur
const PMT_TUR = { 2: 'image/png', 3: 'image/jpeg', 4: 'image/webp', 5: 'image/avif' };

// z/x/y → Hilbert sıralı karo numarası
function pmtKimlik(z, x, y) {
  let d = (4 ** z - 1) / 3;
  for (let s = 2 ** z / 2; s >= 1; s /= 2) {
    const rx = x & s ? 1 : 0,
      ry = y & s ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (!ry) {
      if (rx) [x, y] = [2 ** z - 1 - x, 2 ** z - 1 - y];
      [x, y] = [y, x];
    }
  }
  return d;
}

function pmtDizin(b) {
  let i = 0;
  const oku = () => {
    let v = 0,
      k = 1,
      c;
    do {
      if (i >= b.length) throw 'PMTiles dizini bozuk';
      c = b[i++];
      v += (c & 127) * k;
      k *= 128;
    } while (c > 127);
    return v;
  };
  const n = oku();
  if (n > b.length) throw 'PMTiles dizini bozuk';
  let id = 0;
  const e = Array.from({ length: n }, () => ({ id: (id += oku()) }));
  for (const k of e) k.adet = oku();
  for (const k of e) k.boy = oku();
  e.forEach((k, j) => {
    const v = oku();
    k.yer = !v && j ? e[j - 1].yer + e[j - 1].boy : v - 1;
  });
  return e;
}

async function pmtOku(dosya) {
  const parca = async (yer, boy) => new Uint8Array(await dosya.slice(yer, yer + boy).arrayBuffer());
  const h = await parca(0, 127);
  if (h.length < 127 || String.fromCharCode(...h.slice(0, 7)) != 'PMTiles' || h[7] != 3) throw 'PMTiles (sürüm 3) dosyası değil';
  const v = new DataView(h.buffer),
    u64 = (o) => Number(v.getBigUint64(o, true)),
    sikistirma = h[97],
    tur = PMT_TUR[h[99]];
  if (!tur) throw 'Yalnız resim karolu (PNG/JPEG/WebP) PMTiles açılabilir; vektör karo desteklenmiyor';
  if (sikistirma > 2 || h[98] > 1) throw 'Bu dosyanın sıkıştırma türü desteklenmiyor';
  const dizin = async (yer, boy) => {
    let b = await parca(yer, boy);
    if (sikistirma == 2) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    return pmtDizin(b);
  };
  const kok = await dizin(u64(8), u64(16)),
    yaprak = new Map();
  const karo = async (z, x, y) => {
    const id = pmtKimlik(z, x, y);
    let liste = kok;
    for (let derinlik = 0; derinlik < 4; derinlik++) {
      let alt_ = 0,
        ust = liste.length - 1;
      while (alt_ <= ust) {
        const m = (alt_ + ust) >> 1;
        if (liste[m].id <= id) alt_ = m + 1;
        else ust = m - 1;
      }
      const k = liste[ust];
      if (!k) return null;
      if (k.adet) return id < k.id + k.adet ? new Blob([await parca(u64(56) + k.yer, k.boy)], { type: tur }) : null;
      const yer = u64(40) + k.yer;
      if (!yaprak.has(yer)) yaprak.set(yer, await dizin(yer, k.boy));
      liste = yaprak.get(yer);
    }
    return null;
  };
  const derece = (o) => v.getInt32(o, true) / 1e7;
  return { karo, min: h[100], max: h[101], merkez: [derece(123), derece(119)] };
}

let pmtSayac = 0;
async function pmtilesKur(dosya, sistemYazi) {
  const p = await pmtOku(dosya),
    [d, m, w] = sistem(sistemYazi),
    no = ++pmtSayac;
  const okuyucu = async (z, x, y) => {
    const b = z >= p.min && (await p.karo(z, x, y));
    return b ? URL.createObjectURL(b) : null;
  };
  KAYNAK.pmtiles = [`pmtiles:${no}/{z}/{x}/{y}`, 'Çevrimdışı: ' + dosya.name, p.max, okuyucu];
  alt = { src: 'pmtiles', dat: d, P: tm(d, m, w) };
  // çizim boşsa haritanın merkezine gidilir
  if (!D.e.length && p.merkez.every(Number.isFinite)) {
    const q = alt.P.ileri(...datum(p.merkez[0], p.merkez[1], 0, 'ITRF', d).slice(0, 2));
    view = { y: q[0], x: q[1], k: (2 ** Math.max(p.min, 5)) / (156543 * Math.cos(p.merkez[0] * R)) };
  }
  draw();
}

async function pmtilesAc() {
  const v = await form('Çevrimdışı altlık (PMTiles)', [sistemAlani('Çizimin sistemi')]);
  if (!v) return;
  const i = el('input', { type: 'file', accept: '.pmtiles' });
  i.onchange = () => i.files[0] && pmtilesKur(i.files[0], v[0]).catch((e) => bildir(e.message || e));
  i.click();
}
komutEkle('Proje', 'Çevrimdışı altlık (PMTiles)', pmtilesAc, 'Proje', 'Referans');
