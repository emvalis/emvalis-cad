// DXF'teki uzunluk ölçüleri (DIMENSION) gerçek ölçü nesnesi olarak alınır.
// Elle yazılmış metinli, açı/yarıçap/çap ve eğik yönlü ölçüler parçalı ama gruplu gelir.
dxfOkuKaydet('DIMENSION', (c, blok, derin, say) => {
  if (derin) return null;
  const o = c.o,
    num = (k) => +(o[k] || 0),
    nk = (k) => [num(k), num(k + 10), num(k + 20)],
    tur = num(70) & 7,
    a = nk(13),
    b = nk(14),
    l = dist(a, b),
    fark = Math.atan2(b[1] - a[1], b[0] - a[0]) - (num(50) * Math.PI) / 180,
    uygun = l && (!o[1] || o[1] == '<>') && (tur == 1 || (tur == 0 && Math.abs(Math.sin(fark)) < 1e-6));
  if (uygun) {
    const nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l,
      d = nk(10),
      h = (d[0] - b[0]) * nx + (d[1] - b[1]) * ny,
      q = (v) => [v[0] + nx * h, v[1] + ny * h, 0];
    return [{ layer: unesc(o[8] || '0'), t: 'L', p: [a, b, q(b), q(a)], olcu: true }];
  }
  const s = dxfTemel(c, blok, derin, say),
    grup = yeniKimlik();
  return s.length > 1 ? s.map((e) => ({ ...e, grup })) : s;
});
