// Netcad NCZ okuma (yalnız okuma). NCZ belgelenmemiş bir biçimdir; 8.x düzeni tersine mühendislik bilgisidir.
// Blok yürüyüşü ve alan konumlarının çoğu netcad-araclari (MIT, © 2026 Samet Hüseyin Can) okuyucusundan
// uyarlanmıştır; lisans metni: ncz-oku-LISANS.txt
// Blok: [tür u8][uzunluk u32][veri]. Geometri türü 21 (CAD) ve 22 (GIS, etiket alanları +28 kayar).
const NCZ_TURLER = new Set([1, 2, 3, 4, 5, 6, 8, 10, 11, 12, 13, 14, 15, 16, 21, 22, 23, 25, 26, 27, 28, 29, 30, 31, 33]);
const NCZ_TIP_ADI = { 4: 'yay / tip 4', 6: 'tip 6 (sembol vb.)', 15: 'akıllı nesne' };
let nczAtlanan = {};

// Okunan nesneleri çizime ekler, atlanan kayıt sayısını döner; dosya NCZ değilse hata fırlatır
function readNcz(buf) {
  const b = new Uint8Array(buf),
    v = new DataView(b.buffer, b.byteOffset, b.byteLength),
    cp = new TextDecoder('windows-1254'),
    uzunluk = (o) => v.getUint32(o + 1, true) + 5,
    gecerli = (q) => q == b.length || (q + 5 <= b.length && NCZ_TURLER.has(b[q]) && q + uzunluk(q) <= b.length);
  if (b.length < 5 || b[0] != 1 || !gecerli(uzunluk(0))) throw new Error('Bu dosya okunabilen bir NCZ değil.');
  const bloklar = [];
  let kirik = false;
  for (let p = 0; p + 5 <= b.length; ) {
    let n = uzunluk(p);
    // akıllı nesnelerde uzunluk alanı 81 bayt eksik yazılır
    if ((b[p] == 21 || b[p] == 22) && b[p + 6] == 15 && !gecerli(p + n) && gecerli(p + n + 81)) n += 81;
    if (p + n > b.length) {
      kirik = true;
      break;
    }
    bloklar.push([p, b[p], n]);
    p += n;
  }
  const yazi = (o, son, enCok = 255) => {
      const L = o < son ? b[o] : 0;
      return L <= enCok && o + 1 + L <= son ? cp.decode(b.subarray(o + 1, o + 1 + L)) : '';
    },
    tabakalar = [];
  for (const [o, tur, n] of bloklar)
    if (tur == 6 && n >= 18) {
      const adet = v.getUint16(o + 16, true);
      for (let i = 0, r = o + 18; i < adet && r + 29 <= o + n; i++, r += 29) tabakalar.push(cp.decode(b.subarray(r + 5, r + 5 + Math.min(b[r + 4], 24))));
    }

  const sonuc = [],
    atlanan = {},
    atla = (ne) => (atlanan[ne] = (atlanan[ne] || 0) + 1);
  let ek = null; // tür 33: sonraki nesnenin uzun adı ya da yazının devamı
  for (const [o, tur, n] of bloklar) {
    if (tur == 33) {
      ek = yazi(o + 11, o + n);
      continue;
    }
    if (tur != 21 && tur != 22) continue;
    const uzun = ek;
    ek = null;
    if (n < 30) {
      atla('bozuk kayıt');
      continue;
    }
    const tip = b[o + 6],
      kay = tur == 22 ? 28 : 0,
      son = o + n,
      f64 = (i) => v.getFloat64(o + i, true),
      f32 = (i) => (i + 4 <= n ? v.getFloat32(o + i, true) : 0),
      kot = (z) => (Number.isFinite(z) && Math.abs(z) < 1e5 && Math.abs(z) > 1e-6 ? z : 0),
      // dosyada X kuzey, Y doğu; programda [Y, X, Z]
      nokta = (ix, z = 0) => [f64(ix + 8), f64(ix), z],
      katman = tabakalar[b[o + 7]] || '0';
    try {
      let e = null;
      if (tip == 1) {
        let ad = yazi(o + 86 + kay, son, 40);
        if (uzun && ad && uzun.startsWith(ad)) ad = uzun;
        e = { t: 'P', p: [nokta(8, kot(f32(24)) || kot(f32(28)))], ...(ad && { name: ad }) };
      } else if (tip == 2) {
        e = { t: 'L', p: [nokta(8, kot(f32(24))), nokta(86 + kay, kot(f32(102 + kay)))] };
      } else if (tip == 3) {
        const r = f64(86 + kay);
        if (r > 0 && r < 1e7) e = { t: 'C', p: [nokta(8, kot(f32(24)))], r };
      } else if (tip == 5) {
        let text = yazi(o + 97 + kay, son);
        if (uzun) text += uzun;
        const h = f32(86 + kay),
          aci = f32(90 + kay);
        if (text) e = { t: 'T', p: [nokta(8)], text, h: h > 0 && h < 1e5 ? +h.toFixed(4) : 1, rot: Number.isFinite(aci) ? +((((aci * 200) / Math.PI) % 400) + 400).toFixed(4) % 400 : 0 };
      } else if (tip == 7) {
        const p = [];
        for (let i = 113 + kay; i + 24 <= n; i += 24) p.push(nokta(i, kot(f64(i + 16))));
        const esit = p.length > 3 && p[0].every((s, k) => s == p.at(-1)[k]);
        if (esit) p.pop();
        const kapali = esit || (105 + kay <= n && (v.getInt32(o + 101 + kay, true) & 1) == 1);
        if (p.length > 1) e = { t: 'L', p, ...(kapali && { closed: true }) };
      } else if (tip == 10 && n >= 124) {
        // pafta çerçevesi: karşılıklı iki köşe ve dönüklük
        const a = nokta(8),
          c = nokta(104),
          q = f32(120),
          don = (x, y) => [a[0] + x * Math.cos(q) - y * Math.sin(q), a[1] + x * Math.sin(q) + y * Math.cos(q), 0],
          w = c[0] - a[0],
          h = c[1] - a[1];
        e = { t: 'L', p: [don(0, 0), don(w, 0), don(w, h), don(0, h)], closed: true };
      } else {
        atla(NCZ_TIP_ADI[tip] || `tip ${tip}`);
        continue;
      }
      // koordinatı ±1e30 olan kayıtlar Netcad’in yerleştirilmemiş şablon nesneleridir
      if (e && e.p.some((q) => Math.abs(q[0]) > 1e29 || Math.abs(q[1]) > 1e29)) continue;
      if (!e || !e.p.every((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]) && Math.abs(q[0]) < 1e9 && Math.abs(q[1]) < 1e9)) {
        atla('koordinatsız kayıt');
        continue;
      }
      sonuc.push({ layer: katman, ...e });
    } catch {
      atla('bozuk kayıt');
    }
  }
  if (!sonuc.length) throw new Error('NCZ içinde okunabilen çizim nesnesi bulunamadı.');
  if (kirik) atla('dosyanın sonu eksik ya da bozuk');
  for (const e of sonuc) {
    ensure(e.layer);
    D.e.push(e);
  }
  nczAtlanan = atlanan;
  return Object.values(atlanan).reduce((t, s) => t + s, 0);
}
