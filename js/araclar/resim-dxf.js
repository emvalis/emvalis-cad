// VM-02 resimlerin DXF'e IMAGE olarak verilmesi.
// IMAGE nesnesi eski (R12) biçimde yok: projede resim varsa mevcut yazıcının çıktısı AutoCAD 2000
// biçimine çevrilir ve resim dosyalarıyla birlikte zip olarak iner. Resimsiz projede DXF değişmez.

// Kırpılmış resmin tam (kırpılmamış) halinin merkezi ve boyutu
function resimTam(e) {
  const [x0, y0, x1, y1] = resimKirpim(e),
    w = e.w / (x1 - x0),
    yuk = e.yuk / (y1 - y0);
  return { w, yuk, merkez: resimDunya(e, (0.5 - (x0 + x1) / 2) * w, (e.ayna ? -1 : 1) * ((y0 + y1) / 2 - 0.5) * yuk) };
}

// DXF okuyan programlar WEBP açamadığı için PNG'ye çevrilir
function resimDosyasi(rid, no) {
  const r = resimYukle(rid);
  if (!r) throw 'Resimler henüz yüklenmedi, DXF vermeyi yeniden deneyin';
  let veri = D.resim[rid];
  if (veri.startsWith('data:image/webp')) {
    const c = document.createElement('canvas');
    c.width = r.naturalWidth;
    c.height = r.naturalHeight;
    c.getContext('2d').drawImage(r, 0, 0);
    veri = c.toDataURL('image/png');
  }
  const tur = veri.slice(11, veri.indexOf(';')).replace('jpeg', 'jpg');
  return { ad: `resim${no}.${tur}`, bayt: Uint8Array.from(atob(veri.split(',')[1]), (c) => c.charCodeAt(0)), pw: r.naturalWidth, ph: r.naturalHeight };
}

const dxfCiftler = (metin) => {
  const s = metin.split(/\r?\n/),
    c = [];
  for (let i = 0; i + 1 < s.length; i += 2) c.push([+s[i], s[i + 1]]);
  return c;
};
// 0 kodunda başlayan kayıtlara ayırır
const dxfKayitlar = (ciftler) => ciftler.reduce((l, c) => (c[0] == 0 ? l.push([c]) : l.at(-1)?.push(c), l), []);

// ELLIPSE ve SPLINE de R12’de yok: çıktıda varsa dosya AutoCAD 2000 biçiminde verilir
const surumluDxf = (r12) => (/\n0\r\n(ELLIPSE|SPLINE)\r\n/.test(r12) ? dxfR2000(r12, [], []) : r12);

