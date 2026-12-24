// VM-02 resim nesnesi
// Nesne: { t:'R', layer, p:[[Y,X,Z]] (resmin merkezi), rid, w, yuk (m), rot(grad, saat yönünün tersine), saydam(opaklık %),
//   ayna (içerik çevrik), kirp:[x0,y0,x1,y1] (kaynak resmin görünen kısmı, 0..1, sol üstten) }
// Resim verisi D.resim[rid] içinde bir kez tutulur; geri alma kareleri ve kopyalar yalnız rid taşır.

// yalnız gömülü resim kabul edilir: dışarıdan gelen proje dosyası adres veya HTML sokamasın
const resimGecerli = (s) => typeof s == 'string' && /^data:image\/(png|jpeg|webp|gif|bmp);base64,[A-Za-z0-9+/]+=*$/.test(s);
const resimDepo = {},
  resimOnbellek = new Map();

// --- Geri al/yinele: veri depoda kalır, kareden sonra kullanılanlar geri bağlanır ---
function resimKullanilan(kaynak) {
  const out = {};
  for (const e of [...D.e, ...Object.values(D.blok || {}).flatMap((b) => b.ic)])
    if (e.t == 'R' && kaynak?.[e.rid]) out[e.rid] = kaynak[e.rid];
  return out;
}
KARE_EK.push({
  al: () => Object.assign(resimDepo, D.resim),
  kur: () => (D.resim = resimKullanilan(resimDepo)),
});

function resimKoseleri(e) {
  const a = ((e.rot || 0) * Math.PI) / 200,
    o = e.p[0];
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => {
    const u = (i * e.w) / 2,
      v = (j * e.yuk) / 2;
    return [o[0] + u * Math.cos(a) - v * Math.sin(a), o[1] + u * Math.sin(a) + v * Math.cos(a), o[2] || 0];
  });
}
// Proje dosyasından gelen bozuk değer tam resim sayılır (pafta SVG'sine de yalnız sayı girer)
function resimKirpim(e) {
  const k = e.kirp;
  return Array.isArray(k) && k.length == 4 && k.every(Number.isFinite) && k[0] >= 0 && k[1] >= 0 && k[2] <= 1 && k[3] <= 1 && k[0] < k[2] && k[1] < k[3]
    ? k
    : [0, 0, 1, 1];
}
// resmin kendi eksenleri: u sağa, v yukarı (m, merkeze göre)
function resimYerel(e, q) {
  const a = ((e.rot || 0) * Math.PI) / 200,
    y = q[0] - e.p[0][0],
    x = q[1] - e.p[0][1];
  return [y * Math.cos(a) + x * Math.sin(a), -y * Math.sin(a) + x * Math.cos(a)];
}
function resimDunya(e, u, v) {
  const a = ((e.rot || 0) * Math.PI) / 200,
    o = e.p[0];
  return [o[0] + u * Math.cos(a) - v * Math.sin(a), o[1] + u * Math.sin(a) + v * Math.cos(a), o[2] || 0];
}
const resimCerceve = (e) => ({ t: 'L', closed: true, layer: e.layer, renk: e.renk, p: resimKoseleri(e) });
function resimYukle(rid) {
  const veri = D.resim?.[rid];
  if (!resimGecerli(veri)) return null;
  let r = resimOnbellek.get(veri);
  if (!r) {
    r = new Image();
    r.onload = () => draw();
    r.src = veri;
    resimOnbellek.set(veri, r);
  }
  return r.complete && r.naturalWidth ? r : null;
}
function resimCiz(e) {
  const r = resimYukle(e.rid);
  if (!r) return;
  const w = e.w * view.k,
    h = e.yuk * view.k;
  g.save();
  g.globalAlpha = (e.saydam ?? 100) / 100;
  g.translate(...S(e.p[0]));
  g.rotate((-(e.rot || 0) * Math.PI) / 200);
  if (e.ayna) g.scale(1, -1);
  const [x0, y0, x1, y1] = resimKirpim(e),
    pw = r.naturalWidth,
    ph = r.naturalHeight;
  g.drawImage(r, x0 * pw, y0 * ph, (x1 - x0) * pw, (y1 - y0) * ph, -w / 2, -h / 2, w, h);
  g.restore();
}

