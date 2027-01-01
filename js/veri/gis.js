// A5 GeoJSON ve Shapefile al/ver (öznitelikler e.oz içinde korunur)
const TABAN_OZ = ['tabaka', 'ad', 'kot', 'kod', 'yazi', 'aciklama', 'sinif', 'kilit'];
function geoNesneleri(wgs) {
  let don = (p) => [p[0], p[1], p[2] || 0];
  if (wgs) {
    const [d, m, w] = sistem(wgs),
      t = tm(d, m, w);
    don = (p) => {
      const [lat, lon] = datum(...t.geri(p[0], p[1]), 0, d, 'ITRF');
      return [lon, lat, p[2] || 0];
    };
  }
  return blokDuz(D.e)
    .filter((e) => layer(e.layer).v && e.t != 'TB' && e.t != 'R')
    .map((e) => {
      const q = (e.t == 'P' || e.t == 'T' ? e.p : parcalar(e)).map(don),
        nokta = e.t == 'P' || e.t == 'T',
        alan = !nokta && (e.closed || e.t == 'C' || (e.t == 'E' && !elipsYayi(e)));
      if (alan && String(q[0]) != String(q.at(-1))) q.push(q[0]);
      return {
        type: 'Feature',
        properties: { ...e.oz, tabaka: e.layer, ...(e.name && { ad: e.name }), ...(e.t == 'P' && { kot: e.p[0][2] || 0 }), ...(e.kod && { kod: e.kod }), ...(e.acik && { aciklama: e.acik }), ...(e.sinif && { sinif: e.sinif }), ...(e.kilit && { kilit: 1 }), ...(e.text && { yazi: e.text }) },
        geometry: nokta ? { type: 'Point', coordinates: q[0] } : alan ? { type: 'Polygon', coordinates: [q, ...(e.delik || []).map((h) => [...h, h[0]].map(don))] } : { type: 'LineString', coordinates: q },
      };
    });
}
// VA-03 TKGM parsel sorgu alanları programın parsel özniteliklerine çevrilir
function parselOz(o) {
  const k = Object.fromEntries(Object.entries(o).map(([a, d]) => [a.toLowerCase().replace(/[\s_]/g, ''), d])),
    al = (...adlar) => String(adlar.map((a) => k[a]).find((d) => d != null && d !== '') ?? '').trim(),
    ada = al('adano', 'ada'),
    parsel = al('parselno', 'parsel');
  if (!parsel) return null;
  const metin = al('tapualani', 'alan'),
    alan = +(metin.includes(',') ? metin.replace(/\./g, '').replace(',', '.') : metin);
  return Object.fromEntries(
    Object.entries({ ada, parsel, mahalle: al('mahallead', 'mahalle'), pafta: al('pafta'), nitelik: al('nitelik'), tapu_alani: alan > 0 ? alan : '' }).filter(([, d]) => d !== ''),
  );
}
// hedef: coğrafi koordinatlı veri için proje sistemi
function geoAl(liste, hedef, tabakaAdi) {
  const yeni = [];
  let proj;
  const don = (c) => {
    let [x, y, z = 0] = c;
    if (Math.abs(x) <= 180 && Math.abs(y) <= 90) {
      if (!proj) {
        const [d, m, w] = sistem(hedef);
        proj = { d, t: tm(d, m, w) };
      }
      [x, y] = proj.t.ileri(...datum(y, x, 0, 'ITRF', proj.d));
    }
    return [x, y, z || 0];
  };
  const ekle = (g_, o) => {
    if (!g_) return;
    const { type: t, coordinates: c } = g_;
    if (t == 'GeometryCollection') return g_.geometries.forEach((h) => ekle(h, o));
    if (t.startsWith('Multi')) return c.forEach((k) => ekle({ type: t.slice(5), coordinates: k }, o));
    const parsel = t == 'Polygon' && parselOz(o),
      oz = { ...Object.fromEntries(Object.entries(o).filter(([k]) => !TABAN_OZ.includes(k.toLowerCase()))), ...parsel },
      al = (k) => o[k] ?? o[k.toUpperCase()],
      ortak = { layer: String(al('tabaka') || (parsel ? 'PARSEL' : tabakaAdi)), ...(Object.keys(oz).length && { oz }), ...(al('kod') && { kod: String(al('kod')) }) };
    if (t == 'Point') {
      const p = don(c);
      if (!p[2] && +al('kot')) p[2] = +al('kot');
      yeni.push(al('yazi') ? { ...ortak, t: 'T', p: [p], text: String(al('yazi')) } : { ...ortak, t: 'P', p: [p], name: String(al('ad') ?? ''), ...(al('aciklama') && { acik: String(al('aciklama')) }), ...(al('sinif') && { sinif: String(al('sinif')) }), ...(+al('kilit') === 1 && { kilit: true }) });
    } else if (t == 'LineString') yeni.push({ ...ortak, t: 'L', p: c.map(don) });
    else if (t == 'Polygon') {
      // dış halkanın içindekiler delik, dışındakiler ayrı alan
      const [dis, ...diger] = c.map((h) => h.slice(0, -1).map(don)),
        delik = diger.filter((h) => halkaIcinde(h[0], dis));
      for (const p of [dis, ...diger.filter((h) => !delik.includes(h))])
        yeni.push({ ...ortak, t: 'L', closed: true, p, ...(p == dis && delik.length && { delik }) });
    }
  };
  for (const f of liste) ekle(f.geometry, f.properties || {});
  if (!yeni.length) throw 'Dosyada alınabilecek obje yok';
  mark();
  for (const e of yeni) {
    layer(e.layer);
    D.e.push(e);
  }
  refresh();
  fit();
  return yeni.length;
}

