// RS-01: çok noktalı afin koordinatlandırma. Resim yeniden örneklenir (dönüklük / makaslama piksele işlenir)
// noktalar: [[u, v, Y, X]] → { don(u,v), artik: [[vY, vX]], kok }
function afinCoz(n) {
  if (n.length < 3) throw 'En az 3 nokta gerekir';
  const ort = [0, 1, 2, 3].map((i) => n.reduce((t, p) => t + p[i], 0) / n.length),
    q = n.map((p) => p.map((v, i) => v - ort[i])),
    top = (i, j) => q.reduce((t, p) => t + p[i] * p[j], 0),
    uu = top(0, 0),
    uv = top(0, 1),
    vv = top(1, 1),
    det = uu * vv - uv * uv;
  if (!(det > 1e-6 * uu * vv)) throw 'Noktalar aynı doğru üzerinde; dağılımı genişletin';
  const coz = (i) => [(top(0, i) * vv - top(1, i) * uv) / det, (top(1, i) * uu - top(0, i) * uv) / det],
    [a, b] = coz(2),
    [d, e] = coz(3),
    don = (u, v) => [ort[2] + a * (u - ort[0]) + b * (v - ort[1]), ort[3] + d * (u - ort[0]) + e * (v - ort[1])],
    artik = n.map((p) => don(p[0], p[1]).map((t, i) => t - p[i + 2]));
  return { a, b, d, e, don, artik, kok: Math.sqrt(artik.reduce((t, [y, x]) => t + y * y + x * x, 0) / n.length) };
}

let afin = null;
function afinBaslat() {
  afin = { r: resimSecili(), n: [] };
  if (!resimYukle(afin.r.rid)?.naturalWidth) throw 'Resim henüz yüklenmedi';
  setTool('RAF');
}
// dünya noktası → kaynak resim pikseli
function afinPiksel(e, q) {
  const im = resimYukle(e.rid),
    [x0, y0, x1, y1] = resimKirpim(e),
    [u, v] = resimYerel(e, q),
    fx = u / e.w + 0.5,
    fy = 0.5 + ((e.ayna ? 1 : -1) * v) / e.yuk;
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) throw 'Nokta resmin üzerinde olmalı';
  return [(x0 + fx * (x1 - x0)) * im.naturalWidth, (y0 + fy * (y1 - y0)) * im.naturalHeight];
}

function afinUygula(e, c) {
  const im = resimYukle(e.rid),
    [x0, y0, x1, y1] = resimKirpim(e),
    sx = x0 * im.naturalWidth,
    sy = y0 * im.naturalHeight,
    sw = (x1 - x0) * im.naturalWidth,
    sh = (y1 - y0) * im.naturalHeight,
    K = [[sx, sy], [sx + sw, sy], [sx + sw, sy + sh], [sx, sy + sh]].map(([u, v]) => c.don(u, v)),
    Ymin = Math.min(...K.map((k) => k[0])),
    Ymax = Math.max(...K.map((k) => k[0])),
    Xmin = Math.min(...K.map((k) => k[1])),
    Xmax = Math.max(...K.map((k) => k[1])),
    s = Math.max(Math.sqrt(Math.abs(c.a * c.e - c.b * c.d)), (Ymax - Ymin) / RESIM_EN_BUYUK, (Xmax - Xmin) / RESIM_EN_BUYUK),
    t = document.createElement('canvas');
  t.width = Math.max(1, Math.ceil((Ymax - Ymin) / s));
  t.height = Math.max(1, Math.ceil((Xmax - Xmin) / s));
  const [Y0, X0] = c.don(0, 0),
    g2 = t.getContext('2d');
  g2.setTransform(c.a / s, -c.d / s, c.b / s, -c.e / s, (Y0 - Ymin) / s, (Xmax - X0) / s);
  g2.drawImage(im, sx, sy, sw, sh, sx, sy, sw, sh);
  const rid = yeniKimlik();
  mark();
  D.resim[rid] = resimDepo[rid] = t.toDataURL('image/png');
  const w = t.width * s,
    yuk = t.height * s;
  Object.assign(e, { rid, w, yuk, rot: 0, kpx: [t.width, t.height], p: [[Ymin + w / 2, Xmax - yuk / 2, e.p[0][2] || 0]] });
  delete e.kirp;
  delete e.ayna;
}

async function afinSonuc() {
  while (afin.n.length >= 3) {
    const c = afinCoz(afin.n),
      boy = c.artik.map(([y, x]) => Math.hypot(y, x)),
      tablo = boy.map((m, i) => `${i + 1}: vY ${c.artik[i][0].toFixed(3)}  vX ${c.artik[i][1].toFixed(3)}  v ${m.toFixed(3)} m`).join('\n');
    const v = await form(`Artık hatalar, karesel ortalama ${c.kok.toFixed(3)} m` + (boy.length == 3 ? ' (3 noktada hata denetlenemez)' : ''), [
      { ad: 'Nokta: vY, vX, toplam', cok: true, deger: tablo },
      { ad: 'İşlem', secenek: ['Uygula', 'Nokta eklemeye devam', ...(boy.length > 3 ? ['En büyük hatalı noktayı çıkar'] : []), 'Vazgeç'] },
    ]);
    if (v?.[1] == 'Nokta eklemeye devam') return;
    if (v?.[1] == 'En büyük hatalı noktayı çıkar') {
      afin.n.splice(boy.indexOf(Math.max(...boy)), 1);
      continue;
    }
    if (v?.[1] == 'Uygula') {
      afinUygula(afin.r, c);
      refresh();
      fit();
    }
    afin = null;
    return setTool('sec');
  }
}

TOOLS.RAF = ['Çok noktalı oturtma', 'Resimde koordinatı bilinen bir noktaya tıklayın'];
ARAC.RAF = async (q) => {
  try {
    if (!afin || !D.e.includes(afin.r)) throw 'Komutu yeniden başlatın';
    const piksel = afinPiksel(afin.r, q),
      v = await form(`${afin.n.length + 1}. noktanın gerçek koordinatı`, [
        { ad: 'Nokta adı (ya da boş bırakıp Y, X)', bos: true },
        { ad: 'Y (sağa)', bos: true },
        { ad: 'X (yukarı)', bos: true },
        { ad: 'Sonra', secenek: ['Sonraki noktayı göster', 'Bitir ve hesapla'] },
      ]);
    if (!v) return;
    const p = v[0].trim() ? nokta(v[0].trim()) : [num_(v[1]), num_(v[2])];
    if (!v[0].trim() && (!v[1] || !v[2] || !isFinite(p[0] + p[1]))) throw 'Y ve X girin';
    afin.n.push([...piksel, p[0], p[1]]);
    if (v[3] == 'Bitir ve hesapla') {
      if (afin.n.length < 3) bildir('En az 3 nokta gerekir; devam edin');
      else await afinSonuc();
    }
  } catch (x) {
    bildir(x);
  }
};
komutEkle('Objeler', 'Çok noktalı oturtma', afinBaslat, 'Eğri', 'İşaret');
