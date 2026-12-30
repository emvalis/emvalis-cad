// SC-01: pencere, çokgen ve çit seçiminin ortak geometrisi (dünya koordinatı, 1 mm tolerans)
// objenin ekranda görünen çizgileri; tek noktalık dizi = nokta/yazı
function secimCizgileri(e) {
  const kapat = (p) => [...p, p[0]];
  if (e.t == 'P' || e.t == 'T') return [[e.p[0]]];
  if (e.t == 'I') return blokObjeleri(e).flatMap(secimCizgileri);
  if (e.t == 'TB') return [kapat(tabloKoseleri(e))];
  if (e.t == 'R') return [kapat(resimKoseleri(e))];
  if (e.olcu) return olcuObjeleri(e).flatMap(secimCizgileri);
  if (e.t == 'L') return [e.closed ? kapat(e.p) : e.p, ...(e.delik || []).map(kapat)];
  return [parcalar(e)];
}
const kenarlar = (q) => q.slice(1).map((b, i) => [q[i], b]);
// uç değmesi dahil kesişme
function kenarKes(a, b, c, d) {
  const yon = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  if (yon(a, b, c) * yon(a, b, d) < 0 && yon(c, d, a) * yon(c, d, b) < 0) return true;
  const deger = (p, q, r) => near([q, r], p).d < 0.001;
  return deger(a, c, d) || deger(b, c, d) || deger(c, a, b) || deger(d, a, b);
}
// tam: tümüyle içinde kalanlar; değilse içinde kalanlar ve sınıra değenler
function alanSecilir(e, alan, tam) {
  const sinir = kenarlar([...alan, alan[0]]),
    ic = (p) => halkaIcinde(p, alan) || sinir.some(([a, b]) => near([a, b], p).d < 0.001),
    cizgiler = secimCizgileri(e),
    noktalar = cizgiler.flat();
  if (!noktalar.length) return false;
  const kenar = cizgiler.flatMap(kenarlar);
  if (tam) return noktalar.every(ic) && kenar.every(([a, b]) => ic(lerp(a, b, 0.5)));
  return noktalar.some(ic) || kenar.some(([a, b]) => sinir.some(([c, d]) => kenarKes(a, b, c, d)));
}
function citSecilir(e, cit) {
  const c = kenarlar(cit);
  return secimCizgileri(e).flatMap(kenarlar).some(([a, b]) => c.some(([p, q]) => kenarKes(a, b, p, q)));
}
const secilebilirler = () => D.e.filter((e) => layer(e.layer).v && !layer(e.layer).kilit && !e.gizli);
function secimeEkle(liste) {
  for (const e of liste) for (const x of grupUyeleri(e)) sel.add(x);
}

Object.assign(TOOLS, {
  SCI: ['Çokgenle seç (içinde)', 'Çokgen köşelerini verin, Enter: seç (Ctrl+Z: son köşe)'],
  SCK: ['Çokgenle seç (kesen)', 'Çokgen köşelerini verin, Enter: seç (Ctrl+Z: son köşe)'],
  CIT: ['Çitle seç', 'Objelerin üzerinden geçen çiti çizin, Enter: seç (Ctrl+Z: son nokta)'],
});
const SECIM_ARAC = ['SCI', 'SCK', 'CIT'];
const secimAdaylari = (p) =>
  secilebilirler().filter((e) => (tool == 'CIT' ? citSecilir(e, p) : alanSecilir(e, p, tool == 'SCI')));
for (const t of SECIM_ARAC) {
  ARAC[t] = (p) => {
    if (!pts.length || dist(pts.at(-1), p) >= 0.001) pts.push(p);
    draw();
  };
  BITIR[t] = () => {
    const enAz = tool == 'CIT' ? 2 : 3;
    if (pts.length < enAz || (enAz == 3 && area(pts) < 1e-6)) {
      $('#hint').textContent = `En az ${enAz} ${enAz == 3 ? 'ayrı (aynı doğruda olmayan) köşe' : 'nokta'} gerekir (Esc: vazgeç)`;
      return;
    }
    const bulunan = secimAdaylari(pts);
    secimeEkle(bulunan);
    setTool('sec');
    $('#hint').textContent = bulunan.length ? `${sel.size} obje seçili` : 'Uygun obje bulunamadı';
  };
  komutEkle('Objeler', TOOLS[t][0], t, 'Düzenle', 'Seçim');
}
// canlı önizleme: seçilecek objeler ve çokgenin kapanış kenarı
olay.dinle('cizildi', () => {
  if (!SECIM_ARAC.includes(tool) || !pts.length) return;
  const q = mouse ? [...pts, mouse] : pts;
  g.save();
  g.strokeStyle = '#f59e0b';
  g.lineWidth = 2;
  const ciz = (l) => {
    g.beginPath();
    l.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
    g.stroke();
  };
  // büyük çizimde fare hareketi ağırlaşmasın
  if (D.e.length <= 3000 && q.length >= (tool == 'CIT' ? 2 : 3))
    for (const e of secimAdaylari(q))
      for (const l of secimCizgileri(e)) {
        if (l.length > 1) ciz(l);
        else {
          const [a, b] = S(l[0]);
          g.strokeRect(a - 5, b - 5, 10, 10);
        }
      }
  if (tool != 'CIT' && q.length > 2) {
    g.setLineDash([5, 4]);
    g.strokeStyle = '#7ee0c0';
    g.lineWidth = 1;
    ciz([q.at(-1), q[0]]);
  }
  g.restore();
});