function dxfR2000(r12, resimler, dosyalar) {
  let sayac = 0x100;
  const yeni = () => (sayac++).toString(16).toUpperCase(),
    iskelet = dxfKayitlar(dxfCiftler(DXF_ISKELET)),
    kaynak = dxfKayitlar(dxfCiftler(r12)),
    deger = (k, kod) => k.find((c) => c[0] == kod)?.[1],
    bul = (tur, ad) => iskelet.find((k) => k[0][1] == tur && deger(k, 2) == ad),
    tutamac = (k) => deger(k, 5),
    modelUzayi = tutamac(bul('BLOCK_RECORD', '*Model_Space')),
    kok = iskelet.find((k) => k.some((c) => c[1] == 'ACAD_IMAGE_DICT')),
    resimSozluk = kok[kok.findIndex((c) => c[1] == 'ACAD_IMAGE_DICT') + 1][1];
  // --- tablolar ---
  const tablo = { LTYPE: [], LAYER: [], APPID: [], STYLE: [], BLOCK_RECORD: [] };
  for (const k of kaynak) {
    const tur = k[0][1];
    if (!tablo[tur] || tur == 'BLOCK_RECORD') continue;
    const bas = (sinif) => [[0, tur], [5, yeni()], [330, tutamac(bul('TABLE', tur))], [100, 'AcDbSymbolTableRecord'], [100, sinif]];
    if (tur == 'LTYPE') {
      if (deger(k, 2) == 'CONTINUOUS') continue; // iskelette var
      const i = k.findIndex((c) => c[0] == 40);
      tablo.LTYPE.push([...bas('AcDbLinetypeTableRecord'), ...k.slice(1, i + 1), ...k.slice(i + 1).flatMap((c) => [c, [74, 0]])]);
    } else if (tur == 'LAYER') tablo.LAYER.push([...bas('AcDbLayerTableRecord'), ...k.slice(1), [370, -3], [390, 13]]);
    else if (tur == 'STYLE') tablo.STYLE.push([...bas('AcDbTextStyleTableRecord'), ...k.slice(1)]);
    else tablo.APPID.push([...bas('AcDbRegAppTableRecord'), ...k.slice(1)]);
  }
  // --- nesneler ---
  const nesne = [],
    ortak = (tur, k, h, sahip) => [[0, tur], [5, h], [330, sahip], [100, 'AcDbEntity'], ...[8, 6, 62].flatMap((kod) => k.filter((c) => c[0] == kod))],
    ozel = (k) => k.slice(1).filter((c) => ![8, 6, 62].includes(c[0]) && c[0] < 1000),
    ek = (k) => k.filter((c) => c[0] >= 1000),
    SINIF = { POINT: 'AcDbPoint', CIRCLE: 'AcDbCircle', ELLIPSE: 'AcDbEllipse', SPLINE: 'AcDbSpline', TEXT: 'AcDbText', SOLID: 'AcDbTrace' };
  // BLOCKS ve ENTITIES bölümleri aynı döngüden geçer; sahip = nesnenin bağlı olduğu kayıt
  const bolumBul = (ad) => kaynak.findIndex((k) => k[0][1] == 'SECTION' && deger(k, 2) == ad),
    blokBas = bolumBul('BLOCKS'),
    govde = (i) => kaynak.slice(i + 1, kaynak.findIndex((k, j) => j > i && k[0][1] == 'ENDSEC')),
    blokNesne = [];
  let cizgi = null, // açık POLYLINE
    ekleme = null, // ATTRIB bekleyen INSERT
    sahip = modelUzayi,
    hedef = nesne;
  for (const k of [...(blokBas < 0 ? [] : govde(blokBas)), ['SON'], ...govde(bolumBul('ENTITIES'))]) {
    if (k[0] == 'SON') {
      sahip = modelUzayi;
      hedef = nesne;
      continue;
    }
    const tur = k[0][1];
    const h = yeni();
    if (tur == 'BLOCK') {
      sahip = yeni();
      hedef = blokNesne;
      tablo.BLOCK_RECORD.push([[0, 'BLOCK_RECORD'], [5, sahip], [330, tutamac(bul('TABLE', 'BLOCK_RECORD'))], [100, 'AcDbSymbolTableRecord'], [100, 'AcDbBlockTableRecord'], [2, deger(k, 2)]]);
      hedef.push([...ortak(tur, k, h, sahip), [100, 'AcDbBlockBegin'], ...ozel(k)]);
    } else if (tur == 'ENDBLK') {
      hedef.push([...ortak(tur, k, h, sahip), [100, 'AcDbBlockEnd']]);
    } else if (tur == 'INSERT') {
      ekleme = { h, katman: deger(k, 8) };
      hedef.push([...ortak(tur, k, h, sahip), [100, 'AcDbBlockReference'], ...ozel(k)]);
    } else if (tur == 'ATTRIB' || tur == 'ATTDEF') {
      const oz = [2, 3, 70];
      hedef.push([...ortak(tur, k, h, tur == 'ATTRIB' ? ekleme.h : sahip), [100, 'AcDbText'], ...ozel(k).filter((c) => !oz.includes(c[0])),
        [100, tur == 'ATTRIB' ? 'AcDbAttribute' : 'AcDbAttributeDefinition'], ...ozel(k).filter((c) => oz.includes(c[0]))]);
    } else if (tur == 'POLYLINE') {
      const ucB = !!(+deger(k, 70) & 8),
        z = deger(k, 30) ?? 0;
      cizgi = { h, ucB, katman: deger(k, 8) };
      hedef.push([...ortak(tur, k, h, sahip), [100, ucB ? 'AcDb3dPolyline' : 'AcDb2dPolyline'], [66, 1], [10, 0], [20, 0], [30, z], [70, deger(k, 70)], ...ek(k)]);
    } else if (tur == 'VERTEX') {
      hedef.push([...ortak(tur, k, h, cizgi.h), [100, 'AcDbVertex'], [100, cizgi.ucB ? 'AcDb3dPolylineVertex' : 'AcDb2dVertex'], ...ozel(k).filter((c) => c[0] != 70), [70, cizgi.ucB ? 32 : 0]]);
    } else if (tur == 'SEQEND') {
      const ust = cizgi || ekleme;
      hedef.push([...ortak(tur, k.some((c) => c[0] == 8) ? k : [...k, [8, ust.katman]], h, ust.h)]);
      cizgi = ekleme = null;
    } else if (tur == 'ARC') {
      const g = ozel(k);
      hedef.push([...ortak(tur, k, h, sahip), [100, 'AcDbCircle'], ...g.filter((c) => c[0] != 50 && c[0] != 51), [100, 'AcDbArc'], ...g.filter((c) => c[0] == 50 || c[0] == 51)]);
    } else if (SINIF[tur]) {
      hedef.push([...ortak(tur, k, h, sahip), [100, SINIF[tur]], ...ozel(k), ...(tur == 'TEXT' ? [[100, 'AcDbText']] : []), ...ek(k)]);
    } else throw `DXF'e çevrilemeyen nesne: ${tur}`;
  }
  // --- resimler (en alta çizilsin diye nesnelerin başına) ---
  const tanim = new Map(),
    goruntu = [],
    tepkiler = [];
  for (const e of resimler) {
    let t = tanim.get(e.rid);
    if (!t) {
      const d = resimDosyasi(e.rid, tanim.size + 1);
      dosyalar.push([d.ad, d.bayt]);
      tanim.set(e.rid, (t = { ...d, h: yeni(), tepki: [] }));
    }
    const h = yeni(),
      tepki = yeni(),
      { w, yuk, merkez } = resimTam(e),
      [x0, y0, x1, y1] = resimKirpim(e),
      kirpik = x0 > 0 || y0 > 0 || x1 < 1 || y1 < 1,
      a = ((e.rot || 0) * Math.PI) / 200,
      s = e.ayna ? -1 : 1,
      // bir pikselin sağa (u) ve yukarı (v) vektörü; ekleme noktası resmin sol alt köşesi
      u = [(w / t.pw) * Math.cos(a), (w / t.pw) * Math.sin(a)],
      v = [-s * (yuk / t.ph) * Math.sin(a), s * (yuk / t.ph) * Math.cos(a)],
      o = [0, 1].map((i) => merkez[i] - (u[i] * t.pw + v[i] * t.ph) / 2);
    t.tepki.push(tepki);
    goruntu.push([
      ...ortak('IMAGE', [[0, 'IMAGE'], [8, dxfKatman(e.layer)], ...(e.renk ? [[62, aci(e.renk)]] : [])], h, modelUzayi),
      [100, 'AcDbRasterImage'], [90, 0],
      [10, o[0]], [20, o[1]], [30, merkez[2]],
      [11, u[0]], [21, u[1]], [31, 0],
      [12, v[0]], [22, v[1]], [32, 0],
      [13, t.pw], [23, t.ph],
      [340, t.h], [70, 7], [280, kirpik ? 1 : 0], [281, 50], [282, 50], [283, 100 - (e.saydam ?? 100)], [360, tepki],
      // kırpma dikdörtgeni piksel cinsinden, sol üstten
      [71, 1], [91, 2], [14, x0 * t.pw - 0.5], [24, y0 * t.ph - 0.5], [14, x1 * t.pw - 0.5], [24, y1 * t.ph - 0.5],
    ]);
    tepkiler.push([[0, 'IMAGEDEF_REACTOR'], [5, tepki], [330, h], [100, 'AcDbRasterImageDefReactor'], [90, 2], [330, h]]);
  }
  const tanimlar = [...tanim.values()].map((t) => [
      [0, 'IMAGEDEF'], [5, t.h], [102, '{ACAD_REACTORS'], [330, resimSozluk], ...t.tepki.map((r) => [330, r]), [102, '}'], [330, resimSozluk],
      [100, 'AcDbRasterImageDef'], [90, 0], [1, t.ad], [10, t.pw], [20, t.ph], [11, 0.01], [21, 0.01], [280, 1], [281, 0],
    ]),
    siniflar = [
      ['IMAGE', 'AcDbRasterImage', 2175, 1],
      ['IMAGEDEF', 'AcDbRasterImageDef', 0, 0],
      ['IMAGEDEF_REACTOR', 'AcDbRasterImageDefReactor', 1, 0],
    ].map(([ad, sinif, bayrak, varlik]) => [[0, 'CLASS'], [1, ad], [2, sinif], [3, 'ISM'], [90, bayrak], [280, 0], [281, varlik]]);
  // --- iskeletle birleştir ---
  const cikti = [],
    katman0 = tablo.LAYER.some((k) => deger(k, 2) == '0');
  let bolum = '',
    tabloAdi = '';
  for (const k of iskelet) {
    const tur = k[0][1];
    if (tur == 'SECTION') bolum = deger(k, 2);
    if (tur == 'TABLE') tabloAdi = deger(k, 2);
    if (tur == 'ENDTAB') cikti.push(...(tablo[tabloAdi] || []));
    if (tur == 'ENDSEC' && bolum == 'CLASSES') cikti.push(...siniflar);
    if (tur == 'ENDSEC' && bolum == 'BLOCKS') cikti.push(...blokNesne);
    if (tur == 'ENDSEC' && bolum == 'ENTITIES') cikti.push(...goruntu, ...nesne);
    if (tur == 'ENDSEC' && bolum == 'OBJECTS') cikti.push(...tanimlar, ...tepkiler);
    if (tur == 'LAYER' && katman0 && deger(k, 2) == '0') continue; // projenin kendi 0 tabakası yazılır
    if (tur == 'DICTIONARY' && deger(k, 5) == resimSozluk) cikti.push([...k, ...[...tanim.values()].flatMap((t) => [[3, t.ad.replace(/\..*/, '')], [350, t.h]])]);
    else cikti.push(k);
  }
  const bas = cikti[0], // HEADER bölümü tek kayıttır
    tohum = bas.findIndex((c) => c[1] == '$HANDSEED');
  bas[tohum + 1] = [5, yeni()];
  return cikti.flat().map((c) => c[0] + '\r\n' + c[1]).join('\r\n') + '\r\n';
}

// Çizimde resim yoksa false döner; varsa R2000 DXF ve resim dosyalarını zip olarak indirir
function resimliDxfVer() {
  const duz = D.e.flatMap((e) => (e.t == 'I' ? blokObjeleri(e) : [e])),
    resimler = duz.filter((e) => e.t == 'R' && resimGecerli(D.resim?.[e.rid]));
  if (!resimler.length) return false;
  const r12 = blokluDxfMetni(duz.filter((e) => !resimler.includes(e)));
  try {
    const dosyalar = [],
      dxf = dxfR2000(r12, resimler, dosyalar);
    down('emvalis-dxf.zip', zipYaz([['cizim.dxf', utf(dxf)], ...dosyalar]));
    bildir('DXF ve resim dosyaları zip olarak indi. Zip’i bir klasöre açıp cizim.dxf dosyasını oradan açın.');
  } catch (x) {
    bildir(x);
  }
  return true;
}
