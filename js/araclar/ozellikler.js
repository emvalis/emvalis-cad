// Obje özellikleri ve köşe sürükleme
async function ozellikler() {
  if (sel.size != 1) throw 'Tek bir obje seçin';
  const e = [...sel][0];
  if (TUR[e.t]?.ozellikler) return TUR[e.t].ozellikler(e);
  const F = [['Tabaka', e.layer, D.ly.map((l) => l.n)]];
  if (e.t == 'P') F.push(['Ad', e.name || '-'], ['Kod', e.kod || '-']);
  if (e.t == 'T')
    F.push(
      ['Metin', e.text],
      ['Yazı yüksekliği (m, 0: sabit boy)', e.h || 0],
      ['Açı (grad, saat yönünün tersine)', e.rot || 0],
    );
  if (e.t == 'P' || e.t == 'T' || e.t == 'E')
    F.push(['Y', f3(e.p[0][0])], ['X', f3(e.p[0][1])], ['Z', f3(e.p[0][2] || 0)]);
  if (e.r) F.push(['Yarıçap (m)', f3(e.r)]);
  if (e.t == 'E')
    F.push(
      ['Büyük yarı eksen (m)', f3(e.rx)],
      ['Küçük yarı eksen (m)', f3(e.ry)],
      ['Açı (grad, saat yönünün tersine)', e.rot || 0],
    );
  if (elipsYayi(e))
    F.push(['Yay başlangıcı (parametre, grad)', f3((e.a0 * 200) / Math.PI)], ['Yay bitişi (parametre, grad)', f3((e.a1 * 200) / Math.PI)]);
  const s = form(
    'Özellikler',
    F.map(([ad, deger, secenek]) => ({ ad, deger, secenek, cok: ad == 'Metin' })),
  );
  dlg.querySelector('button[value=ok]').textContent = 'Uygula';
  const v = await s;
  if (!v) return;
  const o = structuredClone(e);
  let i = 0;
  o.layer = v[i++];
  if (e.t == 'P') {
    o.name = v[i] == '-' ? '' : v[i];
    i++;
    if (v[i] == '-' || !v[i]) delete o.kod;
    else o.kod = v[i];
    i++;
  }
  if (e.t == 'T') {
    o.text = v[i++];
    o.h = Math.max(0, num_(v[i++]));
    o.rot = num_(v[i++]);
  }
  if (e.t == 'P' || e.t == 'T' || e.t == 'E') o.p = [[num_(v[i++]), num_(v[i++]), num_(v[i++])]];
  if (e.r) {
    o.r = num_(v[i++]);
    if (!(o.r > 0)) throw 'Yarıçap sıfırdan büyük olmalı';
  }
  if (e.t == 'E') {
    o.rx = num_(v[i++]);
    o.ry = num_(v[i++]);
    o.rot = num_(v[i++]);
    if (!(o.rx > 0) || !(o.ry > 0)) throw 'Yarı eksenler sıfırdan büyük olmalı';
  }
  if (elipsYayi(e)) {
    o.a0 = norm((num_(v[i++]) * Math.PI) / 200);
    o.a1 = norm((num_(v[i++]) * Math.PI) / 200);
    if (!(elipsAcilim(o) > 1e-9)) throw 'Yayın başlangıcı ve bitişi aynı olamaz';
  }
  mark();
  ensure(o.layer);
  D.e[D.e.indexOf(e)] = o;
  sel = new Set([o]);
  refresh();
}
const tek = () => tool == 'sec' && sel.size == 1 && [...sel][0];
olay.dinle('cizildi', () => {
  const e = tek();
  if (!e || e.p.length > 500) return;
  g.fillStyle = '#4db8ff';
  for (const p of e.p) {
    const [a, b] = S(p);
    g.fillRect(a - 4, b - 4, 8, 8);
  }
});
let surukle = null;
const d0 = cv.onpointerdown,
  m0 = cv.onpointermove,
  u0 = cv.onpointerup;
cv.onpointerdown = (v) => {
  const e = tek();
  if (e && !kilitliNokta(e) && v.button == 0 && !v.shiftKey) {
    const i = e.p.findIndex((p) => {
      const [a, b] = S(p);
      return Math.hypot(a - v.offsetX, b - v.offsetY) < 7 * dokunmaPay;
    });
    if (i >= 0) {
      surukle = { e, i, once: false, bas: [v.offsetX, v.offsetY] };
      cv.setPointerCapture(v.pointerId);
      return;
    }
  }
  d0(v);
};
cv.onpointermove = (v) => {
  if (!surukle) return m0(v);
  if (!surukle.once && Math.hypot(v.offsetX - surukle.bas[0], v.offsetY - surukle.bas[1]) < 4) return;
  const { e, i } = surukle,
    q = snapped(v.offsetX, v.offsetY);
  if (q.s && dist(q, e.p[i]) == 0) return;
  if (!surukle.once) {
    mark();
    surukle.once = true;
  }
  e.p[i] = [q[0], q[1], q.s ? q[2] || 0 : e.p[i][2] || 0];
  draw();
};
cv.onpointerup = (v) => {
  if (surukle) {
    if (surukle.once) refresh();
    surukle = null;
    return;
  }
  u0(v);
};
cv.ondblclick = (v) => {
  if (tool != 'sec') return;
  // yazı, lider ve tablo hücresi olduğu yerde düzenlenir
  if (yerindeDuzenle(v.offsetX, v.offsetY)) return;
  const e = hit(v.offsetX, v.offsetY);
  if (!e) return;
  sel = new Set([e]);
  draw();
  ozellikler().catch((x) => bildir(x));
};
{
  const b = document.createElement('button');
  b.textContent = 'Özellikler';
  b.onclick = () => ozellikler().catch((x) => bildir(x));
  [...document.querySelectorAll('details')]
    .find((d) => d.firstChild.textContent == 'Düzenle')
    .lastChild.prepend(b);
}
draw();
