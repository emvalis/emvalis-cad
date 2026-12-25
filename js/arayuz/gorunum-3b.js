// GR-01..03 önceki görünüm, adlı görünümler ve 3B bakış penceresi
const gorunumGecmisi = [{ ...view }];
let gorunumSayac = 0;
function gorunumNotAl() {
  const s = gorunumGecmisi.at(-1);
  if (s.y != view.y || s.x != view.x || s.k != view.k) gorunumGecmisi.push({ ...view });
  if (gorunumGecmisi.length > 50) gorunumGecmisi.shift();
}
// fare işlemi bittikten kısa süre sonra görünümü kaydet
for (const t of ['wheel', 'pointerup'])
  cv.addEventListener(t, () => {
    clearTimeout(gorunumSayac);
    gorunumSayac = setTimeout(gorunumNotAl, 400);
  });

function oncekiGorunum() {
  gorunumNotAl();
  if (gorunumGecmisi.length < 2) return bildir('Önceki görünüm yok.');
  gorunumGecmisi.pop();
  view = { ...gorunumGecmisi.at(-1) };
  draw();
}

async function gorunumler() {
  D.ayar ||= {};
  const liste = (D.ayar.gorunumler ||= {}),
    adlar = Object.keys(liste),
    v = await form('Adlı görünümler', [
      { ad: 'Kayıtlı görünüm', secenek: ['(yeni)', ...adlar] },
      { ad: 'İşlem', secenek: ['git', 'şimdiki görünümü kaydet', 'sil'] },
      { ad: 'Yeni görünüm adı', bos: true },
    ]);
  if (!v) return;
  const [secili, islem, yeni] = v,
    ad = secili == '(yeni)' ? yeni : secili;
  if (!ad || (islem != 'şimdiki görünümü kaydet' && !liste[ad])) return bildir('Bir görünüm seçin ya da ad yazın.');
  if (islem == 'sil') delete liste[ad];
  else if (islem == 'git') {
    gorunumNotAl();
    view = { ...liste[ad] };
    gorunumNotAl();
    draw();
  } else liste[ad] = { ...view };
}

// dik izdüşüm: a = düşey eksen çevresinde dönme, e = eğim (0 = tepeden); ekranda yukarı +
function izdusum([y, x, z], a, e) {
  const yr = y * Math.cos(a) - x * Math.sin(a),
    xr = y * Math.sin(a) + x * Math.cos(a);
  return [yr, xr * Math.cos(e) + z * Math.sin(e)];
}

function uc3B() {
  const l = geoNesneleri().flatMap((f) => {
    const g = f.geometry,
      cizgiler = g.type == 'Point' ? [[g.coordinates]] : g.type == 'LineString' ? [g.coordinates] : g.coordinates;
    return cizgiler.map((p) => ({ p, renk: layer(f.properties.tabaka).c }));
  });
  if (!l.length) return bildir('Gösterilecek obje yok.');
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (const c of l)
    for (const p of c.p)
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], p[i]);
        max[i] = Math.max(max[i], p[i]);
      }
  const orta = min.map((v, i) => (v + max[i]) / 2),
    boyut = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) || 1;
  let a = -0.6,
    e = 1,
    yakin = 1,
    abart = 1,
    son = null;
  const kutu = el('div', { id: 'uc3b' }),
    c = el('canvas'),
    kapat = el('button', { textContent: 'Kapat (Esc)' }),
    kot = el('input', { type: 'range', min: 1, max: 20, value: 1, title: 'Kot abartısı' }),
    ust = el('div');
  kutu.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#111';
  ust.style.cssText = 'position:absolute;top:8px;left:8px;display:flex;gap:8px;align-items:center;color:#eee';
  c.style.cssText = 'width:100%;height:100%;touch-action:none;cursor:grab';
  ust.append(kapat, 'Kot abartısı', kot, 'Sürükle: döndür, tekerlek: yakınlaştır');
  kutu.append(c, ust);
  document.body.append(kutu);
  const ciz = () => {
    c.width = c.clientWidth;
    c.height = c.clientHeight;
    const g = c.getContext('2d'),
      k = (Math.min(c.width, c.height) * 0.8 * yakin) / boyut;
    for (const cizgi of l) {
      g.strokeStyle = g.fillStyle = cizgi.renk;
      g.beginPath();
      cizgi.p.forEach((p, i) => {
        const [sx, sy] = izdusum([p[0] - orta[0], p[1] - orta[1], (p[2] - orta[2]) * abart], a, e);
        g[i ? 'lineTo' : 'moveTo'](c.width / 2 + sx * k, c.height / 2 - sy * k);
        if (cizgi.p.length == 1) g.fillRect(c.width / 2 + sx * k - 2, c.height / 2 - sy * k - 2, 4, 4);
      });
      g.stroke();
    }
  };
  const tus = (ev) => {
      ev.stopPropagation();
      if (ev.key == 'Escape') bitir();
    },
    bitir = () => {
      kutu.remove();
      removeEventListener('keydown', tus, true);
      removeEventListener('resize', ciz);
    };
  addEventListener('keydown', tus, true);
  addEventListener('resize', ciz);
  kapat.onclick = bitir;
  kot.oninput = () => {
    abart = +kot.value;
    ciz();
  };
  c.onpointerdown = (ev) => {
    son = [ev.clientX, ev.clientY];
    c.setPointerCapture(ev.pointerId);
  };
  c.onpointerup = () => (son = null);
  c.onpointermove = (ev) => {
    if (!son) return;
    a += (ev.clientX - son[0]) * 0.008;
    e = Math.min(Math.PI / 2, Math.max(0, e + (ev.clientY - son[1]) * -0.008));
    son = [ev.clientX, ev.clientY];
    ciz();
  };
  c.onwheel = (ev) => {
    ev.preventDefault();
    yakin *= ev.deltaY < 0 ? 1.15 : 1 / 1.15;
    ciz();
  };
  ciz();
}

komutEkle('Görünüm', 'Önceki görünüm', async () => oncekiGorunum(), 'Görünüm', 'Ekran');
komutEkle('Görünüm', 'Adlı görünümler', gorunumler, 'Görünüm', 'Ekran');
komutEkle('Görünüm', '3B bakış', async () => uc3B(), 'Görünüm', 'Ekran');
