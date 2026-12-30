const $ = (s) => document.querySelector(s),
  cv = $('#cv'),
  g = cv.getContext('2d');
let D = { ly: [{ n: '0', c: '#ffffff', v: true }], e: [] },
  cur = '0',
  tool = 'sec',
  pts = [],
  sel = new Set(),
  view = { y: 0, x: 0, k: 5 },
  mouse = null,
  snap = true,
  hist = [],
  redo = [],
  pan = null,
  num = 1,
  W,
  H;
// Nokta görünümü (bu tarayıcıda saklanır)
const NG = { ad: true, kot: false, kod: false, acik: false, boy: 12, dx: 5, dy: -4 };
try {
  Object.assign(NG, JSON.parse(localStorage.getItem('nokta')));
} catch {}
const TOOLS = {
  sec: ['Seç', 'Obje seçin (Shift: çoklu)'],
  kay: ['Kaydır', 'Sürükleyin'],
  P: ['Nokta', 'Nokta yerini tıklayın'],
  L: ['Çizgi', 'İki nokta verin (Ctrl+Z: ilk noktayı geri al)'],
  PL: ['Çoklu çizgi', 'Noktaları verin, Enter ile bitirin (Ctrl+Z: son nokta)'],
  PG: ['Alan', 'Köşeleri verin, Enter ile kapatın (Ctrl+Z: son köşe)'],
  C: ['Daire', 'Merkez, sonra yarıçap (nokta veya sayı)'],
  A: ['Yay', 'Başlangıç, ara nokta, bitiş'],
  T: ['Yazı', 'Yazı yerini tıklayın'],
  M: ['Ölç', 'İki nokta verin'],
  mv: ['Taşı', 'Baz noktası, sonra hedef'],
  cp: ['Kopyala', 'Baz noktası, sonra hedef'],
  ro: ['Döndür', 'Dönme merkezini verin'],
  sc: ['Ölçekle', 'Ölçek merkezini verin'],
  mr: ['Aynala', 'Ayna ekseninin iki noktasını verin'],
  OF: ['Paralel', 'Objeyi, sonra tarafını tıklayın'],
  TR: ['Buda', 'Çizginin silinecek parçasını tıklayın'],
  EX: ['Uzat', 'Çizginin uzatılacak ucuna tıklayın'],
  IF: ['İfraz', 'Kapalı alanın, ayrımın başlayacağı kenarını tıklayın'],
};
for (const [k, v] of Object.entries(TOOLS)) {
  const b = document.createElement('button');
  b.textContent = v[0];
  b.dataset.t = k;
  b.onclick = () => setTool(k);
  $('#tools').append(b);
}
for (const [n, f] of [
  ['Sil', del],
  ['Geri al', () => step(hist, redo)],
  ['Yinele', () => step(redo, hist)],
  ['Tümünü göster', fit],
  ['Yakalama: açık', null],
]) {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick =
    f ||
    (() => {
      snap = !snap;
      b.textContent = 'Yakalama: ' + (snap ? 'açık' : 'kapalı');
    });
  $('#tools').append(b);
}
let od = 0,
  ot = null;
let odSoruldu = false;
function setTool(t) {
  // seçim isteyen araçlar: hata vermek yerine önce seçtir
  if (['mv', 'cp', 'ro', 'sc', 'mr', 'RD', 'RO', 'MK', 'CK'].includes(t) && !sel.size) {
    setTool('sec');
    olay.yay('secim-gerekli', t);
    draw();
    return;
  }
  olay.yay('arac-istendi', t);
  if (t == 'OF' && !odSoruldu) {
    sor('Paralel mesafesi (m)', od || 5).then((v) => {
      const d = Math.abs(parseFloat((v || '').replace(',', '.')));
      if (!d) return;
      od = d;
      odSoruldu = true;
      setTool('OF');
      odSoruldu = false;
    });
    draw();
    return;
  }
  ot = null;
  tool = t;
  pts = [];
  document
    .querySelectorAll('[data-t]')
    .forEach((b) => {
      // GA-08: ▾ listesindeki bir seçenek etkinse ana düğme vurgulanır
      const acik = b.dataset.t == t || b.secenekler?.some((x) => x.dataset.t == t);
      b.className = acik ? 'on' : '';
    });
  $('#hint').textContent = TOOLS[t][1];
  draw();
}
const S = (p) => [(p[0] - view.y) * view.k + W / 2, H / 2 - (p[1] - view.x) * view.k];
let dokunmaPay = 1; // dokunmatikte tıklama toleransı büyür (js/arayuz/dokunma.js)
const U = (a, b) => [view.y + (a - W / 2) / view.k, view.x + (H / 2 - b) / view.k, 0];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const semt = (a, b) => ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 200) / Math.PI + 400) % 400;
const TAU = 2 * Math.PI,
  norm = (a) => ((a % TAU) + TAU) % TAU;
