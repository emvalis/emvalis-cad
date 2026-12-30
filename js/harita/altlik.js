// Altlık harita, görüntü altlığı, parsel araçları
let alt = null,
  raster = null;
const tiles = {};
const altGorunum = { parlak: 100, gri: false, ust: [] }; // AH-01: altlık penceresinden ayarlanır
// [adres, kaynak yazısı, en büyük yakınlık]; liste js/harita/kaynaklar.js, WMS ve Google çalışırken eklenir
const KAYNAK = Object.fromEntries(KAYNAKLAR.map((k) => [k.id, [k.url, k.yazi, k.max, k.oku]]));
// GA-13: altlıkların çizim sırası (ilk yazılan altta), görünürlük (gizli) ve saydamlık Referanslar ağacından
let altlikSira = ['harita', 'goruntu'];
function altlikCiz() {
  for (const k of altlikSira) {
    const kaynak = k == 'harita' ? alt : raster;
    if (!kaynak || kaynak.gizli) continue;
    g.save();
    g.globalAlpha = (kaynak.saydam ?? 100) / 100;
    if (k == 'harita') g.filter = `brightness(${altGorunum.parlak}%) grayscale(${altGorunum.gri ? 1 : 0})`;
    if (k == 'harita') for (const src of [alt.src, ...altGorunum.ust]) karoCiz(src);
    else goruntuCiz();
    g.restore();
  }
  // kaynak yazısı, görüntü altlığı üstte olsa da okunur kalır
  if (alt && !alt.gizli) {
    // her açık katmanın kaynak yazısı ayrı satırda
    [alt.src, ...altGorunum.ust]
      .filter((id) => KAYNAK[id])
      .forEach((id, i) => {
        const y = H - 16 * (i + 1);
        g.fillStyle = '#fff';
        g.fillRect(0, y, g.measureText(KAYNAK[id][1]).width + 8, 16);
        g.fillStyle = '#000';
        g.fillText(KAYNAK[id][1], 4, y + 12);
      });
  }
}
function goruntuCiz() {
  if (raster) {
    const [A, Dd, B, E, C, F] = raster.w,
      o = S([C, F]),
      k = view.k;
    g.save();
    g.transform(A * k, -Dd * k, B * k, -E * k, ...o);
    g.drawImage(raster.img, -0.5, -0.5);
    g.restore();
  }
}
function karoCiz(src) {
  if (!alt || !KAYNAK[src]) return;
  const { P, dat } = alt,
    ll = (p) => datum(...P.geri(p[0], p[1]), 0, dat, 'ITRF');
  const c = [
    [0, 0],
    [W, 0],
    [0, H],
    [W, H],
  ].map((q) => ll(U(...q)));
  if (!c.flat().every(isFinite)) return;
  const z = Math.max(
      5,
      Math.min(
        KAYNAK[src][2] || 19,
        Math.round(Math.log2(156543 * Math.cos(c[0][0] * R) * view.k)),
      ),
    ),
    n = 2 ** z;
  const tx = (lon) => Math.floor(((lon + 180) / 360) * n),
    ty = (lat) => Math.floor(((1 - Math.asinh(Math.tan(lat * R)) / Math.PI) / 2) * n);
  const xs = c.map((q) => tx(q[1])),
    ys = c.map((q) => ty(q[0])),
    x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  if ((x1 - x0 + 1) * (y1 - y0 + 1) > 150) return;
  const kose = (x, y) =>
    S(
      P.ileri(
        ...datum(
          Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) / R,
          (x / n) * 360 - 180,
          0,
          'ITRF',
          dat,
        ),
      ),
    );
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++) {
      const u = KAYNAK[src][0].replace('{z}', z).replace('{x}', x).replace('{y}', y).replace('{bbox}', () => wmsKutu(x, y, z));
      let t = tiles[u];
      if (!t) {
        t = tiles[u] = new Image();
        t.onload = () => draw();
        t.onerror = () => {
          if (alt && !alt.hata && src == alt.src) {
            alt.hata = 1;
            bildir(
              'Harita karoları yüklenemedi. İnterneti kontrol edin, dosyayı web adresinden açın veya başka altlık seçin.',
            );
          }
        };
        t.referrerPolicy = 'strict-origin-when-cross-origin';
        const oku = KAYNAK[src][3];
        if (oku) oku(z, x, y).then((a) => a && (t.src = a), () => t.onerror());
        else t.src = u;
      }
      if (!t.complete || !t.naturalWidth) continue;
      const a = kose(x, y),
        b = kose(x + 1, y),
        d = kose(x, y + 1);
      g.save();
      g.transform(
        (b[0] - a[0]) / 256,
        (b[1] - a[1]) / 256,
        (d[0] - a[0]) / 256,
        (d[1] - a[1]) / 256,
        ...a,
      );
      g.drawImage(t, 0, 0, 256.6, 256.6);
      g.restore();
    }
}
async function altlikAc() {
  const v = await form('Altlık harita', [
    { ad: 'Tür', secenek: [...Object.keys(KAYNAK), 'kapalı'], deger: alt?.src || 'harita' },
    sistemAlani('Çizimin sistemi'),
  ]);
  if (!v) return;
  const tur = v[0];
  if (tur == 'kapalı') {
    alt = null;
    raster = null;
    draw();
    return;
  }
  const [d, m, w] = sistem(v[1]);
  alt = { src: tur, dat: d, P: tm(d, m, w) };
  if (view.x < 3e6) {
    const p = alt.P.ileri(39.93, m);
    view = { y: p[0], x: p[1], k: 0.5 };
  }
  draw();
}
const sec = document.createElement('input');
sec.type = 'file';
sec.multiple = true;
sec.accept = '.jpg,.jpeg,.png,.jgw,.pgw,.wld';
sec.onchange = async () => {
  const f = [...sec.files],
    im = f.find((x) => /\.(jpe?g|png)$/i.test(x.name)),
    wf = f.find((x) => /\.(jgw|pgw|wld)$/i.test(x.name));
  sec.value = '';
  if (!im || !wf) return bildir('Görüntüyü ve dünya dosyasını (.jgw, .pgw, .wld) birlikte seçin.');
  const w = (await wf.text()).trim().split(/\s+/).map(sayi);
  if (w.length != 6 || !w.every(isFinite)) return bildir('Dünya dosyası okunamadı.');
  const img = new Image();
  img.onload = () => {
    raster = { img, w };
    view = {
      y: w[4] + (w[0] * img.width) / 2,
      x: w[5] + (w[3] * img.height) / 2,
      k: (0.9 * W) / (Math.abs(w[0]) * img.width),
    };
    draw();
  };
  img.src = URL.createObjectURL(im);
};
const alanlar = () => {
  const a = [...sel].filter((e) => e.t == 'L' && e.closed);
  if (!a.length) throw 'Önce kapalı alan seçin';
  return a;
};
async function yazdir() {
  const a = alanlar();
  mark();
  ensure('OLCU');
  for (const e of a) {
    verts(e)
      .slice(1)
      .forEach((q, i) => {
        const p = e.p[i];
        D.e.push({ t: 'T', layer: 'OLCU', p: [lerp(p, q, 0.5)], text: dist(p, q).toFixed(2) });
      });
    const m = [0, 1, 2].map((j) => e.p.reduce((s, p) => s + p[j], 0) / e.p.length);
    D.e.push({ t: 'T', layer: 'OLCU', p: [m], text: netAlan(e).toFixed(2) + ' m²' });
  }
  refresh();
}
async function koseNo() {
  const a = alanlar(),
    v = await form('Köşelere nokta üret', ['Başlangıç numarası']);
  if (!v) return;
  let n = Math.round(num_(v[0]));
  mark();
  for (const e of a)
    for (const p of halkalar(e).flat()) {
      if (D.e.some((o) => o.t == 'P' && dist(o.p[0], p) < 0.001)) continue;
      while (D.e.some((o) => o.t == 'P' && o.name == String(n))) n++;
      D.e.push({ t: 'P', layer: e.layer, name: String(n++), p: [[...p].slice(0, 3)] });
    }
  num = n;
  refresh();
}
async function rapor() {
  const a = alanlar();
  down(
    'alan-raporu.txt',
    a
      .map(
        (e, i) =>
          `Alan ${i + 1} (${e.layer}): ${netAlan(e).toFixed(2)} m²\r\n` +
          verts(e)
            .slice(1)
            .map((q, j) => {
              const p = e.p[j];
              return `  ${j + 1}\tY ${f3(p[0])}\tX ${f3(p[1])}\tKenar ${dist(p, q).toFixed(2)} m\tSemt ${semt(p, q).toFixed(4)}`;
            })
            .join('\r\n'),
      )
      .join('\r\n\r\n'),
  );
}
const bar3 = document.createElement('div');
bar3.id = 'parsel';
$('main').before(bar3);
for (const [n, f] of [
  ['Altlık harita', altlikAc],
  ['Görüntü altlığı', async () => sec.click()],
  ['Kenar ve alan yaz', yazdir],
  ['Köşe noktası üret', koseNo],
  ['Alan raporu', rapor],
]) {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick = () => f().catch((e) => bildir(e));
  bar3.append(b);
}
