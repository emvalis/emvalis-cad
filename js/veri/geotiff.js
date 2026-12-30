// RS-02: GeoTIFF açma. Desteklenen: 1/8/16 bit gri, palet, RGB(A); sıkıştırmasız, LZW, Deflate, PackBits; şerit ve döşeme
// Desteklenmeyen: BigTIFF, JPEG ve CCITT sıkıştırma, ayrık düzlem
function tiffEtiketler(tampon) {
  const d = new DataView(tampon),
    le = d.getUint16(0) == 0x4949;
  if ((!le && d.getUint16(0) != 0x4d4d) || d.getUint16(2, le) != 42) throw 'TIFF dosyası değil (BigTIFF desteklenmiyor)';
  const ifd = d.getUint32(4, le),
    t = {},
    boy = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8 },
    oku = { 1: (o) => d.getUint8(o), 2: (o) => d.getUint8(o), 3: (o) => d.getUint16(o, le), 4: (o) => d.getUint32(o, le), 5: (o) => d.getUint32(o, le) / d.getUint32(o + 4, le), 11: (o) => d.getFloat32(o, le), 12: (o) => d.getFloat64(o, le) };
  for (let i = 0, n = d.getUint16(ifd, le); i < n; i++) {
    const g = ifd + 2 + i * 12,
      tip = d.getUint16(g + 2, le),
      adet = d.getUint32(g + 4, le);
    if (!boy[tip]) continue;
    const bas = boy[tip] * adet > 4 ? d.getUint32(g + 8, le) : g + 8;
    t[d.getUint16(g, le)] = Array.from({ length: adet }, (_, k) => oku[tip](bas + k * boy[tip]));
  }
  return { t, le };
}

function lzwAc(veri, n) {
  const cikis = new Uint8Array(n),
    bas = [],
    uz = [];
  let yaz = 0,
    bit = 0,
    gen = 9,
    sonraki = 258,
    onceki = null;
  while (bit + gen <= veri.length * 8 && yaz < n) {
    let kod = 0;
    for (let i = 0; i < gen; i++, bit++) kod = (kod << 1) | ((veri[bit >> 3] >> (7 - (bit & 7))) & 1);
    if (kod == 257) break;
    if (kod == 256) {
      gen = 9;
      sonraki = 258;
      onceki = null;
      continue;
    }
    const s = yaz;
    if (kod < 256) cikis[yaz++] = kod;
    else if (kod < sonraki) for (let i = 0; i < uz[kod]; i++) cikis[yaz++] = cikis[bas[kod] + i];
    else if (kod == sonraki && onceki) {
      for (let i = 0; i < onceki[1]; i++) cikis[yaz++] = cikis[onceki[0] + i];
      cikis[yaz++] = cikis[onceki[0]];
    } else throw 'LZW verisi bozuk';
    // yeni sözlük girdisi: önceki dizi + bu dizinin ilk baytı (çıktıda yan yana durur)
    if (onceki) {
      bas[sonraki] = onceki[0];
      uz[sonraki] = onceki[1] + 1;
      sonraki++;
      if (sonraki == (1 << gen) - 1 && gen < 12) gen++;
    }
    onceki = [s, yaz - s];
  }
  return cikis;
}

