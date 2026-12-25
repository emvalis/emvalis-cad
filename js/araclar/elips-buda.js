// DZ: elips ve elips yayında buda/uzat; elipsin diğer objelere sınır olması
{
  // yayı kiriş sapması en çok 1 mm olan çizgiye açar
  const yayCizgi = (e) => {
    const a = e.t == 'C' ? 0 : e.a0,
      boy = e.t == 'C' ? TAU : norm(e.a1 - e.a0),
      n = Math.min(20000, Math.max(8, Math.ceil(boy / Math.sqrt(0.008 / e.r))));
    return Array.from({ length: n + 1 }, (_, i) => [e.p[0][0] + e.r * Math.cos(a + (boy * i) / n), e.p[0][1] + e.r * Math.sin(a + (boy * i) / n), 0]);
  };
  const sinirCizgileri = (k) => {
    k = TUR[k.t]?.sinir?.(k) || k;
    if (k.t == 'L') return [verts(k), ...(k.delik || []).map((h) => [...h, h[0]])];
    return k.r ? [yayCizgi(k)] : [];
  };
  // elipsi birim daireye götürür: doğrular doğru kalır, açı = elips parametresi
  const yerel = (e, p) => {
    const a = ((e.rot || 0) * Math.PI) / 200,
      y = p[0] - e.p[0][0],
      x = p[1] - e.p[0][1];
    return [(y * Math.cos(a) + x * Math.sin(a)) / e.rx, (x * Math.cos(a) - y * Math.sin(a)) / e.ry];
  };
  const parametre = (e, p) => {
    const q = yerel(e, p);
    return norm(Math.atan2(q[1], q[0]));
  };
  function kesimler(e, digerleri) {
    const birim = { t: 'C', p: [[0, 0]], r: 1 },
      out = [];
    for (const k of digerleri)
      for (const q of sinirCizgileri(k))
        for (let i = 1; i < q.length; i++) {
          const a = yerel(e, q[i - 1]),
            b = yerel(e, q[i]);
          for (const t of cross(a, b, birim))
            if (t > -1e-9 && t < 1 + 1e-9) out.push(norm(Math.atan2(a[1] + t * (b[1] - a[1]), a[0] + t * (b[0] - a[0]))));
        }
    return out;
  }
  const sirala = (l) => l.sort((a, b) => a - b).filter((a, i, s) => !i || a - s[i - 1] > 1e-7);
  turKaydet('E', {
    sinir: (e) => ({ t: 'L', p: elipsYayi(e) ? elipsNoktalari(e) : [...elipsNoktalari(e), elipsNokta(e, 0)] }),
    buda(e, p, digerleri) {
      const tam = !elipsYayi(e),
        a0 = tam ? parametre(e, p) : e.a0,
        boy = elipsAcilim(e),
        u = sirala(
          kesimler(e, digerleri)
            .map((a) => norm(a - a0))
            .filter((a) => a > 1e-7 && a < boy - 1e-7),
        ),
        yay = (b, s) => ({ ...e, p: [[...e.p[0]]], a0: norm(a0 + b), a1: norm(a0 + s) });
      if (tam) return u.length < 2 ? 'Elipsi en az iki yerden kesen obje gerekli' : [yay(u[0], u.at(-1))];
      const c = norm(parametre(e, p) - a0),
        lo = u.filter((a) => a < c).at(-1),
        hi = u.find((a) => a > c);
      if (lo === undefined && hi === undefined) return 'Bu parçayı kesen obje yok';
      return [...(lo === undefined ? [] : [yay(0, lo)]), ...(hi === undefined ? [] : [yay(hi, boy)])];
    },
    uzat(e, p, digerleri) {
      if (!elipsYayi(e)) return 'Tam elips uzatılamaz';
      const boy = elipsAcilim(e),
        bas = norm(parametre(e, p) - e.a0) < boy / 2,
        u = kesimler(e, digerleri)
          .map((a) => norm(a - e.a0))
          .filter((a) => a > boy + 1e-7 && a < TAU - 1e-7);
      if (!u.length) return 'Bu yönde uzatılacak sınır yok';
      return [bas ? { ...e, a0: norm(e.a0 + Math.max(...u)) } : { ...e, a1: norm(e.a0 + Math.min(...u)) }];
    },
  });
}