const layer = (n) => D.ly.find((l) => l.n == n) || D.ly[0];
function mark() {
  indeksKirlet();
  hist.push(kareAl());
  if (hist.length > 100) hist.shift();
  redo = [];
  olay.yay('isaretlendi');
}
// çoklu çizgide yay tek adımda geri alınır: dizi => [[önceki boy, sonraki boy]]
const yayAdim = new WeakMap();
function step(from, to) {
  // çizim sürerken "geri al" önce son verilen noktayı alır
  if (from === hist && pts.length && ['L', 'PL', 'PG', 'SCI', 'SCK', 'CIT', 'LD', 'LDK'].includes(tool)) {
    const a = yayAdim.get(pts);
    pts.length = a?.at(-1)?.[1] == pts.length ? a.pop()[0] : pts.length - 1;
    yayAra = null;
    draw();
    return;
  }
  if (!from.length) return;
  to.push(kareAl());
  kareKur(from.pop());
  sel.clear();
  pts = [];
  ot = null;
  refresh();
}
function add(o) {
  mark();
  layer(cur).v = true;
  D.e.push({ layer: cur, ...o });
  refresh();
}
// kilitli tabakadaki obje ve kilitli nokta değiştirilemez (seçimden sonra kilitlense de)
const kilitliObje = (e) => !!layer(e.layer).kilit || kilitliNokta(e);
function del() {
  if (!sel.size) return;
  const kalan = [...sel].filter(kilitliObje);
  if (kalan.length < sel.size) {
    mark();
    D.e = D.e.filter((e) => !sel.has(e) || kilitliObje(e));
  }
  sel.clear();
  refresh();
  kilitUyar(kalan.length);
}
function refresh() {
  yukselt(D);
  indeksKirlet();
  for (const e of D.e) {
    const m = e.t == 'P' && /^P?(\d{1,9})$/.exec(e.name);
    if (m) num = Math.max(num, +m[1] + 1);
  }
  layers();
  draw();
  kaydet();
  olay.yay('degisti');
}
function layers() {
  olay.yay('tabakalar-once');
  if (!D.ly.some((l) => l.n == cur)) cur = D.ly[0].n;
  const box = $('#layers');
  box.textContent = '';
  for (const l of D.ly) {
    const d = document.createElement('div');
    d.className = 'ly' + (l.n == cur ? ' on' : '');
    const v = document.createElement('input');
    v.type = 'checkbox';
    v.checked = l.v;
    v.onchange = () => {
      mark();
      l.v = v.checked;
      sel.clear();
      refresh();
    };
    const c = document.createElement('input');
    c.type = 'color';
    c.value = l.c;
    c.onchange = () => {
      mark();
      l.c = c.value;
      refresh();
    };
    const s = document.createElement('span');
    s.textContent = l.n;
    s.onclick = () => {
      cur = l.n;
      layers();
    };
    d.append(v, c, s);
    box.append(d);
  }
  olay.yay('tabakalar');
}
function ensure(n) {
  if (!D.ly.some((l) => l.n == n)) D.ly.push({ n, c: '#ffd34d', v: true });
}
function path(e) {
  if (TUR[e.t]?.path) return TUR[e.t].path(e);
  g.beginPath();
  if (e.t == 'R') {
    resimKoseleri(e).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
    g.closePath();
  } else if (e.t == 'TB') {
    for (const o of tabloObjeleri(e)) if (o.t == 'L') o.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
  } else if (e.olcu) {
    for (const o of olcuObjeleri(e)) if (o.t == 'L') o.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
  } else if (e.t == 'L') {
    e.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
    if (e.closed) g.closePath();
    for (const h of e.delik || []) {
      h.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
      g.closePath();
    }
  } else if (e.t == 'C') g.arc(...S(e.p[0]), e.r * view.k, 0, TAU);
  else if (e.t == 'A') g.arc(...S(e.p[0]), e.r * view.k, -e.a0, -e.a1, true);
}
function disarida(e) {
  if (e.gizli) return true; // GA-13: Referanslar ağacından kapatılan resim
  if (e.t == 'T') return false;
  if (TUR[e.t]?.disarida) return TUR[e.t].disarida(e);
  const r = (e.r || 0) * view.k + 60;
  let a = 1,
    b = 1,
    c = 1,
    d = 1;
  for (const p of e.t == 'TB' ? tabloKoseleri(e) : e.t == 'R' ? resimKoseleri(e) : e.p) {
    const [x, y] = S(p);
    if (x >= -r) a = 0;
    if (x <= W + r) b = 0;
    if (y >= -r) c = 0;
    if (y <= H + r) d = 0;
    if (!(a || b || c || d)) return false;
  }
  return !!(a || b || c || d);
}
// Ada/parsel etiketi ve yeri (alan ağırlık merkezi); ekran, DXF ve pafta ortak kullanır
function etiket(e) {
  if (e.t != 'L' || !e.closed || !e.oz?.parsel) return null;
  const o = e.p[0];
  let A = 0,
    y = 0,
    x = 0;
  e.p.forEach((a, i) => {
    const b = e.p[(i + 1) % e.p.length],
      c = (a[0] - o[0]) * (b[1] - o[1]) - (b[0] - o[0]) * (a[1] - o[1]);
    A += c;
    y += (a[0] + b[0] - 2 * o[0]) * c;
    x += (a[1] + b[1] - 2 * o[1]) * c;
  });
  if (!A) return null;
  return {
    text: [e.oz.ada, e.oz.parsel].filter(Boolean).join('/'),
    p: [o[0] + y / (3 * A), o[1] + x / (3 * A), o[2] || 0],
  };
}
// çizim kare başına bir kez yapılır; arayüz güncellemeleri beklemez
let cizimBekliyor = false;
function draw() {
  olay.yay('cizim-istendi');
  if (cizimBekliyor) return;
  cizimBekliyor = true;
  requestAnimationFrame(() => {
    cizimBekliyor = false;
    ciz();
  });
}
function ciz() {
  if (!W) return;
  olay.yay('cizilecek');
  g.clearRect(0, 0, W, H);
  g.font = '12px sans-serif';
  if (typeof altlikCiz == 'function') altlikCiz();
  olay.yay('altlik-cizildi');
  for (const e of D.e) if (e.t == 'R' && layer(e.layer).v && !disarida(e)) resimCiz(e);
  // büyük çizimde üst üste binecek nokta yazıları atlanır: ekranın her gözünde bir nokta yazılır (PF)
  const yazili = D.e.length > 5000 ? new Set() : null;
  const isaretler = new Map();
  // renk uyarlaması kare boyunca her renk için bir kez hesaplanır
  const uyarli = new Map(),
    renkAl = (c) => uyarli.get(c) || (uyarli.set(c, renk(c)), uyarli.get(c));
  for (const e of D.e) {
    const l = layer(e.layer);
    if (!l.v || disarida(e)) continue;
    g.globalAlpha = (l.saydam ?? 100) / 100; // referans tabakasının saydamlığı
    g.strokeStyle = g.fillStyle = sel.has(e)
      ? '#ff2fc0'
      : typeof renk == 'function'
        ? renkAl(e.renk || l.c)
        : e.renk || l.c;
    g.lineWidth = (e.kal || l.kal || 1) + (sel.has(e) ? 1.5 : 0) + (typeof GOR == 'object' && GOR.kalin ? 1.5 : 0);
    g.setLineDash((typeof DASH == 'object' && e.t != 'P' && DASH[e.tip || l.tip]) || []);
    if (e.t == 'P') {
      const [a, b] = S(e.p[0]);
      // büyük çizimde artı işaretleri biçimine göre biriktirilip döngüden sonra bir kerede çizilir
      let yol = g;
      if (yazili) {
        const bicim = `${g.strokeStyle}|${g.lineWidth}|${g.globalAlpha}`;
        yol = isaretler.get(bicim);
        if (!yol) isaretler.set(bicim, (yol = new Path2D()));
      } else g.beginPath();
      yol.moveTo(a - 4, b);
      yol.lineTo(a + 4, b);
      yol.moveTo(a, b - 4);
      yol.lineTo(a, b + 4);
      if (!yazili) g.stroke();
      if (e.kilit) {
        g.beginPath();
        g.arc(a, b, 6, 0, TAU);
        g.stroke();
      }
      const goz = yazili && `${Math.floor(a / 64)},${Math.floor(b / (NG.boy * 3))}`;
      if (!goz || sel.has(e) || !yazili.has(goz)) {
        yazili?.add(goz);
        g.save();
        g.font = NG.boy + 'px sans-serif';
        [NG.ad && e.name, NG.kot && (e.p[0][2] || 0).toFixed(2), NG.kod && e.kod, NG.acik && e.acik]
          .filter(Boolean)
          .forEach((t, i) => g.fillText(t, a + NG.dx, b + NG.dy + i * NG.boy));
        g.restore();
      }
      if (e.sem && typeof SEM == 'object') {
        g.save();
        g.translate(a, b);
        g.lineWidth = 1;
        g.stroke(new Path2D(SEM[e.sem]));
        g.restore();
      }
    } else if (e.t == 'R') {
      if (sel.has(e)) {
        path(e);
        g.stroke();
      }
    } else if (e.t == 'TB') tabloCiz(e);
    else if (e.t == 'T') {
      g.save();
      g.translate(...S(e.p[0]));
      g.rotate((-(e.rot || 0) * Math.PI) / 200);
      const boy = e.h ? e.h * view.k : 12;
      g.font = boy + 'px ' + (e.font ? `"${e.font.replace('sans-serif', 'Arial')}", sans-serif` : 'sans-serif');
      g.textAlign = { orta: 'center', sağ: 'right' }[e.hiza] || 'left';
      g.scale(e.gen || 1, 1);
      e.text.split('\n').forEach((t, i) => g.fillText(t, 0, i * boy * 1.4));
      g.restore();
    } else {
      path(e);
      // GA-11: alan sınırı gizliyken seçili alan yine çizilir
      const gor = typeof GOR == 'object' ? GOR : null;
      if (!gor || gor.sinir || !e.closed || sel.has(e)) g.stroke();
      if (gor?.cizgiKotu && e.t == 'L') cizgiKotuCiz(e);
      if (e.olcu)
        for (const o of olcuObjeleri(e))
          if (o.t == 'T') yaziCiz(o);
      if (e.tarama && gor?.tarama !== false) taramaCiz(e);
      // lider.js henüz yüklenmeden de çizim yapılabilir
      for (const o of typeof liderObjeleri == 'function' ? liderObjeleri(e) : []) {
        if (o.t == 'L') {
          path(o);
          g.stroke();
        } else {
          g.save();
          g.font = o.h * view.k + 'px sans-serif';
          g.textAlign = o.hiza ? 'right' : 'left';
          const [a, b] = S(o.p[0]);
          o.text.split('\n').forEach((t, i) => g.fillText(t, a, b + i * o.h * view.k * 1.4));
          g.restore();
        }
      }
      const et = etiket(e);
      if (et && gor?.alanAdi !== false) {
        g.save();
        g.textAlign = 'center';
        g.font = '12px sans-serif';
        g.fillText(et.text, ...S(et.p));
        g.restore();
      }
    }
  }
  g.setLineDash([]);
  for (const [bicim, yol] of isaretler) {
    const [c, kalin, saydam] = bicim.split('|');
    g.strokeStyle = c;
    g.lineWidth = +kalin;
    g.globalAlpha = +saydam;
    g.stroke(yol);
  }
  g.globalAlpha = 1;
  g.lineWidth = 1;
  if (mouse && pts.length) {
    g.strokeStyle = '#7ee0c0';
    g.setLineDash([5, 4]);
    g.beginPath();
    const yay = yayAra?.liste === pts && yayAra.n == pts.length;
    [...pts, ...(yay ? yayNoktalari(pts.at(-1), yayAra.p, mouse).slice(1) : [mouse])].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
    if (tool == 'PG') g.closePath();
    g.stroke();
    g.setLineDash([]);
    if (['L', 'PL', 'PG'].includes(tool)) {
      const u = pts.at(-1),
        [a, b] = S(mouse);
      let t = `${dist(u, mouse).toFixed(3)} m   ${semt(u, mouse).toFixed(4)} g`;
      if (tool == 'PG' && pts.length > 1) t += `   ${area([...pts, mouse]).toFixed(2)} m²`;
      g.fillStyle = g.strokeStyle;
      g.fillText(t, a + 14, b - 12);
    }
  }
  if (mouse && mouse.s) {
    const [a, b] = S(mouse);
    g.strokeStyle = '#ffd34d';
    g.strokeRect(a - 6, b - 6, 12, 12);
  }
  info();
  olay.yay('cizildi');
}
const halkalar = (e) => [e.p, ...(e.delik || [])];
const netAlan = (e) => (e.delik || []).reduce((s, h) => s - area(h), area(e.p));
function halkaIcinde(q, p) {
  let ic = false;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    if (a[1] > q[1] != b[1] > q[1] && q[0] < a[0] + ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1])) ic = !ic;
  });
  return ic;
}
// taşıma ve dönüşümler delikleri de götürür
function noktaDonustur(e, f) {
  e.p = e.p.map(f);
  if (e.delik) e.delik = e.delik.map((h) => h.map(f));
}
// DXF gibi delik bilmeyen biçimler için her halka ayrı kapalı çizgi
// halka: [grup, sıra] DXF'e XDATA olarak yazılır, geri okurken delikler yerine takılır
let halkaGrup = 0;
const halkaObjeleri = (e) => e.t == 'TB' ? tabloObjeleri(e) : e.t == 'R' ? [resimCerceve(e)] : e.olcu ? olcuObjeleri(e) : e.delik?.length
  ? (halkaGrup++,
    [
      { ...e, halka: [halkaGrup, 0] },
      ...e.delik.map((p, i) => ({ t: 'L', closed: true, layer: e.layer, renk: e.renk, kal: e.kal, tip: e.tip, p, halka: [halkaGrup, i + 1] })),
    ])
  : [e];
