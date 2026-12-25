// Açı, yarıçap ve çap ölçülendirme
Object.assign(TOOLS, {
  OA: ['Açı ölçülendir', 'Köşe, birinci kol, ikinci kol, sonra ölçü yayının yeri'],
  OR: ['Yarıçap ölçülendir', 'Daire veya yayı tıklayın, sonra yazı yeri'],
  OC: ['Çap ölçülendir', 'Daire veya yayı tıklayın, sonra yazı yeri'],
});
Object.assign(KISA, { oa: 'OA', or: 'OR', oc: 'OC' });
function acisalOlcu(k, a, b, yer) {
  const ac = (p) => norm(Math.atan2(p[1] - k[1], p[0] - k[0])),
    r = dist(k, yer);
  if (!(r && dist(k, a) && dist(k, b))) return null;
  let a0 = ac(a),
    a1 = ac(b);
  if (norm(ac(yer) - a0) > norm(a1 - a0)) [a0, a1] = [a1, a0];
  const uc = (t) => [k[0] + r * Math.cos(t), k[1] + r * Math.sin(t), 0],
    orta = a0 + norm(a1 - a0) / 2;
  return [
    { t: 'A', p: [[k[0], k[1], 0]], r, a0, a1 },
    { t: 'L', p: [[...k], uc(a0)] },
    { t: 'L', p: [[...k], uc(a1)] },
    { t: 'T', p: [uc(orta)], text: ((norm(a1 - a0) * 200) / Math.PI).toFixed(4) + 'g' },
  ];
}
function yaricapOlcu(e, yer, cap) {
  const o = e.p[0],
    t = Math.atan2(yer[1] - o[1], yer[0] - o[0]),
    uc = (s) => [o[0] + s * e.r * Math.cos(t), o[1] + s * e.r * Math.sin(t), 0],
    bas = cap ? uc(-1) : [o[0], o[1], 0],
    son = dist(o, yer) > e.r ? [yer[0], yer[1], 0] : uc(1);
  return [
    { t: 'L', p: [bas, son] },
    {
      t: 'T',
      p: [[yer[0], yer[1], 0]],
      text: cap ? 'Ø' + (2 * e.r).toFixed(olcuStili(D.ostilEtkin).hane) : 'R=' + e.r.toFixed(olcuStili(D.ostilEtkin).hane),
    },
  ];
}
{
  let ilk = null;
  const yaz = (l) => {
    if (!l || olcuKilitli()) return;
    // açı, yarıçap ve çap ölçüsü etkin stilin yazı boyunu (ve basamağını) oluşturulurken alır
    const { h } = olcuStili(D.ostilEtkin);
    mark();
    ensure('OLCU');
    const grup = yeniKimlik(); // ölçü parçaları birlikte seçilir
    D.e.push(...l.map((x) => ({ layer: 'OLCU', grup, ...(h && x.t == 'T' && { h }), ...x })));
    refresh();
  };
  ARAC.OR = ARAC.OC = (p) => {
    if (ilk && ilk.arac === pts) {
      yaz(yaricapOlcu(ilk.e, p, tool == 'OC'));
      ilk = null;
      sel.clear();
      draw();
    }
  };
  ARAC.OA = (p) => {
    pts.push([p[0], p[1], p[2] || 0]);
    if (pts.length == 4) {
      yaz(acisalOlcu(...pts));
      pts = [];
    }
    draw();
  };
  const onceki = cv.onpointerdown;
  cv.onpointerdown = (v) => {
    if (!['OR', 'OC'].includes(tool) || v.button != 0 || (ilk && ilk.arac === pts))
      return onceki(v);
    const e = hit(v.offsetX, v.offsetY);
    if (!e || !e.r) {
      $('#hint').textContent = 'Bir daire veya yay tıklayın';
      return;
    }
    ilk = { e, arac: pts };
    sel = new Set([e]);
    $('#hint').textContent = 'Yazının yerini tıklayın';
    draw();
  };
  for (const t of ['OA', 'OR', 'OC']) komutEkle('Objeler', TOOLS[t][0], t, 'Düzenle', 'Açıklama');
}

// VM-02 ölçü nesnesi: p = [ilk, ikinci, ikinci', ilk']; son iki nokta ölçü hattı.
// Uç noktalar değişince hat ve yazı yeniden hesaplanır.
function olcuObjeleri(e) {
  const [a, b, , d] = e.p,
    l = d && dist(a, b);
  if (!l) return [];
  const nx = -(b[1] - a[1]) / l,
    ny = (b[0] - a[0]) / l,
    h = (d[0] - a[0]) * nx + (d[1] - a[1]) * ny,
    q = (v) => [v[0] + nx * h, v[1] + ny * h, 0],
    ortak = { layer: e.layer, renk: e.renk };
  return olcuParcalari(e, a, b, q(a), q(b), ortak);
}
