// VM-02 spline nesnesi: { t:'SP', layer, p:[kontrol noktaları], closed?, nurbs?:{d, k, w} }
// nurbs varsa (DXF'ten gelen) p eğrinin üzerinde değildir; eğri derece/knot/ağırlıkla hesaplanır.
// Araç (SP), menü ve şerit kaydı egri.js'te zaten var; burada yalnız BITIR.SP değişiyor
// ve native nesnenin çizimi/dışa-içe aktarımı ekleniyor. Eğri, e.p kontrol noktalarından
// splineNoktalari() ile her seferinde yeniden üretilir; kontrol noktaları genel tutamak
// (ozellikler.js) ve genel taşı/kopyala/döndür/ölçekle/aynala (duzen.js) ile değişir.
BITIR.SP = () => {
  const p = pts.filter((q, i) => !i || dist(q, pts[i - 1]) > 0.001);
  pts = [];
  if (p.length > 1) add({ t: 'SP', p });
  else draw();
};

// Kapalı spline: aynı araç, eğri ilk noktaya döner
TOOLS.SK = ['Kapalı spline', 'En az üç nokta verin, Enter ile bitirin'];
ARAC.SK = ARAC.SP;
BITIR.SK = () => {
  const p = pts.filter((q, i) => !i || dist(q, pts[i - 1]) > 0.001);
  if (p.length > 1 && dist(p[0], p.at(-1)) <= 0.001) p.pop();
  pts = [];
  if (p.length > 2) add({ t: 'SP', p, closed: true });
  else {
    bildir('Kapalı spline için en az üç farklı nokta gerekir.');
    draw();
  }
};
komutEkle('Objeler', 'Kapalı spline', 'SK', 'Giriş', 'Çizim');

// ekrandaki, ölçülen ve dışa verilen eğrinin noktaları
function splineEgri(e) {
  const n = e.nurbs;
  return (n && dxfSpline(n.d, n.k, e.p.map((q) => [q[0], q[1], q[2] || 0]), n.w)) || splineNoktalari(e.p, e.closed);
}

turKaydet('SP', {
  path(e) {
    g.beginPath();
    splineEgri(e).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...S(p)));
  },
});

olay.dinle('bilgi', () => {
  if (sel.size == 1) {
    const e = [...sel][0];
    if (e.t == 'SP') {
      const q = splineEgri(e);
      let boy = 0;
      for (let i = 1; i < q.length; i++) boy += dist(q[i - 1], q[i]);
      $('#info').textContent += `\nKontrol noktası: ${e.p.length}\nYaklaşık uzunluk: ${boy.toFixed(3)} m`;
      if (e.closed) $('#info').textContent += `\nYaklaşık alan: ${area(q).toFixed(2)} m²${kendiniKesiyor(q.slice(0, -1)) ? '\nUYARI: eğri kendini kesiyor, alan yanlış' : ''}`;
    }
  }
});

// --- DXF ver: uyum noktalı (fit point) SPLINE varlığı ---
function nurbsDxfMetni(e) {
  const { d, k, w } = e.nurbs,
    orantili = w.length == e.p.length;
  return [
    0, 'SPLINE', 8, dxfKatman(e.layer), 70, 8 + (e.closed ? 1 : 0) + (orantili ? 4 : 0), 71, d, 72, k.length, 73, e.p.length, 74, 0,
    ...k.flatMap((v) => [40, v]),
    ...(orantili ? w.flatMap((v) => [41, v]) : []),
    ...e.p.flatMap((p) => [10, p[0], 20, p[1], 30, p[2] || 0]),
  ].join('\r\n');
}
function splineDxfMetni(e) {
  if (e.nurbs) return nurbsDxfMetni(e);
  const l = dxfKatman(e.layer),
    // kapalı eğride ilk uyum noktası sona yinelenir, 70 bayrağına "kapalı" (1) eklenir
    q = e.closed ? [...e.p, e.p[0]] : e.p,
    baslik = [0, 'SPLINE', 8, l, 70, e.closed ? 9 : 8, 71, 3, 72, 0, 73, 0, 74, q.length],
    noktalar = q.flatMap((p) => [11, p[0], 21, p[1], 31, p[2] || 0]);
  return [...baslik, ...noktalar].join('\r\n');
}
turKaydet('SP', { dxf: splineDxfMetni });

// --- DXF al: uyum noktası (grup 11) olan SPLINE doğrudan native 'SP'; salt kontrol
// noktalı/knot'lu olan NURBS verisiyle 'SP' olur, verisi tutarsızsa eskisi gibi çizgiye açılır ---
dxfOkuKaydet('SPLINE', (c, blok, derin, say) => {
  const al = (kod) => {
    const p = [];
    for (const [kk, v] of c.g) {
      if (kk == kod) p.push([+v, 0, 0]);
      else if (p.length && kk == kod + 10) p.at(-1)[1] = +v;
      else if (p.length && kk == kod + 20) p.at(-1)[2] = +v;
    }
    return p;
  };
  const p = al(11);
  if (p.length > 1) {
    const n = unesc(c.o[8] || '0'),
      s = [{ layer: n, t: 'SP', p }],
      kk = +c.o[62],
      tip = c.o[6]?.toUpperCase();
    if (kk > 0 && kk < 256) s[0].renk = ACI[kk - 1];
    if (tip == 'CONTINUOUS') s[0].tip = 'düz';
    for (const [ad, [dxf]] of Object.entries(DXF_TIP)) if (dxf == tip) s[0].tip = ad;
    if (+c.o[70] & 1) {
      if (p.length > 3 && dist(p[0], p.at(-1)) <= 0.001) p.pop();
      s[0].closed = true;
    }
    return s;
  }
  const s = dxfTemel(c, blok, derin, say),
    P = al(10),
    sayilar = (kod) => c.g.filter((x) => x[0] == kod).map((x) => +x[1]),
    d = +(c.o[71] ?? 3),
    k = sayilar(40),
    w = sayilar(41);
  if (s.length == 1 && s[0].t == 'L' && d > 0 && dxfSpline(d, k, P, w)) {
    Object.assign(s[0], { t: 'SP', p: P, nurbs: { d, k, w: w.length == P.length ? w : [] } });
    delete s[0].closed;
    const q = splineEgri(s[0]);
    if (+c.o[70] & 1 && dist(q[0], q.at(-1)) <= 0.001) s[0].closed = true;
  }
  return s;
});

// NURBS kontrol noktaları eğrinin üzerinde değildir: yalnız eğrinin uçlarına yakalanır
turKaydet('SP', {
  yakala(e) {
    if (!e.nurbs) return null;
    if (!YAK.uc) return [];
    const q = splineEgri(e),
      { d, k } = e.nurbs,
      ic = k.filter((v, i) => v > k[d] && v < k[e.p.length] && k[i + d - 1] == v && k[i - 1] != v),
      n = nurbsHali(e);
    return [q[0], q.at(-1), ...ic.map((u) => nurbsNokta(n, u))];
  },
});

// --- KML/GeoJSON/SHP ve datum/ortak-nokta dönüşümünde kontrol çokgeni değil, eğrinin kendisi ---
turKaydet('SP', { parcalar: (e) => splineEgri(e) });
