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

// gölgeli üçgen: ışık kuzeybatı üstten; n = üçgenin birim normali (abartılı kotla)
function golgeTonu([a, b, c], abart) {
  const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * abart],
    v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) * abart],
    n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
    boy = Math.hypot(...n) || 1,
    isaret = n[2] < 0 ? -1 : 1;
  return 0.25 + 0.75 * Math.max(0, (isaret * (-0.5 * n[0] + 0.5 * n[1] + 0.707 * n[2])) / boy);
}

function uc3B() {
  // geoNesneleri ile aynı süzme ve sıra: tıklanan çizginin asıl objesi bulunur
  const asil = blokDuz(D.e).filter((e) => layer(e.layer).v && e.t != 'TB' && e.t != 'R');
  const l = geoNesneleri().flatMap((f, no) => {
    const g = f.geometry,
      cizgiler = g.type == 'Point' ? [[g.coordinates]] : g.type == 'LineString' ? [g.coordinates] : g.coordinates;
    return cizgiler.map((p) => ({ p, renk: layer(f.properties.tabaka).c, tabaka: f.properties.tabaka, obje: asil[no] }));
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
    son = null,
    basili = null,
    secili = null,
    ekran = [];
  const kutu = el('div', { id: 'uc3b' }),
    c = el('canvas'),
    kapat = el('button', { textContent: 'Kapat (Esc)' }),
    kot = el('input', { type: 'range', min: 1, max: 20, value: 1, title: 'Kot abartısı' }),
    ust = el('div'),
    golge = el('input', { type: 'checkbox', checked: true }),
    bilgi = el('span');
  kutu.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#111';
  ust.style.cssText = 'flex-wrap:wrap;right:8px;position:absolute;top:8px;left:8px;display:flex;gap:8px;align-items:center;color:#eee';
  c.style.cssText = 'width:100%;height:100%;touch-action:none;cursor:grab';
  ust.append(kapat, 'Kot abartısı', kot, golge, 'Gölge', 'Sürükle: döndür, tıkla: seç, tekerlek: yakınlaştır', bilgi);
  kutu.append(c, ust);
  document.body.append(kutu);
  const ciz = () => {
    c.width = c.clientWidth;
    c.height = c.clientHeight;
    const g = c.getContext('2d'),
      k = (Math.min(c.width, c.height) * 0.8 * yakin) / boyut;
    const yansit = (p) => {
      const q = [p[0] - orta[0], p[1] - orta[1], (p[2] - orta[2]) * abart],
        [sx, sy] = izdusum(q, a, e),
        xr = q[0] * Math.sin(a) + q[1] * Math.cos(a);
      return [c.width / 2 + sx * k, c.height / 2 - sy * k, q[2] * Math.cos(e) - xr * Math.sin(e)];
    };
    ekran = l.map((cizgi) => {
      const q = cizgi.p.map(yansit);
      return { cizgi, q, yakinlik: q.reduce((t, p) => t + p[2], 0) / q.length };
    });
    // uzaktan yakına çizilir (ressam yöntemi)
    for (const { cizgi, q } of [...ekran].sort((m, n) => m.yakinlik - n.yakinlik)) {
      g.strokeStyle = g.fillStyle = cizgi.renk;
      g.lineWidth = 1;
      g.beginPath();
      q.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
      if (golge.checked && q.length == 4 && String(cizgi.p[0]) == String(cizgi.p[3])) {
        const t = golgeTonu(cizgi.p, abart);
        g.fillStyle = `rgb(${Math.round(190 * t)},${Math.round(170 * t)},${Math.round(130 * t)})`;
        g.fill();
      }
      if (cizgi == secili) {
        g.strokeStyle = g.fillStyle = '#ff0';
        g.lineWidth = 3;
      }
      g.stroke();
      if (q.length == 1) g.fillRect(q[0][0] - 2, q[0][1] - 2, 4, 4);
    }
  };
  // tıklanan yere 8 pikselden yakın en öndeki çizgi
  const sec = (mx, my) => {
    const aday = ekran.filter(({ q }) =>
      q.some((p, i) => {
        const s = q[i + 1] || p,
          dx = s[0] - p[0],
          dy = s[1] - p[1],
          t = Math.max(0, Math.min(1, ((mx - p[0]) * dx + (my - p[1]) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(p[0] + t * dx - mx, p[1] + t * dy - my) < 8;
      }),
    );
    secili = aday.sort((m, n) => n.yakinlik - m.yakinlik)[0]?.cizgi || null;
    bilgi.textContent = '';
    if (secili) {
      const z = secili.p.map((p) => p[2]);
      bilgi.textContent = `Tabaka: ${secili.tabaka}, kot: ${Math.min(...z).toFixed(3)} – ${Math.max(...z).toFixed(3)}`;
      if (D.e.includes(secili.obje)) {
        sel = new Set([secili.obje]);
        draw();
      }
    }
    ciz();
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
    son = basili = [ev.clientX, ev.clientY];
    c.setPointerCapture(ev.pointerId);
  };
  c.onpointerup = (ev) => {
    son = null;
    if (basili && Math.hypot(ev.clientX - basili[0], ev.clientY - basili[1]) < 4) sec(ev.offsetX, ev.offsetY);
  };
  golge.onchange = () => ciz();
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