// --- Seçim: başka obje yoksa resmin içine tıklamak onu seçer ---
// kenara denk gelmezse içine tıklayarak da seçilir
turKaydet('R', { icAlan: (e) => resimKoseleri(e) });
olay.dinle('bilgi', () => {
  const e = sel.size == 1 && [...sel][0];
  if (e && e.t == 'R') $('#info').textContent += `\nResim: ${e.w.toFixed(3)} x ${e.yuk.toFixed(3)} m\nAçı: ${(e.rot || 0).toFixed(3)} grad`;
});

// --- Ekleme: dosya seç, sonra alt kenarın iki ucunu ver (en/boy oranı korunur) ---
const RESIM_EN_BUYUK = 4096; // piksel; daha büyüğü küçültülür (bellek ve otomatik kayıt için)
async function resimOku(dosya) {
  if (!/^image\/(png|jpeg|webp|gif|bmp)$/.test(dosya.type)) throw 'PNG, JPG, WEBP, GIF veya BMP seçin';
  let veri = await new Promise((ok, hata) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => hata('Resim okunamadı');
    r.readAsDataURL(dosya);
  });
  const im = new Image();
  im.src = veri;
  await im.decode().catch(() => {
    throw 'Resim okunamadı';
  });
  const kpx = [im.naturalWidth, im.naturalHeight]; // özgün boyut (world file için)
  let pw = kpx[0],
    ph = kpx[1],
    kucultuldu = false;
  const k = RESIM_EN_BUYUK / Math.max(pw, ph);
  if (k < 1) {
    const c = document.createElement('canvas');
    pw = c.width = Math.max(1, Math.round(pw * k));
    ph = c.height = Math.max(1, Math.round(ph * k));
    c.getContext('2d').drawImage(im, 0, 0, pw, ph);
    veri = c.toDataURL(dosya.type == 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.92);
    kucultuldu = true;
  }
  return { veri, pw, ph, kpx, kucultuldu };
}
let resimParam = null;
function resimHazirla(r) {
  resimParam = r;
  setTool('RS');
}
async function resimBaslat() {
  const giris = document.createElement('input');
  giris.type = 'file';
  giris.accept = 'image/png,image/jpeg,image/webp,image/gif,image/bmp';
  giris.onchange = async () => {
    try {
      const r = await resimOku(giris.files[0]);
      resimHazirla(r);
      if (r.kucultuldu) bildir(`Resim büyük olduğu için ${r.pw} x ${r.ph} piksele küçültüldü.`);
    } catch (x) {
      bildir(x);
    }
  };
  giris.click();
}
TOOLS.RS = ['Resim', 'Resmin sol alt köşesini verin'];
ARAC.RS = (p) => {
  if (!resimParam) return;
  pts.push(p);
  if (pts.length == 1) {
    $('#hint').textContent = 'Sağ alt köşeyi verin (genişlik ve açı)';
    return draw();
  }
  const [a, b] = pts,
    w = dist(a, b),
    { veri, pw, ph, kpx } = resimParam;
  if (!w) {
    pts.pop();
    return;
  }
  const yuk = (w * ph) / pw,
    t = Math.atan2(b[1] - a[1], b[0] - a[0]),
    merkez = [(a[0] + b[0]) / 2 - (Math.sin(t) * yuk) / 2, (a[1] + b[1]) / 2 + (Math.cos(t) * yuk) / 2, a[2]],
    rid = yeniKimlik();
  mark();
  D.resim ||= {};
  D.resim[rid] = resimDepo[rid] = veri;
  add({ t: 'R', p: [merkez], rid, kpx, w, yuk, rot: (norm(t) * 200) / Math.PI, saydam: 100 });
  resimParam = null;
  setTool('sec');
};
komutEkle('Objeler', 'Resim', resimBaslat, 'Giriş', 'Çizim');

