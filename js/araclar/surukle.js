// Objeyi tutup sürükleyerek taşıma ve taşı/kopyala önizlemesi
let tasi = null;
const bas0 = cv.onpointerdown,
  git0 = cv.onpointermove,
  son0 = cv.onpointerup;
cv.onpointerdown = (v) => {
  if (tool == 'sec' && v.button == 0 && !v.shiftKey) {
    const t = tek(),
      tutamac =
        t &&
        t.p.some((p) => {
          const [a, b] = S(p);
          return Math.hypot(a - v.offsetX, b - v.offsetY) < 7 * dokunmaPay;
        }),
      e = !tutamac && hit(v.offsetX, v.offsetY);
    if (e) {
      const coklu = sel.has(e);
      if (!coklu) sel = new Set(grupUyeleri(e));
      tasi = { e, x: v.offsetX, y: v.offsetY, dy: 0, dx: 0, oldu: false };
      cv.setPointerCapture(v.pointerId);
      draw();
      return;
    }
  }
  bas0(v);
};
cv.onpointermove = (v) => {
  if (!tasi) return git0(v);
  const a = v.offsetX - tasi.x,
    b = v.offsetY - tasi.y;
  if (Math.hypot(a, b) > 4) tasi.oldu = true;
  tasi.dy = a / view.k;
  tasi.dx = -b / view.k;
  draw();
};
cv.onpointerup = (v) => {
  if (!tasi) return son0(v);
  const { e, dy, dx, oldu } = tasi;
  tasi = null;
  if (oldu) {
    mark();
    const tasinan = [...sel].filter((o) => !kilitliNokta(o));
    for (const o of tasinan) noktaDonustur(o, (p) => [p[0] + dy, p[1] + dx, p[2] || 0]);
    refresh();
    kilitUyar(sel.size - tasinan.length);
  } else {
    sel = new Set(grupUyeleri(e));
    draw();
  }
};
cv.addEventListener('pointercancel', () => {
  tasi = null;
  draw();
});
olay.dinle('altlik-cizildi', () => {
  let d = tasi?.oldu ? [tasi.dy, tasi.dx] : null;
  if (!d && (tool == 'mv' || tool == 'cp') && pts.length == 1 && mouse)
    d = [mouse[0] - pts[0][0], mouse[1] - pts[0][1]];
  if (!d) return;
  g.save();
  g.translate(d[0] * view.k, -d[1] * view.k);
  g.strokeStyle = g.fillStyle = '#f59e0b';
  g.setLineDash([6, 4]);
  for (const e of sel) {
    if (e.t == 'T') g.fillText(e.text, ...S(e.p[0]));
    else if (e.t == 'P') {
      const [a, b] = S(e.p[0]);
      g.strokeRect(a - 3, b - 3, 6, 6);
    } else {
      path(e);
      g.stroke();
    }
  }
  g.restore();
});
