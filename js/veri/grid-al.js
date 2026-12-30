// AZ-02: hazır grid yükseklik dosyası (ESRI ASCII .asc ya da XYZ metni) → üçgen model veya nokta
const GRID_EN_COK = 100000; // en çok bu kadar düğüm; büyük grid seyreltilir

// → { ys (batıdan doğuya), xs (güneyden kuzeye), z(i, j) }
function ascOku(metin) {
  const s = metin.trim().split(/\s+/),
    h = {};
  let i = 0;
  while (/^[a-z_]+$/i.test(s[i] || '')) (h[s[i].toLowerCase()] = Number(s[i + 1].replace(',', '.'))), (i += 2);
  const nc = h.ncols,
    nr = h.nrows,
    dy = h.dx ?? h.cellsize,
    dx = h.dy ?? h.cellsize,
    y0 = h.xllcenter ?? h.xllcorner + dy / 2,
    x0 = h.yllcenter ?? h.yllcorner + dx / 2;
  if (!(nc > 1 && nr > 1 && dy > 0 && dx > 0 && isFinite(y0 + x0))) throw 'ASC başlığı eksik ya da hatalı';
  if (s.length - i < nc * nr) throw 'ASC dosyasında eksik değer var';
  const bos = h.nodata_value ?? -9999;
  return {
    ys: Array.from({ length: nc }, (_, k) => y0 + k * dy),
    xs: Array.from({ length: nr }, (_, k) => x0 + k * dx),
    // dosyada ilk satır en kuzeydeki
    z: (a, b) => {
      const v = Number(s[i + (nr - 1 - b) * nc + a].replace(',', '.'));
      return isFinite(v) && v != bos ? v : null;
    },
  };
}

function xyzOku(metin, xOnce) {
  const P = [];
  for (const satir of metin.split(/\r?\n/)) {
    const t = satir.trim(),
      a = (/[\s;]/.test(t) ? t.split(/[\s;]+/).map((v) => v.replace(',', '.')) : t.split(',')).map(Number);
    if (t && a.length >= 3 && a.slice(0, 3).every(isFinite)) P.push(xOnce ? [a[1], a[0], a[2]] : a.slice(0, 3));
  }
  if (!P.length) throw 'Dosyada “Y X Z” satırı bulunamadı';
  return P;
}

// XYZ düzenli grid ise ascOku ile aynı yapıya çevrilir, değilse null
function xyzGrid(P) {
  const ys = [...new Set(P.map((p) => p[0]))].sort((a, b) => a - b),
    xs = [...new Set(P.map((p) => p[1]))].sort((a, b) => a - b);
  if (ys.length < 2 || xs.length < 2 || ys.length * xs.length > P.length * 1.5) return null;
  const M = new Map(P.map((p) => [p[0] + ' ' + p[1], p[2]]));
  return { ys, xs, z: (a, b) => M.get(ys[a] + ' ' + xs[b]) ?? null };
}

function gridUcgenle({ ys, xs, z }, adim) {
  const T = [],
    dizin = (n) => {
      const l = [];
      for (let i = 0; i < n; i += adim) l.push(i);
      if (l.at(-1) != n - 1) l.push(n - 1); // kenar kaybolmasın
      return l;
    },
    I = dizin(ys.length),
    J = dizin(xs.length),
    q = (i, j) => {
      const v = z(i, j);
      return v == null ? null : [ys[i], xs[j], v];
    };
  for (let j = 0; j + 1 < J.length; j++)
    for (let i = 0; i + 1 < I.length; i++) {
      const a = q(I[i], J[j]),
        b = q(I[i + 1], J[j]),
        c = q(I[i + 1], J[j + 1]),
        d = q(I[i], J[j + 1]);
      for (const t of [[a, b, c], [a, c, d]]) if (t.every(Boolean)) T.push(t.map((p) => [...p]));
    }
  return T;
}

async function gridEkle(dosya) {
  const v = await form(`Grid yükseklik: ${dosya.name}`, [
    { ad: 'Olarak al', secenek: ['üçgen model', 'noktalar'] },
    { ad: 'XYZ sütun sırası (ASC’de kullanılmaz)', secenek: ['Y X Z (doğu, kuzey, kot)', 'X Y Z (kuzey, doğu, kot)'] },
    { ad: 'Tabaka', deger: 'ARAZİ' },
  ]);
  if (!v) return;
  const metin = await dosya.text(),
    asc = /^\s*ncols/i.test(metin),
    P = asc ? null : xyzOku(metin, v[1].startsWith('X')),
    G = asc ? ascOku(metin) : xyzGrid(P),
    tabaka = v[2].trim() || 'ARAZİ';
  if (D.ly.find((l) => l.n == tabaka)?.kilit) throw `${tabaka} tabakası kilitli`;
  if (v[0] == 'üçgen model' && !G) throw 'Noktalar düzenli grid değil; “noktalar” olarak alıp “Üçgen model” komutunu kullanın';
  const adim = Math.max(1, Math.ceil(Math.sqrt((G ? G.ys.length * G.xs.length : P.length) / GRID_EN_COK)));
  let yeni;
  if (v[0] == 'üçgen model') yeni = gridUcgenle(G, adim).map((p) => ({ t: 'L', closed: true, ucgen: true, layer: tabaka, p }));
  else {
    let l = P;
    if (!l) {
      l = [];
      for (let j = 0; j < G.xs.length; j += adim)
        for (let i = 0; i < G.ys.length; i += adim) if (G.z(i, j) != null) l.push([G.ys[i], G.xs[j], G.z(i, j)]);
    } else if (l.length > GRID_EN_COK) l = l.filter((_, i) => i % Math.ceil(P.length / GRID_EN_COK) == 0);
    yeni = l.map((p, i) => ({ t: 'P', layer: tabaka, name: `G${i + 1}`, p: [p] }));
  }
  if (!yeni.length) throw 'Dosyada kullanılabilir kot yok';
  mark();
  ensure(tabaka);
  for (const e of yeni) D.e.push(e);
  refresh();
  fit();
  const seyrek = G && adim > 1 ? `, büyük grid ${adim} adımla seyreltildi` : !G && P.length > GRID_EN_COK ? ', büyük dosya seyreltildi' : '',
    derece = yeni.every((e) => Math.abs(e.p[0][0]) <= 180 && Math.abs(e.p[0][1]) <= 90) ? '. Dikkat: koordinatlar derece gibi görünüyor' : '';
  bildir(`${yeni.length} ${v[0] == 'noktalar' ? 'nokta' : 'üçgen'} alındı${seyrek}${derece}`);
}

function gridAc() {
  const giris = document.createElement('input');
  giris.type = 'file';
  giris.accept = '.asc,.xyz,.txt,.csv';
  giris.onchange = () => gridEkle(giris.files[0]).catch((x) => bildir(x));
  giris.click();
}
komutEkle('Hesap', 'Grid yükseklik aç', gridAc, 'Hesap', 'Arazi modeli');
