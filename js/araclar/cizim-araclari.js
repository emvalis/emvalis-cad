// Ek CAD araçları
Object.assign(TOOLS, {
  DK: ['Dikdörtgen', 'Karşılıklı iki köşe verin'],
  OL: ['Ölçülendir', 'İki nokta, sonra ölçü hattının yeri'],
});
ARAC.DK = ARAC.OL = (p) => {
  pts.push([p[0], p[1], p[2] || 0]);
  const [a, b, c] = pts;
  if (tool == 'DK' && b) {
    add({ t: 'L', closed: true, p: [a, [b[0], a[1], a[2]], b, [a[0], b[1], a[2]]] });
    pts = [];
  }
  if (tool == 'OL' && c) {
    const l = dist(a, b);
    if (l && !olcuKilitli()) {
      const nx = -(b[1] - a[1]) / l,
        ny = (b[0] - a[0]) / l,
        h = (c[0] - a[0]) * nx + (c[1] - a[1]) * ny;
      const q = (v) => [v[0] + nx * h, v[1] + ny * h, 0];
      mark();
      ensure('OLCU');
      D.e.push({ t: 'L', layer: 'OLCU', p: [a, b, q(b), q(a)], olcu: true, ...olcuStilAlani() });
      refresh();
    }
    pts = [];
  }
  draw();
};
// pencereyle seçim: soldan sağa içinde kalanlar, sağdan sola değenler
let kutu = null;
const down_ = cv.onpointerdown,
  up_ = cv.onpointerup;