function area(p) {
  let s = 0;
  const o = p[0];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    s += (a[0] - o[0]) * (b[1] - o[1]) - (b[0] - o[0]) * (a[1] - o[1]);
  });
  return Math.abs(s / 2);
}
function info() {
  let t = D.e.length + ' obje, ' + sel.size + ' seçili';
  if (sel.size == 1) {
    const e = [...sel][0];
    if (e.olcu) t += '\nÖlçü: ' + dist(e.p[0], e.p[1]).toFixed(3) + ' m';
    else if (e.t == 'L') {
      const q = e.closed ? [...e.p, e.p[0]] : e.p;
      t +=
        '\nUzunluk: ' +
        q
          .slice(1)
          .reduce((s, p, i) => s + dist(q[i], p), 0)
          .toFixed(3) +
        ' m';
      if (e.closed) t += '\nAlan: ' + netAlan(e).toFixed(2) + ' m²' + (e.delik ? ' (net, ' + e.delik.length + ' delik)' : '');
      if (e.closed && e.p.length < 2000 && kendiniKesiyor(e.p))
        t += '\nUYARI: alan kendini kesiyor, değer yanlış';
    }
    if (e.t == 'P')
      t += `\n${e.name || ''}\nY: ${e.p[0][0].toFixed(3)}\nX: ${e.p[0][1].toFixed(3)}\nZ: ${e.p[0][2].toFixed(3)}`;
    if (e.r) t += '\nYarıçap: ' + e.r.toFixed(3) + ' m';
  }
  $('#info').textContent = t;
  olay.yay('bilgi');
}
// nokta ve yazı yakınlıktan, diğerleri çizgisinden seçilir
function objeVur(e, a, b) {
  if (e.t == 'P' || e.t == 'T') {
    const s = S(e.p[0]);
    return Math.hypot(s[0] - a, s[1] - b) < 9 * dokunmaPay;
  }
  path(e);
  g.lineWidth = 10 * dokunmaPay;
  return g.isPointInStroke(a * devicePixelRatio, b * devicePixelRatio);
}
function hit(a, b) {
  const secilebilir = (e) => layer(e.layer).v && !layer(e.layer).kilit && !e.gizli;
  for (let i = D.e.length - 1; i >= 0; i--) {
    const e = D.e[i],
      vur = TUR[e.t]?.vur || objeVur;
    if (secilebilir(e) && vur(e, a, b)) return e;
  }
  // hiçbir çizgiye denk gelmedi: içi tıklanabilen türler (tablo, resim)
  const q = U(a, b);
  for (const [t, { icAlan }] of Object.entries(TUR)) {
    const e = icAlan && D.e.findLast((e) => e.t == t && secilebilir(e) && halkaIcinde(q, icAlan(e)));
    if (e) return e;
  }
}
function arc3(a, b, c) {
  const bx = b[0] - a[0],
    by = b[1] - a[1],
    cx = c[0] - a[0],
    cy = c[1] - a[1],
    d = 2 * (bx * cy - by * cx);
  if (Math.abs(d) < 1e-9) return;
  const ux = (cy * (bx * bx + by * by) - by * (cx * cx + cy * cy)) / d,
    uy = (bx * (cx * cx + cy * cy) - cx * (bx * bx + by * by)) / d,
    o = [a[0] + ux, a[1] + uy, a[2] || 0],
    ang = (p) => norm(Math.atan2(p[1] - o[1], p[0] - o[0]));
  let a0 = ang(a),
    a1 = ang(c);
  if (d < 0) [a0, a1] = [a1, a0];
  return { t: 'A', p: [o], r: Math.hypot(ux, uy), a0, a1 };
}
// Her araç kendi tıklama ve bitirme (Enter) işini bu tablolara yazar
const ARAC = {},
  BITIR = {};
