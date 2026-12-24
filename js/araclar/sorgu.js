// Sorgu araçları: ardışık mesafe, açı, alan sor, filtreyle seç
Object.assign(TOOLS, {
  AR: ['Ardışık mesafe', 'Noktaları verin, Enter ile bitirin'],
  AC: ['Açı sor', 'Birinci kol, köşe, ikinci kol'],
  AL: ['Alan sor', 'Kapalı alanın içine tıklayın'],
});
{
  const boy = (p) => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);
  const icinde = (e, p) => {
    if (e.t == 'C') return dist(e.p[0], p) <= e.r;
    if (e.t == 'E') return elipsIcinde(p, e);
    if (e.t == 'SP') return halkaIcinde(p, splineEgri(e));
    let ic = false;
    e.p.forEach((a, i) => {
      const b = e.p[(i + 1) % e.p.length];
      if (
        a[1] > p[1] != b[1] > p[1] &&
        p[0] < a[0] + ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1])
      )
        ic = !ic;
    });
    return ic;
  };
  const alanDeg = (e) =>
    e.t == 'C' ? Math.PI * e.r * e.r : e.t == 'E' ? Math.PI * e.rx * e.ry : e.t == 'SP' ? area(splineEgri(e)) : netAlan(e);
  const cevre = (e) => (e.t == 'C' ? TAU * e.r : e.t == 'E' ? elipsCevre(e) : boy(e.t == 'SP' ? splineEgri(e) : verts(e)));
  ARAC.AL = (p) => {
    const e = D.e
      .filter((e) => layer(e.layer).v && (e.t == 'C' || (e.t == 'E' && !elipsYayi(e)) || ((e.t == 'L' || e.t == 'SP') && e.closed)) && icinde(e, p) && !e.delik?.some((h) => halkaIcinde(p, h)))
      .sort((a, b) => alanDeg(a) - alanDeg(b))[0];
    if (!e) {
      $('#hint').textContent = 'Burada kapalı alan yok';
      return;
    }
    sel = new Set(layer(e.layer).kilit ? [] : [e]);
    draw();
    bildir(
      `Tabaka: ${e.layer}\nAlan: ${alanDeg(e).toFixed(2)} m²\nÇevre: ${cevre(e).toFixed(3)} m` +
        (e.t == 'L' && kendiniKesiyor(e.p) ? '\nUYARI: alan kendini kesiyor, değer yanlış' : ''),
    );
  };
  ARAC.AR = ARAC.AC = (p) => {
    pts.push([p[0], p[1], p[2] || 0]);
    if (tool == 'AR' && pts.length > 1) {
      const [a, b] = pts.slice(-2);
      $('#hint').textContent =
        `Son: ${dist(a, b).toFixed(3)} m | Toplam: ${boy(pts).toFixed(3)} m (Enter: bitir)`;
    }
    if (tool == 'AC' && pts.length == 3) {
      const [a, k, b] = pts;
      if (dist(a, k) && dist(b, k)) {
        const t = (semt(k, b) - semt(k, a) + 400) % 400;
        bildir(
          `Açı (1. koldan 2. kola, saat yönünde): ${t.toFixed(4)} grad\nTümleri (400 - açı): ${(400 - t).toFixed(4)} grad`,
        );
      }
      pts = [];
    }
    draw();
  };
  BITIR.AR = () => {
    if (pts.length > 1)
      bildir(
        pts
          .slice(1)
          .map(
            (q, i) =>
              `${i + 1}. kenar: ${dist(pts[i], q).toFixed(3)} m, semt ${semt(pts[i], q).toFixed(4)}`,
          )
          .join('\n') + `\nToplam: ${boy(pts).toFixed(3)} m`,
      );
    pts = [];
    draw();
  };
  const d = document.createElement('dialog');
  document.body.append(d);
  const TUR = {
    '': 'Tümü',
    P: 'Nokta',
    cizgi: 'Açık çizgi',
    alan: 'Alan',
    C: 'Daire',
    E: 'Elips',
    SP: 'Spline',
    A: 'Yay',
    T: 'Yazı',
  };
  function filtre() {
    d.innerHTML =
      '<h3>Filtreyle seç</h3><label>Tür<select id="f-tur"></select></label><label>Tabaka<select id="f-ly"></select></label><label>Ad / yazı içeren<input id="f-ad"></label><button id="f-ok">Seç</button> <button id="f-no">Vazgeç</button>';
    const q = (s) => d.querySelector(s);
    for (const [v, a] of Object.entries(TUR)) q('#f-tur').add(new Option(a, v));
    q('#f-ly').add(new Option('Tümü', ''));
    for (const l of D.ly) q('#f-ly').add(new Option(l.n, l.n));
    q('#f-no').onclick = () => d.close();
    q('#f-ok').onclick = () => {
      const t = q('#f-tur').value,
        ly = q('#f-ly').value,
        ad = q('#f-ad').value.trim().toLocaleLowerCase('tr');
      const l = D.e.filter((e) => {
        const k = layer(e.layer);
        return (
          k.v &&
          !k.kilit &&
          (!ly || e.layer == ly) &&
          (!t ||
            (t == 'cizgi'
              ? e.t == 'L' && !e.closed
              : t == 'alan'
                ? e.t == 'L' && e.closed
                : e.t == t)) &&
          (!ad ||
            String(e.name || e.text || '')
              .toLocaleLowerCase('tr')
              .includes(ad))
        );
      });
      d.close();
      setTool('sec');
      sel = new Set(l);
      draw();
      const kapali = l.filter((e) => e.t == 'C' || (e.t == 'E' && !elipsYayi(e)) || e.closed);
      bildir(
        `${l.length} obje seçildi` +
          (kapali.length
            ? `\nKapalı objelerin toplam alanı: ${kapali.reduce((s, e) => s + alanDeg(e), 0).toFixed(2)} m²`
            : ''),
      );
    };
    d.showModal();
  }
  for (const [ad, t] of [
    ['Ardışık mesafe', 'AR'],
    ['Açı sor', 'AC'],
    ['Alan sor', 'AL'],
    ['Filtreyle seç'],
  ]) {
    const b = document.createElement('button');
    b.textContent = ad;
    if (t) b.dataset.t = t;
    b.onclick = t ? () => setTool(t) : filtre;
    cubuk.firstChild.lastChild.append(b);
  }
}