cv.onpointerdown = (v) => {
  if (tool == 'sec' && v.button == 0 && !hit(v.offsetX, v.offsetY)) {
    kutu = [v.offsetX, v.offsetY];
    cv.setPointerCapture(v.pointerId);
  }
  down_(v);
};
cv.onpointerup = (v) => {
  up_(v);
  if (!kutu) return;
  const [x, y] = kutu;
  kutu = null;
  if (Math.hypot(v.offsetX - x, v.offsetY - y) < 5) return;
  const x0 = Math.min(x, v.offsetX),
    x1 = Math.max(x, v.offsetX),
    y0 = Math.min(y, v.offsetY),
    y1 = Math.max(y, v.offsetY),
    tam = v.offsetX > x;
  // ekran dikdörtgeni dünya koordinatında dörtgen (bkz. secim.js)
  const alan = [U(x0, y0), U(x1, y0), U(x1, y1), U(x0, y1)];
  secimeEkle(secilebilirler().filter((e) => alanSecilir(e, alan, tam)));
  draw();
};
const secili = () => {
  if (!sel.size) throw 'Önce obje seçin';
  return [...sel];
};
async function karelaj() {
  const v = await form('Karelaj (ekrandaki alana)', ['Aralık (m)']);
  if (!v) return;
  const d = num_(v[0]),
    [y0, x0] = U(0, H),
    [y1, x1] = U(W, 0);
  if (!(d > 0) || (((y1 - y0) / d) * (x1 - x0)) / d > 2000) throw 'Aralık çok küçük';
  mark();
  ensure('KARELAJ');
  const r = d / 20,
    ek = (o) => D.e.push({ layer: 'KARELAJ', ...o });
  for (let y = Math.ceil(y0 / d) * d; y <= y1; y += d)
    for (let x = Math.ceil(x0 / d) * d; x <= x1; x += d) {
      ek({
        t: 'L',
        p: [
          [y - r, x, 0],
          [y + r, x, 0],
        ],
      });
      ek({
        t: 'L',
        p: [
          [y, x - r, 0],
          [y, x + r, 0],
        ],
      });
      ek({ t: 'T', p: [[y + r, x + r / 2, 0]], text: `${y} / ${x}` });
    }
  refresh();
}
async function tara() {
  const a = secili().filter((e) => e.t == 'L' && e.closed);
  if (!a.length) throw 'Kapalı alan seçin';
  const v = await form('Tarama (45°)', ['Çizgi aralığı (m)']);
  if (!v) return;
  const d = num_(v[0]) * Math.SQRT2;
  if (!(d > 0)) throw 'Aralık sıfırdan büyük olmalı';
  mark();
  ensure('TARAMA');
  for (const e of a) {
    const h = (p) => p[1] - p[0],
      hs = e.p.map(h),
      lo = Math.min(...hs),
      hi = Math.max(...hs);
    if ((hi - lo) / d > 1000) throw 'Aralık çok küçük';
    for (let c = lo + d / 2; c < hi; c += d) {
      const k = [];
      e.p.forEach((p, i) => {
        const q = e.p[(i + 1) % e.p.length];
        if (h(p) <= c != h(q) <= c) k.push(lerp(p, q, (c - h(p)) / (h(q) - h(p))));
      });
      k.sort((m, n) => m[0] - n[0]);
      for (let i = 0; i + 1 < k.length; i += 2)
        D.e.push({ t: 'L', layer: 'TARAMA', p: [k[i], k[i + 1]] });
    }
  }
  refresh();
}
async function birlestirCizgi() {
  const s = secili().filter((e) => e.t == 'L' && !e.closed);
  if (s.length < 2) throw 'En az iki açık çizgi seçin';
  const es = (a, b) => dist(a, b) < 0.002;
  let z = [...s[0].p],
    k = s.slice(1);
  while (k.length) {
    let ok = false;
    for (let i = 0; i < k.length && !ok; i++) {
      let p = [...k[i].p];
      for (let r = 0; r < 2 && !ok; r++, p.reverse()) {
        if (es(z.at(-1), p[0])) {
          z.push(...p.slice(1));
          ok = true;
        } else if (es(p.at(-1), z[0])) {
          z.unshift(...p.slice(0, -1));
          ok = true;
        }
      }
      if (ok) k.splice(i, 1);
    }
    if (!ok) throw 'Çizgiler uç uca bağlı değil';
  }
  const kapali = z.length > 3 && es(z[0], z.at(-1));
  if (kapali) z.pop();
  mark();
  D.e = D.e.filter((e) => !s.includes(e));
  D.e.push({ ...s[0], p: z, closed: kapali });
  sel.clear();
  refresh();
}
async function patlat() {
  const s = secili().filter((e) => e.t == 'L' || e.t == 'TB' || e.t == 'E' || (e.t == 'I' && D.blok?.[e.blok]));
  // farklı X/Y ölçeğinde daire, yay, elips ve resim tam karşılığına çevrilemez (veri kaybı olur)
  const egri = (ad, derin = 0) =>
    derin < 7 && !!D.blok[ad]?.ic.some((o) => ['C', 'A', 'E', 'R'].includes(o.t) || (o.t == 'I' && egri(o.blok, derin + 1)));
  if (s.some((e) => e.t == 'I' && Math.abs(Math.abs(e.sx ?? 1) - Math.abs(e.sy ?? 1)) > 1e-9 && egri(e.blok)))
    throw 'X ve Y ölçeği farklı, içinde daire, yay, elips veya resim olan blok patlatılamaz';
  mark();
  for (const e of s) {
    if (e.t == 'I') {
      const parca = blokObjeleri(e).map(({ tablo, ...n }) => ({ ...structuredClone(n), ...(e.oz && { oz: { ...n.oz, ...e.oz } }), id: yeniKimlik() }));
      grupYenile(parca);
      parca.forEach((n) => ensure(n.layer));
      D.e.splice(D.e.indexOf(e), 1, ...parca);
      continue;
    }
    if (e.t == 'TB') {
      D.e.splice(D.e.indexOf(e), 1, ...tabloObjeleri(e));
      continue;
    }
    if (e.t == 'E') {
      // elips önce kapalı alana (yay ise açık çizgiye) döner; kenarlarına ayırmak için yeniden patlatılır
      const { rx, ry, rot, a0, a1, ...ortak } = e;
      D.e.splice(D.e.indexOf(e), 1, { ...ortak, t: 'L', closed: !elipsYayi(e), p: elipsNoktalari(e) });
      continue;
    }
    const q = verts(e);
    D.e.splice(
      D.e.indexOf(e),
      1,
      ...(e.olcu
        ? olcuObjeleri(e)
        : [...q.slice(1).map((p, i) => ({ ...e, closed: false, lider: undefined, p: [q[i], p] })), ...liderObjeleri(e)]),
    );
  }
  sel.clear();
  refresh();
}
async function tabakaTasi() {
  secili();
  mark();
  for (const e of sel) if (!kilitliNokta(e)) e.layer = cur;
  refresh();
}
async function tabakaAd() {
  const eski = cur,
    v = await form(`"${eski}" tabakasının adını değiştir`, ['Yeni ad']);
  if (v) tabakaYenidenAdlandir(eski, v[0]);
}
async function tabakaSil() {
  if (D.ly.length < 2) throw 'Son tabaka silinemez';
  if (layer(cur).kilit) throw 'Kilitli tabaka silinemez';
  if (D.e.some((e) => e.layer == cur && kilitliNokta(e))) throw 'Tabakada kilitli nokta var, silinemez';
  if (!(await onay(`"${cur}" tabakası ve objeleri silinsin mi?`))) return;
  mark();
  D.e = D.e.filter((e) => e.layer != cur);
  D.ly = D.ly.filter((l) => l.n != cur);
  sel.clear();
  refresh();
}
async function bul() {
  const v = await form('Nokta bul', ['Nokta adı veya Y,X']);
  if (!v) return;
  const p = nokta(v[0]);
  view = { y: p[0], x: p[1], k: Math.max(view.k, 5) };
  sel = new Set(D.e.filter((e) => e.t == 'P' && e.p[0] == p));
  draw();
}
async function poligon() {
  const v = await form('Poligon hesabı', [
    'Başlangıç noktası',
    'Geriye bakılan nokta',
    'Kenarlar: kırılma açısı mesafe; ...',
    'Kapanış noktası (yoksa -)',
  ]);
  if (!v) return;
  let a = nokta(v[0]),
    s = semt(a, nokta(v[1])),
    top = 0;
  const L = v[2]
    .split(';')
    .filter((x) => x.trim())
    .map((x, i) => {
      const [b, d] = x.trim().split(/\s+/).map(num_);
      if (!(d > 0)) throw 'Her kenar için açı ve mesafe yazın';
      s = (s + b + (i ? 200 : 0)) % 400;
      a = git(a, s, d);
      top += d;
      return { p: a, top };
    });
  if (!L.length) throw 'Kenar yok';
  let fy = 0,
    fx = 0;
  if (v[3] != '-') {
    const k = nokta(v[3]);
    fy = k[0] - a[0];
    fx = k[1] - a[1];
  }
  if (
    !(await onay(
      v[3] == '-'
        ? 'Açık poligon: kontrol yok. Noktalar eklensin mi?'
        : `Kapanma fY=${f3(fy)} m, fX=${f3(fx)} m\nKenarla orantılı dağıtılıp noktalar eklensin mi? (Açı kapanması dengelenmez.)`,
    ))
  )
    return;
  mark();
  for (const n of v[3] == '-' ? L : L.slice(0, -1))
    D.e.push({
      t: 'P',
      layer: cur,
      name: 'P' + num++,
      p: [[n.p[0] + (fy * n.top) / top, n.p[1] + (fx * n.top) / top, n.p[2]]],
    });
  refresh();
  fit();
}
const bar4 = document.createElement('div');
bar4.id = 'araclar';
$('main').before(bar4);
for (const t of ['DK', 'OL']) {
  const b = document.createElement('button');
  b.textContent = TOOLS[t][0];
  b.dataset.t = t;
  b.onclick = () => setTool(t);
  bar4.append(b);
}
for (const [n, f] of [
  ['Tarama', tara],
  ['Karelaj', karelaj],
  ['Birleştir', birlestirCizgi],
  ['Patlat', patlat],
  ['Nokta bul', bul],
  ['Poligon hesabı', poligon],
  ['Seçileni aktif tabakaya al', tabakaTasi],
  ['Tabaka adı değiştir', tabakaAd],
  ['Tabaka sil', tabakaSil],
]) {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick = () => f().catch((e) => bildir(e));
  bar4.append(b);
}