// --- ZIP (yazarken sıkıştırmasız) ---
const utf = (s) => new TextEncoder().encode(s);
function crc32(u) {
  let c = -1;
  for (const b of u) {
    c ^= b;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
const ikili = (n, yazici) => {
  const u = new Uint8Array(n);
  yazici(new DataView(u.buffer), u);
  return u;
};
const baytBirlestir = (l) => {
  const u = new Uint8Array(l.reduce((s, x) => s + x.length, 0));
  let o = 0;
  for (const x of l) {
    u.set(x, o);
    o += x.length;
  }
  return u;
};
function zipYaz(dosyalar) {
  const govde = [],
    dizin = [];
  let yer = 0;
  for (const [ad, u] of dosyalar) {
    const n = utf(ad),
      ortak = (v, o) => {
        v.setUint16(o, 0x800, true);
        v.setUint32(o + 8, crc32(u), true);
        v.setUint32(o + 12, u.length, true);
        v.setUint32(o + 16, u.length, true);
        v.setUint16(o + 20, n.length, true);
      };
    const bas = ikili(30, (v) => (v.setUint32(0, 0x04034b50, true), v.setUint16(4, 20, true), ortak(v, 6)));
    dizin.push(ikili(46, (v) => (v.setUint32(0, 0x02014b50, true), v.setUint16(4, 20, true), v.setUint16(6, 20, true), ortak(v, 8), v.setUint32(42, yer, true))), n);
    govde.push(bas, n, u);
    yer += 30 + n.length + u.length;
  }
  const son = ikili(22, (v) => (v.setUint32(0, 0x06054b50, true), v.setUint16(8, dosyalar.length, true), v.setUint16(10, dosyalar.length, true), v.setUint32(12, dizin.reduce((s, u) => s + u.length, 0), true), v.setUint32(16, yer, true)));
  return baytBirlestir([...govde, ...dizin, son]);
}
async function zipOku(u) {
  const v = new DataView(u.buffer),
    out = [];
  let s = u.length - 22;
  while (s >= 0 && v.getUint32(s, true) != 0x06054b50) s--;
  if (s < 0) throw 'ZIP dosyası okunamadı';
  let o = v.getUint32(s + 16, true);
  for (let i = 0; i < v.getUint16(s + 10, true); i++) {
    const yontem = v.getUint16(o + 10, true),
      boy = v.getUint32(o + 20, true),
      n = v.getUint16(o + 28, true),
      yerel = v.getUint32(o + 42, true),
      ad = new TextDecoder().decode(u.subarray(o + 46, o + 46 + n)),
      bas = yerel + 30 + v.getUint16(yerel + 26, true) + v.getUint16(yerel + 28, true);
    let d = u.slice(bas, bas + boy);
    if (yontem == 8) d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    out.push([ad, d]);
    o += 46 + n + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
  }
  return out;
}

// --- Shapefile ---
function dbfYaz(satirlar) {
  const alanlar = [...new Set(satirlar.flatMap(Object.keys))].map((k) => ({ k, ad: utf(k).slice(0, 10), say: k == 'kot', boy: k == 'kot' ? 18 : 254 }));
  for (const a of alanlar) if (!a.say) a.boy = Math.max(1, ...satirlar.map((s) => Math.min(254, utf(String(s[a.k] ?? '')).length)));
  const hb = 33 + 32 * alanlar.length,
    rb = 1 + alanlar.reduce((s, a) => s + a.boy, 0);
  return ikili(hb + rb * satirlar.length, (v, u) => {
    u[0] = 3;
    v.setUint32(4, satirlar.length, true);
    v.setUint16(8, hb, true);
    v.setUint16(10, rb, true);
    alanlar.forEach((a, i) => {
      const o = 32 + 32 * i;
      u.set(a.ad, o);
      u[o + 11] = a.say ? 78 : 67;
      u[o + 16] = a.boy;
      if (a.say) u[o + 17] = 4;
    });
    u[hb - 1] = 13;
    let o = hb;
    for (const s of satirlar) {
      u.fill(32, o, o + rb);
      let k = o + 1;
      for (const a of alanlar) {
        const d = a.say ? utf(s[a.k] == null ? '' : (+s[a.k]).toFixed(4).padStart(18)) : utf(String(s[a.k] ?? ''));
        u.set(d.slice(0, a.boy), k);
        k += a.boy;
      }
      o += rb;
    }
  });
}
function shpYaz(ad, tip, liste) {
  const kayit = liste.map((f) => {
    let q = f.geometry.coordinates;
    if (tip == 11)
      return ikili(36, (v) => {
        v.setInt32(0, 11, true);
        q.forEach((n, i) => v.setFloat64(4 + 8 * i, n, true));
      });
    // dış halka saat yönünde, delikler ters yönde olmalı
    const halka = tip == 15 ? q.map((h, i) => (isaretli(h.slice(0, -1)) > 0 == !i ? [...h].reverse() : h)) : [q],
      np = halka.length;
    q = halka.flat();
    const n = q.length;
    return ikili(60 + 4 * np + 24 * n, (v) => {
      v.setInt32(0, tip, true);
      [0, 1].forEach((i) => {
        v.setFloat64(4 + 8 * i, Math.min(...q.map((p) => p[i])), true);
        v.setFloat64(20 + 8 * i, Math.max(...q.map((p) => p[i])), true);
      });
      v.setInt32(36, np, true);
      v.setInt32(40, n, true);
      const b0 = 44 + 4 * np,
        z = b0 + 16 * n;
      halka.reduce((bas, h, i) => (v.setInt32(44 + 4 * i, bas, true), bas + h.length), 0);
      v.setFloat64(z, Math.min(...q.map((p) => p[2])), true);
      v.setFloat64(z + 8, Math.max(...q.map((p) => p[2])), true);
      q.forEach((p, i) => {
        v.setFloat64(b0 + 16 * i, p[0], true);
        v.setFloat64(b0 + 8 + 16 * i, p[1], true);
        v.setFloat64(z + 16 + 8 * i, p[2], true);
      });
    });
  });
  const tum = liste.flatMap((f) => (tip == 11 ? [f.geometry.coordinates] : tip == 15 ? f.geometry.coordinates.flat() : f.geometry.coordinates));
  const baslik = (boy) =>
    ikili(100, (v) => {
      v.setInt32(0, 9994);
      v.setInt32(24, boy / 2);
      v.setInt32(28, 1000, true);
      v.setInt32(32, tip, true);
      [0, 1].forEach((i) => {
        v.setFloat64(36 + 8 * i, Math.min(...tum.map((p) => p[i])), true);
        v.setFloat64(52 + 8 * i, Math.max(...tum.map((p) => p[i])), true);
      });
    });
  const shp = [],
    shx = [];
  let yer = 100;
  kayit.forEach((k, i) => {
    shp.push(ikili(8, (v) => (v.setInt32(0, i + 1), v.setInt32(4, k.length / 2))), k);
    shx.push(ikili(8, (v) => (v.setInt32(0, yer / 2), v.setInt32(4, k.length / 2))));
    yer += 8 + k.length;
  });
  return [
    [ad + '.shp', baytBirlestir([baslik(yer), ...shp])],
    [ad + '.shx', baytBirlestir([baslik(100 + 8 * kayit.length), ...shx])],
    [ad + '.dbf', dbfYaz(liste.map((f) => f.properties))],
    [ad + '.cpg', utf('UTF-8')],
  ];
}
function shpOku(shp, dbf, kodlama) {
  const satir = [];
  if (dbf) {
    const v = new DataView(dbf.buffer),
      coz = new TextDecoder(/utf-?8/i.test(kodlama) ? 'utf-8' : 'windows-1254'),
      alanlar = [];
    for (let o = 32; dbf[o] != 13 && o < dbf.length; o += 32) alanlar.push({ ad: coz.decode(dbf.subarray(o, o + 11)).split('\0')[0], tip: String.fromCharCode(dbf[o + 11]), boy: dbf[o + 16] });
    for (let i = 0, o = v.getUint16(8, true); i < v.getUint32(4, true); i++, o += v.getUint16(10, true)) {
      let k = o + 1;
      satir.push(
        Object.fromEntries(
          alanlar.map((a) => {
            const s = coz.decode(dbf.subarray(k, (k += a.boy))).trim();
            return [a.ad, s && /[NF]/.test(a.tip) ? +s : s];
          }),
        ),
      );
    }
  }
  const v = new DataView(shp.buffer),
    out = [],
    d = (o) => v.getFloat64(o, true);
  for (let o = 100, i = 0; o + 8 <= shp.length; i++) {
    const b = o + 8,
      tip = v.getInt32(b, true),
      t = tip % 10;
    let g_ = null;
    if (t == 1) g_ = { type: 'Point', coordinates: [d(b + 4), d(b + 12), tip == 11 ? d(b + 20) : 0] };
    else if (t == 3 || t == 5) {
      const np = v.getInt32(b + 36, true),
        n = v.getInt32(b + 40, true),
        p0 = b + 44 + 4 * np,
        z = p0 + 16 * n + 16,
        q = Array.from({ length: n }, (_, j) => [d(p0 + 16 * j), d(p0 + 16 * j + 8), tip > 10 && tip < 20 ? d(z + 8 * j) : 0]),
        bas = Array.from({ length: np }, (_, j) => v.getInt32(b + 44 + 4 * j, true)),
        parca = bas.map((s, j) => q.slice(s, bas[j + 1] ?? n));
      g_ = t == 3 ? { type: 'MultiLineString', coordinates: parca } : { type: 'Polygon', coordinates: parca };
    }
    out.push({ geometry: g_, properties: satir[i] || {} });
    o = b + 2 * v.getInt32(o + 4);
  }
  return out;
}

async function geoVer() {
  const v = await form('GeoJSON ver', [{ ad: 'Koordinat', secenek: ['proje koordinatı', 'WGS84 (enlem-boylam)'] }, sistemAlani('Proje sistemi')]);
  if (!v) return;
  down('emvalis.geojson', JSON.stringify({ type: 'FeatureCollection', features: geoNesneleri(v[0].startsWith('WGS') && v[1]) }));
}
function shpVer() {
  const f = geoNesneleri(),
    dosya = [
      ['nokta', 11, 'Point'],
      ['cizgi', 13, 'LineString'],
      ['alan', 15, 'Polygon'],
    ].flatMap(([ad, tip, g_]) => {
      const l = f.filter((x) => x.geometry.type == g_);
      return l.length ? shpYaz(ad, tip, l) : [];
    });
  if (!dosya.length) return bildir('Aktarılacak görünür obje yok.');
  down('emvalis-shp.zip', zipYaz(dosya));
}
// GeoJSON, ZIP'li Shapefile veya birlikte seçilen .shp + .dbf
async function gisDosyalari(girdi, hedef) {
  let n = 0;
  const hepsi = [];
  for (const [ad, u] of girdi) if (/\.zip$/i.test(ad)) hepsi.push(...(await zipOku(u))); else hepsi.push([ad, u]);
  for (const [ad, u] of hepsi) {
    const kok = ad.replace(/\.[^.]+$/, ''),
      es = (uz) => hepsi.find(([a]) => a.toLowerCase() == (kok + uz).toLowerCase())?.[1],
      tabakaAdi = kok.split('/').pop();
    if (/\.(geo)?json$/i.test(ad)) {
      const j = JSON.parse(new TextDecoder().decode(u));
      n += geoAl(j.features || [j.type == 'Feature' ? j : { geometry: j }], hedef, tabakaAdi);
    } else if (/\.shp$/i.test(ad)) n += geoAl(shpOku(u, es('.dbf'), new TextDecoder().decode(es('.cpg') || new Uint8Array())), hedef, tabakaAdi);
  }
  if (!n) throw 'GeoJSON veya .shp dosyası bulunamadı';
  return n;
}
function gisAl() {
  const i = el('input', { type: 'file', multiple: true, accept: '.geojson,.json,.zip,.shp,.dbf,.cpg' });
  i.onchange = async () => {
    try {
      const girdi = await Promise.all([...i.files].map(async (f) => [f.name, new Uint8Array(await f.arrayBuffer())]));
      const n = await gisDosyalari(girdi, D.ayar?.sistem || 'ITRF/33/3');
      bildir(`${n} obje alındı.`);
    } catch (e) {
      bildir(e);
    }
  };
  i.click();
}
function oznitelik() {
  const e = [...sel][0];
  if (!e?.oz) return bildir('Öznitelik taşıyan bir obje seçin.');
  bildir(Object.entries(e.oz).map(([k, v]) => `${k}: ${v}`).join('\n'));
}
komutEkle('Proje', 'GeoJSON / Shapefile al', async () => gisAl(), 'Proje', 'GIS');
komutEkle('Proje', 'GeoJSON ver', geoVer, 'Proje', 'GIS');
komutEkle('Proje', 'Shapefile ver', async () => shpVer(), 'Proje', 'GIS');
komutEkle('Proje', 'Öznitelikleri göster', async () => oznitelik(), 'Proje', 'GIS');