// yeni nesne çizen araçlar kilitli tabakada çalışmaz
const CIZEN = new Set(['P', 'L', 'PL', 'PG', 'C', 'A', 'T', 'AB', 'SP', 'SK', 'EL', 'EY', 'C2', 'C3', 'YM', 'RB', 'LD', 'LDK', 'TBL', 'DK']);
async function point(p) {
  p = [p[0], p[1], p[2] || 0];
  if (CIZEN.has(tool) && layer(cur).kilit) {
    $('#hint').textContent = `“${cur}” tabakası kilitli: çizim yapılamaz`;
    return;
  }
  if (['L', 'PL', 'PG'].includes(tool) && pts.length && dist(pts.at(-1), p) < 0.001) {
    $('#hint').textContent = 'Bu nokta öncekiyle aynı, alınmadı';
    return;
  }
  if (ARAC[tool]) return ARAC[tool](p);
  if (tool == 'P') {
    const n = await sor('Nokta adı', num);
    if (n === null) return;
    const ayni = n && D.e.some((e) => e.t == 'P' && e.name === n);
    add({ t: 'P', p: [p], name: n });
    $('#hint').textContent = ayni ? `Uyarı: “${n}” adlı başka nokta var (geri al: Ctrl+Z)` : TOOLS.P[1];
    if (+n) num = +n + 1;
    return;
  }
  if (tool == 'T') {
    const s = await sor('Yazı');
    if (s) add({ t: 'T', p: [p], text: s });
    return;
  }
  if (tool == 'sec' || tool == 'kay') return;
  pts.push(p);
  const n = pts.length;
  if (tool == 'L' && n == 2) {
    add({ t: 'L', p: pts });
    pts = [];
  }
  if (tool == 'C' && n == 2) {
    const r = dist(...pts);
    if (r) add({ t: 'C', p: [pts[0]], r });
    pts = [];
  }
  if (tool == 'A' && n == 3) {
    const a = arc3(...pts);
    if (a) add(a);
    pts = [];
  }
  if (['mv', 'cp', 'ro', 'sc', 'mr'].includes(tool)) {
    modify();
    draw();
    return;
  }
  if (tool == 'M' && n == 2) {
    bildir(
      `Yatay mesafe: ${dist(...pts).toFixed(3)} m\nSemt: ${semt(...pts).toFixed(4)} grad\ndY: ${(pts[1][0] - pts[0][0]).toFixed(3)}\ndX: ${(pts[1][1] - pts[0][1]).toFixed(3)}`,
    );
    pts = [];
  }
  draw();
}
// tek objenin dönüşümü; komutlar ve canlı önizleme ortak kullanır
function objeDonustur(n, f, k = 1, ang = (a) => a, flip = false) {
  noktaDonustur(n, f);
  // tarama açısı (derece) nesneyle birlikte döner ve aynalanır
  if (n.tarama) n.tarama = { ...n.tarama, aci: (ang((n.tarama.aci * Math.PI) / 180) * 180) / Math.PI };
  if (n.r) n.r *= k;
  if (n.t == 'T' || n.t == 'TB') {
    if (n.h) n.h *= k;
    if (n.t == 'TB' && n.en) n.en = n.en.map((v) => v * k);
    if (!flip) n.rot = (ang(((n.rot || 0) * Math.PI) / 200) * 200) / Math.PI;
  }
  if (n.t == 'A') {
    const a = norm(ang(n.a0)),
      b = norm(ang(n.a1));
    n.a0 = flip ? b : a;
    n.a1 = flip ? a : b;
  }
  if (n.t == 'E') {
    n.rx *= k;
    n.ry *= k;
    n.rot = (norm(ang(((n.rot || 0) * Math.PI) / 200)) * 200) / Math.PI;
    // aynalamada yayın yönü ters döner
    if (flip && elipsYayi(n)) [n.a0, n.a1] = [norm(-n.a1), norm(-n.a0)];
  }
  if (n.t == 'I') {
    n.sx = (n.sx ?? 1) * k;
    n.sy = (n.sy ?? 1) * k * (flip ? -1 : 1);
    n.rot = (norm(ang(((n.rot || 0) * Math.PI) / 200)) * 200) / Math.PI;
  }
  if (n.t == 'R') {
    n.w *= k;
    n.yuk *= k;
    n.rot = (norm(ang(((n.rot || 0) * Math.PI) / 200)) * 200) / Math.PI;
    if (flip) n.ayna = !n.ayna;
  }
}
function transform(f, k = 1, ang = (a) => a, flip = false, copy = false) {
  mark();
  const out = [];
  let atlanan = 0;
  for (const e of sel) {
    if (!copy && kilitliObje(e)) {
      atlanan++;
      continue;
    }
    const n = copy ? structuredClone(e) : e;
    if (copy) delete n.kilit;
    objeDonustur(n, f, k, ang, flip);
    out.push(n);
  }
  if (copy) {
    const ad = new Set(D.e.map((e) => e.name));
    for (const n of out)
      if (n.t == 'P' && n.name) {
        let i = 1,
          y = n.name;
        while (ad.has(y)) y = /^\d+$/.test(n.name) ? String(+n.name + i++) : n.name + '_' + i++;
        n.name = y;
        ad.add(y);
      }
    grupYenile(out);
    D.e.push(...out);
    sel = new Set(out);
  }
  pts = [];
  refresh();
  setTool('sec');
  kilitUyar(atlanan);
}
const ask = async (m, d) => parseFloat(((await sor(m, d)) || '').replace(',', '.'));
async function modify() {
  const [a, b] = pts;
  if ((tool == 'mv' || tool == 'cp') && b)
    transform(
      (p) => [p[0] + b[0] - a[0], p[1] + b[1] - a[1], p[2]],
      1,
      (x) => x,
      false,
      tool == 'cp',
    );
  else if (tool == 'ro') {
    const t = ((await ask('Dönme açısı (grad, saat yönünde)', 100)) * Math.PI) / 200;
    if (!isFinite(t)) {
      pts = [];
      return;
    }
    const c = Math.cos(t),
      n = Math.sin(t);
    transform(
      (p) => [
        a[0] + (p[0] - a[0]) * c + (p[1] - a[1]) * n,
        a[1] - (p[0] - a[0]) * n + (p[1] - a[1]) * c,
        p[2],
      ],
      1,
      (x) => x - t,
    );
  } else if (tool == 'sc') {
    const k = await ask('Ölçek katsayısı', 2);
    if (!(k > 0)) {
      pts = [];
      return;
    }
    transform((p) => [a[0] + (p[0] - a[0]) * k, a[1] + (p[1] - a[1]) * k, p[2]], k);
  } else if (tool == 'mr' && b && dist(a, b)) {
    const f = Math.atan2(b[1] - a[1], b[0] - a[0]),
      c = Math.cos(2 * f),
      n = Math.sin(2 * f);
    transform(
      (p) => [
        a[0] + (p[0] - a[0]) * c + (p[1] - a[1]) * n,
        a[1] + (p[0] - a[0]) * n - (p[1] - a[1]) * c,
        p[2],
      ],
      1,
      (x) => 2 * f - x,
      true,
    );
  }
}
const verts = (e) => (e.closed ? [...e.p, e.p[0]] : e.p);
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t).slice(0, 3);
function cross(a, b, e) {
  if (TUR[e.t]?.sinir) e = TUR[e.t].sinir(e);
  const out = [],
    dx = b[0] - a[0],
    dy = b[1] - a[1];
  if (e.delik) for (const h of e.delik) out.push(...cross(a, b, { t: 'L', closed: true, p: h }));
  if (e.t == 'L') {
    const q = verts(e);
    for (let i = 1; i < q.length; i++) {
      const c = q[i - 1],
        ex = q[i][0] - c[0],
        ey = q[i][1] - c[1],
        d = dx * ey - dy * ex;
      if (Math.abs(d) < 1e-12) continue;
      const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / d,
        u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / d;
      if (u > -1e-9 && u < 1 + 1e-9) out.push(t);
    }
  } else if (e.r) {
    const o = e.p[0],
      fx = a[0] - o[0],
      fy = a[1] - o[1],
      A = dx * dx + dy * dy,
      B = 2 * (fx * dx + fy * dy),
      Δ = B * B - 4 * A * (fx * fx + fy * fy - e.r * e.r);
    if (A && Δ >= 0)
      for (const s of [-1, 1]) {
        const t = (-B + s * Math.sqrt(Δ)) / (2 * A),
          g = Math.atan2(fy + t * dy, fx + t * dx);
        if (e.t == 'C' || norm(g - e.a0) <= norm(e.a1 - e.a0) + 1e-9) out.push(t);
      }
  }
  return out;
}
function near(q, p) {
  let best = { d: 1 / 0 };
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1],
      b = q[i],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = Math.max(
        0,
        Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)),
      ),
      d = dist(p, lerp(a, b, t));
    if (d < best.d)
      best = { d, i: i - 1, t, side: Math.sign(dx * (p[1] - a[1]) - dy * (p[0] - a[0])) };
  }
  return best;
}
function offset(e, p, taraf) {
  if (e.r) {
    const r = e.r + ((taraf ? taraf > 0 : dist(e.p[0], p) > e.r) ? od : -od);
    return r > 0 ? { ...structuredClone(e), r, grup: undefined } : null;
  }
  if (e.t == 'XL') {
    const [a, b] = e.p,
      yan = taraf || near(e.p, p).side || 1,
      [ux, uy] = sonsuzYon(e.p);
    return { ...structuredClone(e), p: [a, b].map((q) => [q[0] - uy * od * yan, q[1] + ux * od * yan, q[2]]), grup: undefined };
  }
  if (e.t != 'L') return null;
  const side = taraf || near(verts(e), p).side || 1,
    q = e.p.filter((v, i) => !i || dist(v, e.p[i - 1]) > 1e-9),
    n = q.length;
  if (n < 2) return null;
  const seg = [];
  for (let i = 0; i < (e.closed ? n : n - 1); i++) {
    const a = q[i],
      b = q[(i + 1) % n],
      l = dist(a, b) || 1,
      ox = (-(b[1] - a[1]) / l) * od * side,
      oy = ((b[0] - a[0]) / l) * od * side;
    seg.push([
      [a[0] + ox, a[1] + oy, a[2]],
      [b[0] + ox, b[1] + oy, b[2]],
    ]);
  }
  const join = (s, t) => {
    const [a, b] = s,
      [c, d] = t,
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      ex = d[0] - c[0],
      ey = d[1] - c[1],
      k = dx * ey - dy * ex;
    if (Math.abs(k) < 1e-9) return b;
    const u = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / k;
    return [a[0] + u * dx, a[1] + u * dy, b[2]];
  };
  const out = e.closed
    ? seg.map((s, i) => join(seg.at(i - 1), s))
    : [seg[0][0], ...seg.slice(1).map((s, i) => join(seg[i], s)), seg.at(-1)[1]];
  return { ...structuredClone(e), p: out, delik: undefined, grup: undefined };
}
function edit(a, b) {
  const p = U(a, b);
  if (tool == 'OF') {
    if (!ot) {
      ot = hit(a, b) || null;
      sel = new Set(ot ? [ot] : []);
    } else {
      const n = offset(ot, p);
      if (n) {
        mark();
        D.e.push(n);
        refresh();
      } else bildir('Bu objenin paraleli alınamadı.');
      ot = null;
      sel.clear();
    }
    draw();
    return;
  }
  const e = hit(a, b);
  if (!e || !(e.t == 'L' || e.t == 'SP' || e.t == 'E' || e.r)) {
    $('#hint').textContent = 'Bir çizgi, alan, yay veya daire tıklayın';
    return;
  }
  budaUzat(e, p);
}
function finish() {
  if (BITIR[tool]) return BITIR[tool]();
  // eksik ya da alansız köşeler atılmaz; kullanıcı devam eder veya Esc ile vazgeçer
  if (tool == 'PG' && pts.length && (pts.length < 3 || area(pts) < 1e-6)) {
    $('#hint').textContent = 'Alan için aynı doğru üzerinde olmayan en az 3 köşe gerekir (Esc: vazgeç)';
    return;
  }
  if ((tool == 'PL' && pts.length > 1) || (tool == 'PG' && pts.length > 2))
    add({ t: 'L', p: pts, closed: tool == 'PG' });
  if (tool == 'PG' && kendiniKesiyor(pts))
    bildir('Uyarı: alan kendini kesiyor, alan değeri yanlış olur.');
  pts = [];
  draw();
}
cv.onpointerdown = (v) => {
  const a = v.offsetX,
    b = v.offsetY;
  if (v.button == 1 || tool == 'kay') {
    pan = [a, b];
    cv.setPointerCapture(v.pointerId);
    return;
  }
  if (v.button == 2) {
    finish();
    return;
  }
  if (tool == 'IF') {
    const e = hit(a, b);
    if (e && e.t == 'L' && e.closed) ifrazSec(e, U(a, b)).catch((x) => bildir(x));
  } else if (['OF', 'TR', 'EX'].includes(tool)) edit(a, b);
  else if (tool == 'sec') {
    const e = hit(a, b);
    if (!v.shiftKey) sel.clear();
    if (e) {
      const cikar = sel.has(e);
      for (const x of grupUyeleri(e)) cikar ? sel.delete(x) : sel.add(x);
    }
    draw();
  } else point(snapped(a, b));
};
cv.onpointermove = (v) => {
  const a = v.offsetX,
    b = v.offsetY;
  if (pan) {
    view.y -= (a - pan[0]) / view.k;
    view.x += (b - pan[1]) / view.k;
    pan = [a, b];
  }
  mouse = snapped(a, b);
  $('#xy').textContent = 'Y: ' + mouse[0].toFixed(3) + '   X: ' + mouse[1].toFixed(3);
  draw();
};
cv.onpointerup = () => (pan = null);
cv.addEventListener('pointercancel', () => (pan = null));
cv.oncontextmenu = (v) => v.preventDefault();
cv.onwheel = (v) => {
  v.preventDefault();
  const p = U(v.offsetX, v.offsetY),
    f = v.deltaY < 0 ? 1.2 : 1 / 1.2;
  if (!v.deltaY || view.k * f > 1e5 || view.k * f < 1e-6) return;
  view.k *= f;
  view.y = p[0] + (view.y - p[0]) / f;
  view.x = p[1] + (view.x - p[1]) / f;
  draw();
};
// Enter, yazılan noktanın açtığı pencereyi de hemen onaylamasın
$('#in').addEventListener('keydown', (v) => v.key == 'Enter' && v.preventDefault());
$('#in').onkeydown = (v) => {
  if (v.key != 'Enter') return;
  let s = v.target.value.trim();
  v.target.value = '';
  if (!s) {
    finish();
    return;
  }
  const last = pts.at(-1);
  let p;
  // boş parça Number() ile 0 sayılır; eksik giriş koordinat üretmesin
  const sayi = (x) => (x.trim() ? Number(x) : NaN);
  if (s.includes('<')) {
    const parca = s.split('<'),
      [d, a] = parca.map(sayi);
    if (last && parca.length == 2 && isFinite(d + a))
      p = [
        last[0] + d * Math.sin((a * Math.PI) / 200),
        last[1] + d * Math.cos((a * Math.PI) / 200),
        last[2],
      ];
  } else {
    const rel = s[0] == '@',
      n = s
        .replace('@', '')
        .trim()
        .split(/\s*[,;]\s*|\s+/)
        .map(sayi);
    if (n.length <= 3 && n.every(isFinite)) {
      if (n.length == 1 && tool == 'C' && last && n[0] > 0) {
        add({ t: 'C', p: [last], r: n[0] });
        pts = [];
        return;
      }
      if (n.length > 1 && (!rel || last)) p = rel ? [last[0] + n[0], last[1] + n[1], (last[2] || 0) + (n[2] || 0)] : n;
    }
  }
  if (!p) {
    $('#hint').textContent = 'Giriş anlaşılamadı. Örnek: 500000,4420000';
    return;
  }
  if (!pts.length) {
    view.y = p[0];
    view.x = p[1];
  }
  point(p);
};
onkeydown = (v) => {
  if (document.querySelector('dialog[open]')) return;
  if (
    v.target.id == 'in' &&
    v.key != 'Escape' &&
    (v.target.value || !(v.key == 'Delete' || (v.ctrlKey && /^[zy]$/i.test(v.key))))
  )
    return;
  if (v.key == 'Escape') {
    sel.clear();
    setTool('sec');
  }
  if (v.key == 'Delete') del();
  if (v.key == 'Enter') finish();
  if (v.ctrlKey && v.key.toLowerCase() == 'z') {
    v.preventDefault();
    step(hist, redo);
  }
  if (v.ctrlKey && v.key.toLowerCase() == 'y') {
    v.preventDefault();
    step(redo, hist);
  }
};
let sigdirKare = 0;
// yumuşak geçiş; ayarlardan kapatılabilir
function fit() {
  cancelAnimationFrame(sigdirKare);
  const a = { ...view };
  sigdir();
  const b = { ...view };
  if (typeof ayar == 'undefined' || !ayar.animasyon || (a.k == b.k && a.y == b.y && a.x == b.x)) return;
  view = { ...a };
  const t0 = performance.now();
  const adim = (t) => {
    const u = Math.min(1, Math.max(0, (t - t0) / 280)),
      e = 1 - (1 - u) ** 3;
    view = { y: a.y + (b.y - a.y) * e, x: a.x + (b.x - a.x) * e, k: a.k * (b.k / a.k) ** e };
    draw();
    if (u < 1) sigdirKare = requestAnimationFrame(adim);
  };
  sigdirKare = requestAnimationFrame(adim);
}
for (const t of ['wheel', 'pointerdown']) cv.addEventListener(t, () => cancelAnimationFrame(sigdirKare));
function sigdir() {
  const q = [];
  for (const e of D.e.filter((e) => !layer(e.layer).don))
    for (const p of e.t == 'TB' ? tabloKoseleri(e) : e.t == 'R' ? resimKoseleri(e) : e.p) {
      const r = e.r || (e.t == 'E' ? Math.max(e.rx, e.ry) : 0);
      q.push([p[0] - r, p[1] - r], [p[0] + r, p[1] + r]);
    }
  if (!q.length) return;
  let a = 1 / 0,
    b = 1 / 0,
    c = -1 / 0,
    d = -1 / 0;
  for (const p of q) {
    a = Math.min(a, p[0]);
    b = Math.min(b, p[1]);
    c = Math.max(c, p[0]);
    d = Math.max(d, p[1]);
  }
  view = {
    y: (a + c) / 2,
    x: (b + d) / 2,
    k: 0.9 * Math.min(W / (c - a || 20), H / (d - b || 20)),
  };
  draw();
}
// CSV’de formül gibi başlayan hücre (ör. içe alınan nokta adı) Excel’de çalışmasın; sayılar değişmez
const csvGuvenli = (t) => t.replace(/(^\ufeff?|;|\n)("?)(?=[=@\t]|[+-](?![\d.,]+(?:[;"\r\n]|$)))/g, "$1$2'");
function down(name, text) {
  if (/\.csv$/i.test(name) && typeof text == 'string') text = csvGuvenli(text);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// kullanılmayan resim verisi dosyaya yazılmaz
$('#save').onclick = () => down('proje.emv', JSON.stringify(D.resim ? { ...D, resim: resimKullanilan(D.resim) } : D));
$('#ncn').onclick = () =>
  down(
    'noktalar.ncn',
    D.e
      .filter((e) => e.t == 'P')
      .map((e, i) =>
        [
          (e.name || i + 1).toString().replace(/\s+/g, '_'),
          ...e.p[0].map((n) => n.toFixed(3)),
          // kod varsa 5. sütun
          ...(e.kod ? [String(e.kod).replace(/[\s;]+/g, '_')] : []),
        ].join('\t'),
      )
      .join('\r\n'),
  );
const esc = (s) =>
  String(s).replace(
    /[^\x20-\x7e]/g,
    (c) => '\\U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'),
  );
