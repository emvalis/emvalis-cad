// VM-02 resim koordinatlandırma: world file (.pgw/.jgw/.wld) veya ortak noktalarla benzerlik dönüşümü
// p[0] = Y (sağa değer), p[1] = X (yukarı değer)

// Resmi görünen ekrana ortalar (koordinatlandırınca ekran dışına gidebilir)
function resimGoster(e) {
  const k = resimKoseleri(e),
    boy = (i) => Math.max(...k.map((p) => p[i])) - Math.min(...k.map((p) => p[i]));
  view = { y: e.p[0][0], x: e.p[0][1], k: 0.8 * Math.min((W || 800) / boy(0), (H || 600) / boy(1)) };
}
function resimUygula(e, yeni) {
  mark();
  Object.assign(e, yeni);
  sel = new Set([e]);
  resimGoster(e);
  refresh();
}

// --- World file ---
// Satırlar A, D, B, E, C, F:  Y = A*sütun + B*satır + C,  X = D*sütun + E*satır + F
// (C, F sol üst pikselin merkezidir; sütun ve satır 0'dan başlar)
function worldOku(metin) {
  const s = String(metin)
    .split(/\r?\n/)
    .map((t) => t.trim().replace(',', '.'))
    .filter(Boolean)
    .map(Number);
  if (s.length != 6 || !s.every(Number.isFinite)) throw 'World file 6 satır sayı içermeli';
  return s;
}
// Resim eklenirken küçültülmüş olabilir; world file özgün piksel sayısına göredir
function resimPiksel(e) {
  if (Array.isArray(e.kpx) && e.kpx.every((v) => v > 0)) return e.kpx;
  const r = resimYukle(e.rid);
  if (!r) throw 'Resim henüz yüklenmedi, yeniden deneyin';
  if (Math.max(r.naturalWidth, r.naturalHeight) == RESIM_EN_BUYUK)
    throw 'Bu resmin özgün piksel boyutu bilinmiyor; resmi silip yeniden ekleyin';
  return [r.naturalWidth, r.naturalHeight];
}
function worldKonum(e, metin) {
  const [A, Dy, B, E, C, F] = worldOku(metin),
    [pw, ph] = resimPiksel(e),
    sutun = Math.hypot(A, Dy),
    satir = Math.hypot(B, E);
  if (!sutun || !satir) throw 'World file piksel boyutu sıfır';
  if (Math.abs(A * B + Dy * E) / (sutun * satir) > 1e-4) throw 'World file eğik (kayma içeren) dönüşüm istiyor; desteklenmiyor';
  const [x0, y0, x1, y1] = resimKirpim(e),
    i = ((x0 + x1) / 2) * pw - 0.5,
    j = ((y0 + y1) / 2) * ph - 0.5;
  return {
    p: [[A * i + B * j + C, Dy * i + E * j + F, e.p[0][2] || 0]],
    w: sutun * pw * (x1 - x0),
    yuk: satir * ph * (y1 - y0),
    rot: (norm(Math.atan2(Dy, A)) * 200) / Math.PI,
    ayna: B * Dy - A * E < 0,
  };
}
async function worldUygula(e, metin) {
  const y = worldKonum(e, metin);
  if (
    !(await onay(
      `World file uygulansın mı?\nMerkez: ${f3(y.p[0][0])}, ${f3(y.p[0][1])}\nBoyut: ${f3(y.w)} x ${f3(y.yuk)} m\nAçı: ${f3(y.rot)} grad`,
    ))
  )
    return;
  if (!D.e.includes(e)) return;
  resimUygula(e, y);
}
async function resimWorldFile() {
  const e = resimSecili(),
    giris = document.createElement('input');
  giris.type = 'file';
  giris.accept = '.pgw,.pngw,.jgw,.jpgw,.wld,.gfw,.gifw,.bpw,.bmpw,.wpw,.webpw';
  giris.onchange = async () => {
    try {
      await worldUygula(e, await giris.files[0].text());
    } catch (x) {
      bildir(x);
    }
  };
  giris.click();
}