// --- Kırpma: veri değişmez, yalnız görünen dikdörtgen saklanır (geri alınabilir) ---
function resimSecili() {
  const e = sel.size == 1 && [...sel][0];
  if (!e || e.t != 'R') throw 'Önce tek bir resim seçin';
  if (layer(e.layer).kilit) throw 'Resmin tabakası kilitli';
  return e;
}
// iki köşe (resmin eksenlerine paralel dikdörtgen); resmin dışına taşan kısım sınıra çekilir
function resimKirp(e, a, b) {
  const sinir = (t, m) => Math.max(-m / 2, Math.min(m / 2, t)),
    [au, av] = resimYerel(e, a),
    [bu, bv] = resimYerel(e, b),
    u0 = sinir(Math.min(au, bu), e.w),
    u1 = sinir(Math.max(au, bu), e.w),
    v0 = sinir(Math.min(av, bv), e.yuk),
    v1 = sinir(Math.max(av, bv), e.yuk);
  if (u1 - u0 < 0.001 || v1 - v0 < 0.001) throw 'Kırpma alanı resmin üzerinde değil veya çok küçük';
  const [x0, y0, x1, y1] = resimKirpim(e),
    fx = (u) => x0 + (u / e.w + 0.5) * (x1 - x0),
    fy = (v) => y0 + (0.5 + ((e.ayna ? 1 : -1) * v) / e.yuk) * (y1 - y0),
    dikey = [fy(v0), fy(v1)].sort((m, n) => m - n),
    merkez = resimDunya(e, (u0 + u1) / 2, (v0 + v1) / 2);
  mark();
  e.kirp = [fx(u0), dikey[0], fx(u1), dikey[1]];
  e.p = [merkez];
  e.w = u1 - u0;
  e.yuk = v1 - v0;
  refresh();
}
function resimKirpKaldir() {
  const e = resimSecili();
  if (!e.kirp) throw 'Bu resim kırpılmamış';
  const { w, yuk, merkez } = resimTam(e);
  mark();
  delete e.kirp;
  e.p = [merkez];
  e.w = w;
  e.yuk = yuk;
  refresh();
}
let kirpHedef = null;
function resimKirpBaslat() {
  const e = resimSecili();
  setTool('RK');
  kirpHedef = e;
}
TOOLS.RK = ['Resim kırp', 'Kalacak alanın ilk köşesini verin'];
ARAC.RK = (p) => {
  if (!D.e.includes(kirpHedef)) return setTool('sec');
  pts.push(p);
  if (pts.length == 1) {
    $('#hint').textContent = 'Karşı köşeyi verin';
    return draw();
  }
  const [a, b] = pts;
  pts = [];
  resimKirp(kirpHedef, a, b);
  sel = new Set([kirpHedef]);
  setTool('sec');
  refresh();
};
komutEkle('Objeler', 'Resim kırp', async () => resimKirpBaslat(), 'Giriş', 'Çizim');
komutEkle('Objeler', 'Resim kırpmayı kaldır', async () => resimKirpKaldir(), 'Giriş', 'Çizim');

// --- Özellikler ---
turKaydet('R', {
  async ozellikler(e) {
    const s = form('Özellikler', [
      { ad: 'Tabaka', deger: e.layer, secenek: D.ly.map((l) => l.n) },
      { ad: 'Genişlik (m)', deger: f3(e.w) },
      { ad: 'Yükseklik (m)', deger: f3(e.yuk) },
      { ad: 'Açı (grad, saat yönünün tersine)', deger: e.rot || 0 },
      { ad: 'Opaklık (%)', deger: e.saydam ?? 100 },
      { ad: 'Merkez Y', deger: f3(e.p[0][0]) },
      { ad: 'Merkez X', deger: f3(e.p[0][1]) },
      { ad: 'Z', deger: f3(e.p[0][2] || 0) },
    ]);
    dlg.querySelector('button[value=ok]').textContent = 'Uygula';
    const v = await s;
    if (!v) return;
    const o = { ...structuredClone(e), layer: v[0], w: num_(v[1]), yuk: num_(v[2]), rot: num_(v[3]), saydam: num_(v[4]), p: [[num_(v[5]), num_(v[6]), num_(v[7])]] };
    if (!(o.w > 0 && o.yuk > 0)) throw 'Genişlik ve yükseklik sıfırdan büyük olmalı';
    if (!(o.saydam >= 5 && o.saydam <= 100)) throw 'Opaklık 5 ile 100 arasında olmalı';
    mark();
    ensure(o.layer);
    D.e[D.e.indexOf(e)] = o;
    sel = new Set([o]);
    refresh();
  },
});