// DXF tabaka / blok adında yasak karakterler “_” olur; iki ad çakışırsa numara eklenir
function dxfAd(n, adlar) {
  const temiz = (s) => String(s).replace(/[<>\/\\":;?*|=`\x00-\x1f]/g, '_');
  let t = temiz(n);
  if (t != n) {
    const sira = adlar.filter((a) => temiz(a) != a && temiz(a) == t).indexOf(n);
    if (adlar.includes(t)) t += '_' + (sira + 2);
    else if (sira > 0) t += '_' + (sira + 1);
  }
  return esc(t);
}
const dxfKatman = (n) => dxfAd(n, D.ly.map((l) => l.n));
const dxfBlokAdi = (n) => dxfAd(n, Object.keys(D.blok || {}));
const unesc = (s) =>
  s.replace(/\\U\+([0-9A-F]{4})/gi, (m, h) => String.fromCharCode(parseInt(h, 16)));
// Eşit aralıklı, aynı çember üzerindeki ardışık parçaları DXF yayına (bulge) çevirir.
// En az 4 eşit parça ve parça başına en çok 12,5° dönüş aranır. Yay yoksa null döner.
function bulgeBul(p, closed) {
  const q = closed ? [...p, p[0]] : p,
    out = [];
  let var_ = false,
    i = 0;
  while (i < q.length - 1) {
    let j = i,
      b = 0;
    const y = i + 4 < q.length && arc3(q[i], q[i + 1], q[i + 2]);
    if (y) {
      const o = y.p[0],
        aci = (k) => Math.atan2(q[k][1] - o[1], q[k][0] - o[0]),
        donus = (k) => norm(aci(k + 1) - aci(k) + Math.PI) - Math.PI,
        adim = donus(i);
      while (j + 1 < q.length && Math.abs(dist(q[j + 1], o) - y.r) < 1e-4 && Math.abs(donus(j) - adim) * y.r < 1e-4 && Math.abs(adim) * (j + 1 - i) <= Math.PI + 1e-6) j++;
      if (j - i >= 4 && Math.abs(adim) <= 0.22) b = Math.tan((adim * (j - i)) / 4);
    }
    out.push([q[i][0], q[i][1], b]);
    var_ ||= b != 0;
    i = b ? j : i + 1;
  }
  if (!closed) out.push([q.at(-1)[0], q.at(-1)[1], 0]);
  return var_ ? out : null;
}
// Resimli projede zip, diğerlerinde tek DXF dosyası iner
$('#dxf').onclick = () => {
  if (!resimliDxfVer()) down('cizim.dxf', surumluDxf(blokluDxfMetni(D.e)));
};
// Nesne listesini R12 DXF metnine çevirir (indirmez)
const dxfFont = (f = '') =>
  /mono|courier/i.test(f) ? 'cour.ttf' : /^serif|times/i.test(f) ? 'times.ttf' : 'arial.ttf';
function dxfMetni(liste) {
  const o = [],
    w = (...a) => o.push(...a),
    xyz = (p) => w(10, p[0], 20, p[1], 30, p[2] || 0),
    deg = (r) => (r * 180) / Math.PI;
  w(0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LTYPE', 70, 1 + Object.keys(DXF_TIP).length);
  for (const [ad, ...u] of [['CONTINUOUS'], ...Object.values(DXF_TIP)]) {
    w(0, 'LTYPE', 2, ad, 70, 0, 3, ad, 72, 65, 73, u.length);
    w(40, u.reduce((t, n) => t + Math.abs(n), 0));
    for (const n of u) w(49, n);
  }
  w(0, 'ENDTAB', 0, 'TABLE', 2, 'LAYER', 70, D.ly.length);
  for (const l of D.ly) w(0, 'LAYER', 2, dxfKatman(l.n), 70, (l.don ? 1 : 0) + (l.kilit ? 4 : 0), 62, aci(l.c), 6, DXF_TIP[l.tip]?.[0] || 'CONTINUOUS');
  w(0, 'ENDTAB');
  // yazı stilleri
  const stiller = Object.entries(D.ystil || {});
  if (stiller.length) {
    w(0, 'TABLE', 2, 'STYLE', 70, stiller.length);
    for (const [ad, s] of stiller)
      w(0, 'STYLE', 2, esc(ad), 70, 0, 40, 0, 41, s.gen || 1, 50, 0, 71, 0, 42, s.h || 1, 3, dxfFont(s.font));
    w(0, 'ENDTAB');
  }
  if (liste.some((e) => e.delik?.length)) w(0, 'TABLE', 2, 'APPID', 70, 1, 0, 'APPID', 2, 'EMVALIS', 70, 0, 0, 'ENDTAB');
  w(0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  // kendi DXF metni olan türlerden (elips, spline) burada yalnız tarama çizgileri yazılır
  for (const e of liste.flatMap((o) => (TUR[o.t]?.dxf ? taramaObjeleri(o) : [...halkaObjeleri(o), ...taramaObjeleri(o), ...liderObjeleri(o)]))) {
    const l = dxfKatman(e.layer),
      xd = e.halka ? [1001, 'EMVALIS', 1000, 'HALKA:' + e.halka.join(':')] : [];
    const z = e.p[0][2] || 0,
      // yaylı (2B) çoklu çizgi tek kot taşıyabilir
      yayli = e.t == 'L' && e.p.every((p) => Math.abs((p[2] || 0) - z) < 1e-4) && bulgeBul(e.p, e.closed);
    if (yayli) {
      w(0, 'POLYLINE', 8, l, ...stilKod(e), 66, 1);
      xyz([0, 0, z]);
      w(70, e.closed ? 1 : 0, ...xd);
      for (const [x, y, b] of yayli) {
        w(0, 'VERTEX', 8, l);
        xyz([x, y, z]);
        if (b) w(42, b);
      }
      w(0, 'SEQEND');
    } else if (e.t == 'SOLID') {
      w(0, 'SOLID', 8, l, ...stilKod(e));
      // DXF köşe sırası: 1, 2, 4, 3
      [0, 1, 3, 2].forEach((k, i) => w(10 + i, e.p[k][0], 20 + i, e.p[k][1], 30 + i, e.p[k][2] || 0));
    } else if (e.t == 'L') {
      w(0, 'POLYLINE', 8, l, ...stilKod(e), 66, 1, 70, e.closed ? 9 : 8, ...xd);
      for (const p of e.p) {
        w(0, 'VERTEX', 8, l);
        xyz(p);
        w(70, 32);
      }
      w(0, 'SEQEND');
    } else if (e.t == 'T') {
      const h = e.h || 1,
        a = ((e.rot || 0) * Math.PI) / 200,
        j = { orta: 1, sağ: 2 }[e.hiza] || 0;
      e.text.split('\n').forEach((t, i) => {
        const d = i * h * 1.4,
          p = [e.p[0][0] + d * Math.sin(a), e.p[0][1] - d * Math.cos(a), e.p[0][2]];
        w(0, 'TEXT', 8, l, ...stilKod(e), ...(D.ystil?.[e.stil] ? [7, esc(e.stil)] : []));
        xyz(p);
        w(40, h, 1, esc(t), 50, (e.rot || 0) * 0.9, 41, e.gen || 1);
        if (j) w(72, j, 11, p[0], 21, p[1], 31, p[2] || 0);
      });
    } else {
      w(0, { P: 'POINT', C: 'CIRCLE', A: 'ARC', T: 'TEXT' }[e.t], 8, l, ...stilKod(e));
      xyz(e.p[0]);
      if (e.r) w(40, e.r);
      if (e.t == 'A') w(50, deg(e.a0), 51, deg(e.a1));
      if (e.name) {
        w(0, 'TEXT', 8, l);
        xyz(e.p[0]);
        w(40, 1, 1, esc(e.name));
      }
    }
  }
  // etiket yazıları: kâğıtta 2,5 mm olacak yükseklik (proje ölçeğine göre)
  const eh = (2.5 * (D.ayar?.olcek || 1000)) / 1000;
  for (const e of liste) {
    const et = etiket(e);
    if (!et) continue;
    w(0, 'TEXT', 8, dxfKatman(e.layer));
    xyz(et.p);
    w(40, eh, 1, esc(et.text), 72, 1, 11, et.p[0], 21, et.p[1], 31, et.p[2]);
  }
  for (const e of liste) if (TUR[e.t]?.dxf) w(TUR[e.t].dxf(e));
  w(0, 'ENDSEC', 0, 'EOF');
  return o.join('\r\n');
}
function yaylar(p, closed) {
  const o = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      q = p[(i + 1) % p.length];
    o.push([a[0], a[1], a[2]]);
    if (!a.b || (!closed && i == p.length - 1)) continue;
    const th = 4 * Math.atan(a.b),
      dx = q[0] - a[0],
      dy = q[1] - a[1],
      h = 0.5 / Math.tan(th / 2),
      c = [(a[0] + q[0]) / 2 - dy * h, (a[1] + q[1]) / 2 + dx * h],
      r = Math.hypot(a[0] - c[0], a[1] - c[1]),
      a0 = Math.atan2(a[1] - c[1], a[0] - c[0]),
      n = Math.max(8, Math.ceil((Math.abs(th) * 90) / Math.PI - 1e-9));
    for (let j = 1; j < n; j++)
      o.push([
        c[0] + r * Math.cos(a0 + (th * j) / n),
        c[1] + r * Math.sin(a0 + (th * j) / n),
        a[2] + ((q[2] - a[2]) * j) / n,
      ]);
  }
  return o;
}
// AutoCAD renk dizini (1-255)
const hex = (l) => '#' + l.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
const ACI = ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ffffff', '#808080', '#c0c0c0'];
for (let i = 10; i < 250; i++) {
  const d = i % 10,
    v = [255, 189, 129, 104, 79][d >> 1],
    m = d & 1 ? Math.floor(v / 2) : 0,
    h = (Math.floor(i / 10) - 1) / 4;
  ACI.push(hex([5, 3, 1].map((n) => {
    const k = (n + h) % 6;
    return v - (v - m) * Math.max(0, Math.min(k, 4 - k, 1));
  })));
}
for (const v of [51, 80, 105, 130, 190, 255]) ACI.push(hex([v, v, v]));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const aci = (h) => {
  const a = rgb(h),
    d = ACI.map((x) => rgb(x).reduce((t, n, i) => t + (n - a[i]) ** 2, 0));
  return d.indexOf(Math.min(...d)) + 1;
};
const stilKod = (e) => [
  ...(e.renk ? [62, aci(e.renk)] : []),
  ...(e.tip ? [6, DXF_TIP[e.tip]?.[0] || 'CONTINUOUS'] : []),
];
const DXF_TIP = { kesik: ['KESIK', 1, -0.5], noktalı: ['NOKTALI', 0, -0.5] };
function renkler(r) {
  const m = {};
  let ic = false,
    n;
  for (let i = 0; i + 1 < r.length; i += 2) {
    const k = +r[i],
      v = r[i + 1].trim();
    if (k == 0) {
      ic = v == 'LAYER';
      n = null;
    } else if (ic && k == 2) n = unesc(v);
    else if (ic && k == 62 && n) m[n] = ACI[Math.abs(+v) - 1];
  }
  return m;
}
function cizgiTipleri(r) {
  const m = {};
  let ic = false,
    n;
  for (let i = 0; i + 1 < r.length; i += 2) {
    const k = +r[i],
      v = r[i + 1].trim();
    if (k == 0) {
      ic = v == 'LAYER';
      n = null;
    } else if (ic && k == 2) n = unesc(v);
    else if (ic && k == 6 && n) {
      const t = Object.keys(DXF_TIP).find((t) => DXF_TIP[t][0] == v.toUpperCase());
      if (t) m[n] = t;
    }
  }
  return m;
}
function adlar(bas) {
  const yeni = D.e.slice(bas),
    k = (p) => p.map((n) => (+n).toFixed(4)).join(),
    m = new Map(yeni.filter((e) => e.t == 'P' && !e.name).map((e) => [e.layer + k(e.p[0]), e])),
    sil = new Set();
  for (const e of yeni)
    if (e.t == 'T') {
      const p = m.get(e.layer + k(e.p[0]));
      if (p && !p.name) {
        p.name = e.text;
        sil.add(e);
      }
    }
  D.e = D.e.filter((e) => !sil.has(e));
}
function kendiniKesiyor(p) {
  const n = p.length,
    y = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i == 0 && j == n - 1) continue;
      const a = p[i],
        b = p[i + 1],
        c = p[j],
        d = p[(j + 1) % n];
      if (y(a, b, c) * y(a, b, d) < 0 && y(c, d, a) * y(c, d, b) < 0) return true;
    }
  return false;
}
function readNcn(t) {
  let skip = 0;
  for (const line of t.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const f = line.trim().split(/[\s;]+/),
      y = +f[1]?.replace(',', '.'),
      x = +f[2]?.replace(',', '.'),
      z = +(f[3] || '0').replace(',', '.'),
      // 4. sütun sayı değilse kot yok, o sütun koddur
      kod = isFinite(z) ? f.slice(4).join(' ') : f.slice(3).join(' ');
    if (isFinite(y + x))
      D.e.push({ t: 'P', layer: cur, name: f[0], p: [[y, x, z || 0]], ...(kod && { kod }) });
    else skip++;
  }
  return skip;
}
$('#open').onclick = () => $('#file').click();
$('#file').onchange = async (v) => {
  const f = v.target.files[0];
  if (!f) return;
  const buf = await f.arrayBuffer();
  let t;
  const dxfMi = /\.(dxf|dwg)$/i.test(f.name);
  if (/\.dwg$/i.test(f.name)) {
    try {
      t = await dwgMetni(buf);
    } catch (x) {
      bildir(x.message);
      v.target.value = '';
      return;
    }
  } else if (!/\.ncz$/i.test(f.name)) {
    try {
      t = new TextDecoder('utf-8', { fatal: true }).decode(buf);
    } catch {
      t = new TextDecoder('windows-1254').decode(buf);
    }
  }
  const before = JSON.stringify(D);
  try {
    mark();
    let skip = 0;
    if (/\.(emv|json)$/i.test(f.name)) {
      const n = JSON.parse(t);
      if (!n.ly?.length || !Array.isArray(n.e)) throw 0;
      if (n.surum > SURUM) {
        bildir('Bu proje programın daha yeni bir sürümüyle kaydedilmiş, açılmadı.');
        v.target.value = '';
        return;
      }
      D = n;
    } else skip = /\.ncz$/i.test(f.name) ? readNcz(buf) : dxfMi ? readDxf(t) : readNcn(t);
    sel.clear();
    refresh();
    fit();
    if (skip) {
      const atlananlar = /\.ncz$/i.test(f.name) ? nczAtlanan : dxfMi ? dxfAtlanan : {};
      const turler = Object.entries(atlananlar).map(([a, n]) => `${a}: ${n}`).join(', ');
      bildir(skip + ' satır veya obje okunamadı, atlandı.' + (turler && `\n${turler}`));
    }
  } catch (x) {
    D = JSON.parse(before);
    refresh();
    bildir(/NCZ/.test(x?.message) ? x.message : 'Dosya okunamadı. Biçimini kontrol edin.');
  }
  v.target.value = '';
};
$('#new').onclick = async () => {
  if (await onay('Çizim temizlensin mi?')) {
    mark();
    D = { ly: [{ n: '0', c: '#ffffff', v: true }], e: [] };
    sel.clear();
    num = 1;
    pts = [];
    refresh();
  }
};
$('#addly').onclick = async () => {
  const n = (await sor('Tabaka adı'))?.trim();
  if (n) {
    mark();
    ensure(n);
    cur = n;
    refresh();
  }
};
new ResizeObserver(() => {
  W = cv.clientWidth;
  H = cv.clientHeight;
  const o = devicePixelRatio;
  cv.width = W * o;
  cv.height = H * o;
  g.setTransform(o, 0, 0, o, 0, 0);
  draw();
}).observe(cv);
layers();
setTool('sec');
const kayitHazirSoz = kayitAc(); // açılış ekranı bekler