// --- Ortak noktalar: kaynak (resim üzerinde) - hedef (gerçek koordinat) çiftleri ---
// En küçük karelerle benzerlik (ölçek, dönme, öteleme); resmin en/boy oranı bozulmaz
function benzerlik(ciftler) {
  const n = ciftler.length,
    ort = (i, j) => ciftler.reduce((t, c) => t + c[i][j], 0) / n,
    sy = ort(0, 0),
    sx = ort(0, 1),
    hy = ort(1, 0),
    hx = ort(1, 1);
  let a = 0,
    b = 0,
    payda = 0;
  for (const [s, h] of ciftler) {
    const u = s[0] - sy,
      v = s[1] - sx,
      U_ = h[0] - hy,
      V_ = h[1] - hx;
    a += u * U_ + v * V_;
    b += u * V_ - v * U_;
    payda += u * u + v * v;
  }
  if (payda < 1e-9) throw 'Kaynak noktalar üst üste; farklı noktalar verin';
  a /= payda;
  b /= payda;
  const olcek = Math.hypot(a, b);
  if (olcek < 1e-9) throw 'Hedef noktalar üst üste; farklı noktalar verin';
  const f = (p) => [hy + a * (p[0] - sy) - b * (p[1] - sx), hx + b * (p[0] - sy) + a * (p[1] - sx), p[2] || 0],
    artik = ciftler.map(([s, h]) => dist(f(s), h)),
    mo = n > 2 ? Math.sqrt(artik.reduce((t, v) => t + v * v, 0) / (2 * n - 4)) : null;
  return { f, olcek, aci: Math.atan2(b, a), artik, mo };
}
async function resimOturt(e, noktalar) {
  if (noktalar.length < 4 || noktalar.length % 2) throw 'En az 2 çift nokta verin; her kaynağın bir hedefi olmalı';
  const ciftler = [];
  for (let i = 0; i < noktalar.length; i += 2) ciftler.push([noktalar[i], noktalar[i + 1]]);
  const d = benzerlik(ciftler),
    hata =
      d.mo === null
        ? 'İki çiftle hata denetlenemez.'
        : d.artik.map((v, i) => `${i + 1}. nokta hatası: ${f3(v)} m`).join('\n') + `\nm0 = ${f3(d.mo)} m`;
  if (!(await onay(`Resim oturtulsun mu?\nÖlçek: ${d.olcek.toFixed(6)}\nDönme: ${f3((d.aci * 200) / Math.PI)} grad\n${hata}`)))
    return false;
  if (!D.e.includes(e)) return false;
  resimUygula(e, {
    p: [d.f(e.p[0])],
    w: e.w * d.olcek,
    yuk: e.yuk * d.olcek,
    rot: (norm(((e.rot || 0) * Math.PI) / 200 + d.aci) * 200) / Math.PI,
  });
  return true;
}
let oturtHedef = null;
const oturtIpucu = () =>
  `${Math.floor(pts.length / 2) + 1}. çift: ` +
  (pts.length % 2 ? 'hedef noktayı verin (tıklayın veya Y,X yazın)' : 'resim üzerindeki kaynak noktayı tıklayın') +
  (pts.length >= 4 && !(pts.length % 2) ? ', bitirmek için Enter' : '');
TOOLS.RG = ['Resim oturt', '1. çift: resim üzerindeki kaynak noktayı tıklayın'];
ARAC.RG = (p) => {
  if (!D.e.includes(oturtHedef)) return setTool('sec');
  pts.push(p);
  $('#hint').textContent = oturtIpucu();
  draw();
};
BITIR.RG = () => {
  if (!D.e.includes(oturtHedef)) return setTool('sec');
  const e = oturtHedef;
  return resimOturt(e, pts.slice())
    .then((tamam) => {
      if (tamam) setTool('sec');
    })
    .catch((x) => bildir(x));
};
function resimOturtBaslat() {
  const e = resimSecili();
  setTool('RG');
  oturtHedef = e;
}
komutEkle('Objeler', 'Resim world file', resimWorldFile, 'Giriş', 'Çizim');
komutEkle('Objeler', 'Resim oturt', async () => resimOturtBaslat(), 'Giriş', 'Çizim');
