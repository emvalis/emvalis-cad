// VM-02 elips nesnesi: çizim dışındaki tüm entegrasyonlar
KISA.el = 'EL';

// a0/a1 varsa nesne eliptik yaydır: parametre açısı (radyan), a0'dan a1'e saat yönünün tersine
function elipsYayi(e) {
  return e.t == 'E' && e.a0 !== undefined;
}
const elipsAcilim = (e) => (elipsYayi(e) ? norm(e.a1 - e.a0) : TAU);
function elipsNokta(e, t) {
  const a = ((e.rot || 0) * Math.PI) / 200,
    u = Math.cos(t) * e.rx,
    v = Math.sin(t) * e.ry;
  return [e.p[0][0] + u * Math.cos(a) - v * Math.sin(a), e.p[0][1] + u * Math.sin(a) + v * Math.cos(a), e.p[0][2] || 0];
}
// --- Elips çevresi: kiriş sapması en çok 1 mm olan köşeler (Patlat ve tarama için) ---
function elipsNoktalari(e) {
  const boy = elipsAcilim(e),
    R = Math.max(e.rx, e.ry),
    tam = Math.min(20000, Math.max(72, Math.ceil(TAU / Math.sqrt(0.008 / R)))),
    n = Math.max(2, Math.ceil((tam * boy) / TAU));
  // yayda iki uç da listeye girer, tam elipste son nokta yinelenmez
  return Array.from({ length: elipsYayi(e) ? n + 1 : n }, (_, i) => elipsNokta(e, (e.a0 || 0) + (boy * i) / n));
}
function elipsCevre(e) {
  const boy = elipsAcilim(e);
  let s = 0;
  for (let i = 0; i < 2000; i++) {
    const t = (e.a0 || 0) + (boy * (i + 0.5)) / 2000;
    s += Math.hypot(e.rx * Math.sin(t), e.ry * Math.cos(t));
  }
  return (s * boy) / 2000;
}
function elipsIcinde(q, e) {
  const a = ((e.rot || 0) * Math.PI) / 200,
    y = q[0] - e.p[0][0],
    x = q[1] - e.p[0][1];
  return ((y * Math.cos(a) + x * Math.sin(a)) / e.rx) ** 2 + ((x * Math.cos(a) - y * Math.sin(a)) / e.ry) ** 2 <= 1;
}

// --- Ekranda çizim (path tabanlı: çizgi, seçim, isPointInStroke otomatik çalışır) ---
turKaydet('E', {
  path(e) {
    g.beginPath();
    g.ellipse(
      ...S(e.p[0]),
      Math.max(e.rx * view.k, 0.01),
      Math.max(e.ry * view.k, 0.01),
      (-(e.rot || 0) * Math.PI) / 200,
      elipsYayi(e) ? -e.a0 : 0,
      elipsYayi(e) ? -e.a1 : TAU,
      elipsYayi(e),
    );
  },
});
turKaydet('E', {
  disarida(e) {
    const r = Math.max(e.rx || 0, e.ry || 0) * view.k + 60,
      [x, y] = S(e.p[0]);
    return x < -r || x > W + r || y < -r || y > H + r;
  },
});
olay.dinle('bilgi', () => {
  if (sel.size == 1) {
    const e = [...sel][0];
    if (e.t == 'E')
      $('#info').textContent +=
        `\nBüyük yarı eksen: ${e.rx.toFixed(3)} m\nKüçük yarı eksen: ${e.ry.toFixed(3)} m\n${elipsYayi(e) ? `Yay uzunluğu: ${elipsCevre(e).toFixed(3)} m` : `Alan: ${(Math.PI * e.rx * e.ry).toFixed(2)} m²`}`;
  }
});

// --- Özellikler paneli (Y/X/Z, Rx, Ry, Açı düzenlenebilir) ---

// --- Taşı / kopyala / döndür / ölçekle / aynala ---

// --- DXF ver: gerçek ELLIPSE varlığı ekler ---
function elipsDxfMetni(e) {
  const l = dxfKatman(e.layer),
    m = e.p[0],
    rot = ((e.rot || 0) * Math.PI) / 200,
    buyuk = e.rx >= e.ry,
    rb = buyuk ? e.rx : e.ry,
    rk = buyuk ? e.ry : e.rx,
    a = buyuk ? rot : rot + Math.PI / 2,
    x = rb * Math.cos(a),
    y = rb * Math.sin(a),
    // büyük eksen ry ise parametre 90° geri kayar
    kay = buyuk ? 0 : Math.PI / 2,
    t0 = elipsYayi(e) ? norm(e.a0 - kay) : 0,
    t1 = elipsYayi(e) ? t0 + elipsAcilim(e) : TAU;
  return [
    0, 'ELLIPSE', 8, l, 10, m[0], 20, m[1], 30, m[2] || 0, 11, x, 21, y, 31, 0, 40, rk / rb, 41, t0, 42, t1,
  ].join('\r\n');
}
turKaydet('E', { dxf: elipsDxfMetni });

// --- DXF al: ELLIPSE (tam ya da yay) doğrudan native nesne ---
dxfOkuKaydet('ELLIPSE', (c, blok, derin, say) => {
  const o = c.o,
    num = (k, d = 0) => (k in o ? +o[k] : d),
    n = unesc(o[8] || '0'),
    m = [num(10), num(20), num(30)],
    x = num(11),
    y = num(21),
    oran = num(40, 1),
    a0 = num(41),
    a1 = num(42, TAU),
    tam = Math.abs(a1 - a0 - TAU) < 1e-6 || Math.abs(a1 - a0) < 1e-6,
    rx = Math.hypot(x, y);
  // ters yönlü (230 = -1) yaylar eskisi gibi çizgiye açılır
  if ((tam || +(o[230] ?? 1) > 0) && rx) {
    const s = [{ layer: n, t: 'E', p: [m], rx, ry: rx * oran, rot: (norm(Math.atan2(y, x)) * 200) / Math.PI }];
    if (!tam) Object.assign(s[0], { a0: norm(a0), a1: norm(a1) });
    const kk = +o[62],
      tip = o[6]?.toUpperCase();
    if (kk > 0 && kk < 256) s[0].renk = ACI[kk - 1];
    if (tip == 'CONTINUOUS') s[0].tip = 'düz';
    for (const [ad, [dxf]] of Object.entries(DXF_TIP)) if (dxf == tip) s[0].tip = ad;
    return s;
  }
  return null;
});

// --- Yakalama: merkez noktası ---

// --- Datum/dilim ve ortak noktayla dönüşüm: merkezi taşı, Rx/Ry ölçekle, açıyı döndür ---
turKaydet('E', {
  donustur(e, k, don) {
    e.rx *= k;
    e.ry *= k;
    e.rot = (norm(((e.rot || 0) * Math.PI) / 200 + don) * 200) / Math.PI;
  },
});

// --- KML/GeoJSON/SHP için çevre tessellasyonu ve kapalı-alan sınıflandırması ---
turKaydet('E', {
  parcalar(e) {
    const boy = elipsAcilim(e),
      n = Math.max(2, Math.ceil((72 * boy) / TAU));
    return Array.from({ length: n + 1 }, (_, i) => elipsNokta(e, (e.a0 || 0) + (boy * i) / n));
  },
});