async function tiffParca(ham, yontem, n) {
  if (yontem == 1) return ham;
  if (yontem == 5) return lzwAc(ham, n);
  if (yontem == 8 || yontem == 32946) return new Uint8Array(await new Response(new Blob([ham]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  if (yontem == 32773) {
    const c = new Uint8Array(n);
    for (let i = 0, y = 0; i < ham.length && y < n; ) {
      const k = (ham[i++] << 24) >> 24;
      if (k >= 0) for (let j = 0; j <= k; j++) c[y++] = ham[i++];
      else if (k != -128) {
        const b = ham[i++];
        for (let j = 0; j <= -k; j++) c[y++] = b;
      }
    }
    return c;
  }
  throw `Bu TIFF sıkıştırması desteklenmiyor (${yontem}). Sıkıştırmasız ya da LZW olarak kaydedin`;
}

async function geotiffCoz(tampon) {
  const { t, le } = tiffEtiketler(tampon),
    al = (k, v) => t[k]?.[0] ?? v,
    w = al(256),
    h = al(257),
    bit = al(258, 1),
    yontem = al(259, 1),
    foto = al(262, 1),
    kanal = al(277, 1),
    ongoru = al(317, 1);
  if (!(w > 0 && h > 0) || w * h > 60e6) throw 'Görüntü çok büyük ya da boyutu okunamadı (en çok 60 megapiksel)';
  if (![1, 8, 16].includes(bit) || (bit == 1 && kanal != 1) || foto > 3 || al(284, 1) != 1 || ongoru > 2 || (ongoru == 2 && bit != 8)) throw 'Bu TIFF piksel biçimi desteklenmiyor';
  const doseme = !!t[322],
    gen = doseme ? al(322) : w,
    yuk = doseme ? al(323) : Math.min(al(278, h), h),
    konum = t[doseme ? 324 : 273],
    uzunluk = t[doseme ? 325 : 279],
    satir = Math.ceil((gen * kanal * bit) / 8),
    sutun = Math.ceil(w / gen),
    px = new ImageData(w, h),
    palet = t[320];
  for (let n = 0; n < sutun * Math.ceil(h / yuk); n++) {
    const b = await tiffParca(new Uint8Array(tampon, konum[n], uzunluk[n]), yontem, satir * yuk),
      y0 = Math.floor(n / sutun) * yuk,
      x0 = (n % sutun) * gen;
    for (let j = 0; j < yuk && y0 + j < h; j++) {
      const r = b.slice(j * satir, (j + 1) * satir);
      if (ongoru == 2) for (let i = kanal; i < r.length; i++) r[i] += r[i - kanal];
      for (let i = 0; i < gen && x0 + i < w; i++) {
        // 16 bitte yüksek bayt alınır
        const deger = (k) => (bit == 1 ? (r[i >> 3] >> (7 - (i & 7))) & 1 : bit == 8 ? r[i * kanal + k] : r[(i * kanal + k) * 2 + (le ? 1 : 0)]),
          o = ((y0 + j) * w + x0 + i) * 4;
        let v = deger(0),
          renk;
        if (foto == 2) renk = [v, deger(1), deger(2)];
        else if (foto == 3) {
          const boy = palet.length / 3;
          renk = [0, 1, 2].map((k) => palet[k * boy + v] >> 8);
        } else {
          if (bit == 1) v *= 255;
          if (foto == 0) v = 255 - v;
          renk = [v, v, v];
        }
        px.data.set([...renk, foto == 2 && kanal > 3 ? deger(3) : 255], o);
      }
    }
  }
  // konum bilgisi: piksel (u, v) → (Y, X)
  let a, b, c, d, e, f;
  if (t[34264]) [a, b, , c, d, e, , f] = t[34264];
  else if (t[33550] && t[33922]) {
    const [sx, sy] = t[33550],
      [i, j, , y, x] = t[33922];
    [a, b, c, d, e, f] = [sx, 0, y - i * sx, 0, -sy, x + j * sy];
  } else throw 'Dosyada konum bilgisi yok. Resim olarak ekleyip “Çok noktalı oturtma” kullanın';
  const anahtar = {};
  for (let i = 4; i + 3 < (t[34735]?.length || 0); i += 4) if (!t[34735][i + 1]) anahtar[t[34735][i]] = t[34735][i + 3];
  if (anahtar[1024] == 2) throw 'Dosya coğrafi (derece) koordinatlı; önce projeksiyonlu sisteme dönüştürün';
  // “piksel nokta” biçiminde bağlantı piksel ortasıdır
  if (anahtar[1025] == 2) [c, f] = [c - (a + b) / 2, f - (d + e) / 2];
  return { px, w, h, a, b, c, d, e, f, epsg: anahtar[3072] };
}

async function geotiffEkle(dosya) {
  const r = await geotiffCoz(await dosya.arrayBuffer()),
    tam = document.createElement('canvas');
  tam.width = r.w;
  tam.height = r.h;
  tam.getContext('2d').putImageData(r.px, 0, 0);
  const k = Math.min(1, RESIM_EN_BUYUK / Math.max(r.w, r.h)),
    cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(r.w * k));
  cv.height = Math.max(1, Math.round(r.h * k));
  cv.getContext('2d').drawImage(tam, 0, 0, cv.width, cv.height);
  // küçültmeye göre katsayılar
  const a = (r.a * r.w) / cv.width,
    d = (r.d * r.w) / cv.width,
    b = (r.b * r.h) / cv.height,
    e = (r.e * r.h) / cv.height,
    don = (u, v) => [r.c + a * u + b * v, r.f + d * u + e * v],
    donuk = b || d || a < 0 || e > 0,
    rid = yeniKimlik(),
    veri = cv.toDataURL('image/png'),
    w = cv.width * Math.hypot(a, d),
    yuk = cv.height * Math.hypot(b, e),
    orta = don(cv.width / 2, cv.height / 2);
  mark();
  D.resim ||= {};
  D.resim[rid] = resimDepo[rid] = veri;
  const obje = { t: 'R', layer: cur, p: [[orta[0], orta[1], 0]], rid, kpx: [cv.width, cv.height], w, yuk, rot: 0, saydam: 100 };
  D.e.push(obje);
  if (donuk) {
    const im = resimYukle(rid);
    await im.decode();
    afinUygula(obje, { a, b, d, e, don });
  }
  refresh();
  fit();
  bildir(`GeoTIFF açıldı${r.epsg ? ` (EPSG:${r.epsg})` : ''}. Koordinat dönüşümü yapılmadı; projenin sistemiyle aynı olmalı.`);
}

function geotiffAc() {
  const giris = document.createElement('input');
  giris.type = 'file';
  giris.accept = '.tif,.tiff';
  giris.onchange = () => geotiffEkle(giris.files[0]).catch((x) => bildir(x));
  giris.click();
}
komutEkle('Objeler', 'GeoTIFF aç', geotiffAc, 'Eğri', 'İşaret');
