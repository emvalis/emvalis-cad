// Koordinat dönüşümü, KML, pafta
const ELL = { ITRF: [6378137, 1 / 298.257222101], ED50: [6378388, 1 / 297] },
  R = Math.PI / 180;
function tm(dat, dom, w) {
  const [a, f] = ELL[dat],
    n = f / (2 - f),
    k = (((w == 3 ? 1 : 0.9996) * a) / (1 + n)) * (1 + (n * n) / 4 + n ** 4 / 64),
    c = (2 * Math.sqrt(n)) / (1 + n),
    al = [
      n / 2 - (2 * n * n) / 3 + (5 * n ** 3) / 16,
      (13 * n * n) / 48 - (3 * n ** 3) / 5,
      (61 * n ** 3) / 240,
    ],
    be = [
      n / 2 - (2 * n * n) / 3 + (37 * n ** 3) / 96,
      (n * n) / 48 + n ** 3 / 15,
      (17 * n ** 3) / 480,
    ],
    de = [
      2 * n - (2 * n * n) / 3 - 2 * n ** 3,
      (7 * n * n) / 3 - (8 * n ** 3) / 5,
      (56 * n ** 3) / 15,
    ];
  return {
    ileri(lat, lon) {
      const s = Math.sin(lat * R),
        t = Math.sinh(Math.atanh(s) - c * Math.atanh(c * s)),
        l = (lon - dom) * R,
        x = Math.atan(t / Math.cos(l)),
        y = Math.atanh(Math.sin(l) / Math.sqrt(1 + t * t));
      let E = y,
        N = x;
      al.forEach((v, i) => {
        const j = 2 * i + 2;
        E += v * Math.cos(j * x) * Math.sinh(j * y);
        N += v * Math.sin(j * x) * Math.cosh(j * y);
      });
      return [5e5 + k * E, k * N];
    },
    geri(E, N) {
      const x = N / k,
        y = (E - 5e5) / k;
      let u = x,
        v = y;
      be.forEach((b, i) => {
        const j = 2 * i + 2;
        u -= b * Math.sin(j * x) * Math.cosh(j * y);
        v -= b * Math.cos(j * x) * Math.sinh(j * y);
      });
      const h = Math.asin(Math.sin(u) / Math.cosh(v));
      let p = h;
      de.forEach((d, i) => (p += d * Math.sin((2 * i + 2) * h)));
      return [p / R, dom + Math.atan(Math.sinh(v) / Math.cos(u)) / R];
    },
  };
}
// Datum dönüşümü: projede parametre yoksa yaklaşık 3 parametre kullanılır (metre düzeyinde hata)
function datum(lat, lon, h, from, to, P = D.ayar?.helmert || [-87, -98, -121, 0, 0, 0, 0]) {
  if (from == to) return [lat, lon];
  // parametre verilmedi ve projede de yok: yaklaşık değer kullanılıyor
  if (arguments.length < 6 && !D.ayar?.helmert) datumUyar();
  const [X, Y, Z] = helmertUygula(xyzHesap(from, lat, lon, h), P, from != 'ED50');
  const [a2, f2] = ELL[to],
    e2 = f2 * (2 - f2),
    d = Math.hypot(X, Y);
  let q = Math.atan2(Z, d * (1 - e2));
  for (let i = 0; i < 6; i++) {
    const n = a2 / Math.sqrt(1 - e2 * Math.sin(q) ** 2);
    q = Math.atan2(Z + e2 * n * Math.sin(q), d);
  }
  return [q / R, Math.atan2(Y, X) / R];
}
function datumUyar() {
  if ($('#datum-uyari')) return;
  const u = document.createElement('button');
  u.id = 'datum-uyari';
  u.textContent = 'Yaklaşık datum dönüşümü (metre düzeyinde hata): parametre girin';
  u.style.cssText = 'background:#ffd34d;color:#222';
  u.onclick = () => datumParametre().catch((e) => bildir(e));
  $('header').append(u);
}
function sistem(s) {
  const m = s.toUpperCase().match(/^(ITRF|ED50)[ /]+(\d\d)[ /]+([36])$/);
  if (!m) throw 'Sistemi şöyle yazın: ITRF/33/3';
  return [m[1], +m[2], +m[3]];
}
// Türkiye'deki dilim orta meridyenleri: 3° için 27–45, 6° için 27–45 (6'şar)
const SISTEMLER = ['ITRF', 'ED50'].flatMap((d) => [
  ...[27, 30, 33, 36, 39, 42, 45].map((m) => `${d}/${m}/3`),
  ...[27, 33, 39, 45].map((m) => `${d}/${m}/6`),
]);
const sistemAlani = (ad, deger = D.ayar?.sistem || 'ITRF/33/3') => ({ ad, secenek: SISTEMLER, deger });
function uygula(fn, k = 1, don = 0) {
  mark();
  for (const e of D.e) {
    noktaDonustur(e, fn);
    if (e.r) e.r *= k;
    if (e.t == 'A') {
      e.a0 = norm(e.a0 + don);
      e.a1 = norm(e.a1 + don);
    }
    TUR[e.t]?.donustur?.(e, k, don);
  }
  sel.clear();
  refresh();
  fit();
}
async function datumDilim() {
  const v = await form('Tüm çizimi dönüştür', [
    sistemAlani('Mevcut sistem (datum/DOM/dilim)', D.ayar?.sistem || 'ED50/33/3'),
    sistemAlani('Hedef sistem'),
  ]);
  if (!v) return;
  const [d1, m1, w1] = sistem(v[0]),
    [d2, m2, w2] = sistem(v[1]),
    A = tm(d1, m1, w1),
    B = tm(d2, m2, w2);
  if (
    d1 != d2 &&
    !D.ayar?.helmert &&
    !(await onay(
      'Projede datum parametresi yok. Yaklaşık değerler kullanılırsa koordinatlarda metre düzeyinde hata olur; resmî işte kullanılamaz. Yine de dönüştürülsün mü?',
    ))
  )
    return;
  D.ayar = { ...D.ayar, sistem: v[1] };
  uygula((p) => {
    const g = datum(...A.geri(p[0], p[1]), p[2], d1, d2);
    return [...B.ileri(...g), p[2]];
  });
  if (d1 != d2 && !D.ayar?.helmert)
    bildir(
      'Datum dönüşümü yaklaşıktır (birkaç metre hata olabilir). Kadastro işinde ortak noktalarla dönüşümü kullanın.',
    );
}
async function helmert() {
  const v = await form('Ortak noktalarla dönüşüm', [
    'Ortak noktalar: eski=yeni, virgülle ayırın (ör. P1=N1, P2=N2, P3=N3)',
    { ad: 'Yöntem', secenek: ['Benzerlik', 'Afin'], deger: 'Benzerlik' },
  ]);
  if (!v) return;
  const c = v[0].split(',').map((s) => s.split('=').map((x) => nokta(x.trim())));
  if (c.length < 2 || c.some((x) => x.length != 2)) throw 'En az iki nokta çifti gerekli';
  const afin = v[1] == 'Afin';
  if (afin && c.length < 3) throw 'Afin dönüşüm için en az üç nokta çifti gerekli';
  const ort = (i) => [0, 1].map((j) => c.reduce((s, x) => s + x[i][j], 0) / c.length),
    o = ort(0),
    n = ort(1);
  let A = 0,
    B = 0,
    S = 0;
  for (const [p, q] of c) {
    const x = p[0] - o[0],
      y = p[1] - o[1],
      X = q[0] - n[0],
      Y = q[1] - n[1];
    A += x * X + y * Y;
    B += x * Y - y * X;
    S += x * x + y * y;
  }
  if (!S) throw 'Noktalar aynı yerde';
  let a = A / S,
    b = B / S,
    fn = (p) => [
      n[0] + a * (p[0] - o[0]) - b * (p[1] - o[1]),
      n[1] + b * (p[0] - o[0]) + a * (p[1] - o[1]),
      p[2],
    ];
  let olcek = Math.hypot(a, b),
    don = Math.atan2(b, a);
  if (afin) {
    const m = afinHesap(c, o, n);
    fn = m.fn;
    olcek = Math.sqrt(m.det);
    don = m.don;
  }
  const art = c.map(([p, q], i) => `${i + 1}. çift: ${dist(fn(p), q).toFixed(3)} m`).join('\n');
  if (
    await onay(
      'Artık hatalar:\n' +
        art +
        (c.length < (afin ? 4 : 3) ? '\n(Bu sayıda noktayla hata denetlenemez.)' : '') +
        (afin ? '\n(Afin: daire, yay ve yazılar yaklaşık dönüştürülür.)' : '') +
        '\n\nDönüşüm tüm çizime uygulansın mı?',
    )
  )
    uygula(fn, olcek, don);
}
// en küçük kareler afin: X = x·a1 + y·a2, Y = x·b1 + y·b2 (ağırlık merkezine göre)
function afinHesap(c, o, n) {
  let xx = 0,
    xy = 0,
    yy = 0,
    xX = 0,
    yX = 0,
    xY = 0,
    yY = 0;
  for (const [p, q] of c) {
    const x = p[0] - o[0],
      y = p[1] - o[1],
      X = q[0] - n[0],
      Y = q[1] - n[1];
    xx += x * x;
    xy += x * y;
    yy += y * y;
    xX += x * X;
    yX += y * X;
    xY += x * Y;
    yY += y * Y;
  }
  const d = xx * yy - xy * xy;
  if (!(d > 1e-8 * (xx + yy) ** 2)) throw 'Noktalar bir doğru üzerinde; afin dönüşüm hesaplanamaz';
  const a1 = (xX * yy - yX * xy) / d,
    a2 = (yX * xx - xX * xy) / d,
    b1 = (xY * yy - yY * xy) / d,
    b2 = (yY * xx - xY * xy) / d,
    det = a1 * b2 - a2 * b1;
  if (!(det > 0)) throw 'Nokta çiftleri ters veya yanlış eşleşmiş';
  return {
    det,
    don: Math.atan2(b1, a1),
    fn: (p) => [n[0] + a1 * (p[0] - o[0]) + a2 * (p[1] - o[1]), n[1] + b1 * (p[0] - o[0]) + b2 * (p[1] - o[1]), p[2]],
  };
}
const xml = (s) =>
  String(s).replace(
    /[<>&"]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c],
  );
function parcalar(e) {
  if (TUR[e.t]?.parcalar) return TUR[e.t].parcalar(e);
  if (!e.r) return e.closed ? [...e.p, e.p[0]] : e.p;
  const a = e.t == 'C' ? 0 : e.a0,
    s = e.t == 'C' ? TAU : norm(e.a1 - e.a0);
  return Array.from({ length: 73 }, (_, i) => [
    e.p[0][0] + e.r * Math.cos(a + (s * i) / 72),
    e.p[0][1] + e.r * Math.sin(a + (s * i) / 72),
    0,
  ]);
}
async function kml() {
  const v = await form('KML ver', [sistemAlani('Çizimin sistemi')]);
  if (!v) return;
  const [d, m, w] = sistem(v[0]),
    P = tm(d, m, w),
    co = (p) => {
      const g = datum(...P.geri(p[0], p[1]), p[2] || 0, d, 'ITRF');
      return g[1].toFixed(8) + ',' + g[0].toFixed(8);
    };
  down(
    'cizim.kml',
    '<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>' +
      blokDuz(D.e)
        .filter((e) => layer(e.layer).v && e.t != 'TB' && e.t != 'R')
        .map(
          (e) =>
            `<Placemark><name>${xml(e.name || e.text || e.layer)}</name>` +
            (e.acik || e.sinif ? `<description>${xml([e.sinif, e.acik].filter(Boolean).join(': '))}</description>` : '') +
            (e.t == 'P' || e.t == 'T'
              ? `<Point><coordinates>${co(e.p[0])}</coordinates></Point>`
              : e.closed || e.t == 'C'
                ? `<Polygon><outerBoundaryIs><LinearRing><coordinates>${parcalar(e).map(co).join(' ')}</coordinates></LinearRing></outerBoundaryIs>${(e.delik || []).map((h) => `<innerBoundaryIs><LinearRing><coordinates>${[...h, h[0]].map(co).join(' ')}</coordinates></LinearRing></innerBoundaryIs>`).join('')}</Polygon>`
                : `<LineString><coordinates>${parcalar(e).map(co).join(' ')}</coordinates></LineString>`) +
            '</Placemark>',
        )
        .join('') +
      '</Document></kml>',
  );
}
const BASKI_KAGIT = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };

// görünür objeleri w × h mm alana sığdıran yuvarlak ölçek ve orta nokta
function paftaSigdir(w, h) {
  const min = [Infinity, Infinity],
    max = [-Infinity, -Infinity],
    gez = (c) => {
      if (typeof c[0] != 'number') return c.forEach(gez);
      for (const i of [0, 1]) {
        min[i] = Math.min(min[i], c[i]);
        max[i] = Math.max(max[i], c[i]);
      }
    };
  for (const f of geoNesneleri()) gez(f.geometry.coordinates);
  if (min[0] > max[0]) throw 'Sığdırılacak obje yok';
  const gerek = Math.max(((max[0] - min[0]) * 1000) / (w * 0.95), ((max[1] - min[1]) * 1000) / (h * 0.95), 1);
  let kat = 1;
  while (kat * 10 < gerek) kat *= 10;
  const o = [1, 2, 2.5, 5, 10].map((n) => n * kat).find((n) => n >= gerek);
  return { o, merkez: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2] };
}

// beyaz kâğıtta görünmeyecek kadar açık renkler siyah basılır
function baskiRengi(c) {
  if (!/^#[0-9a-f]{6}$/i.test(c)) return '#000000';
  const [r, y, m] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return 0.3 * r + 0.59 * y + 0.11 * m > 200 ? '#000000' : c;
}
// YD: ekranda iki köşeyle seçilen baskı alanı (oturum boyunca geçerli)
let baskiAlani = null;
Object.assign(TOOLS, { BA: ['Baskı alanı seç', 'Alanın iki karşı köşesini verin'] });
ARAC.BA = (p) => {
  pts.push([p[0], p[1], p[2] || 0]);
  if (pts.length == 2) {
    const [a, b] = pts;
    pts = [];
    if (a[0] != b[0] && a[1] != b[1]) {
      baskiAlani = [a, b];
      setTool('sec');
      $('#hint').textContent = 'Baskı alanı seçildi; Pafta / PDF ile yazdırın';
    } else $('#hint').textContent = 'Köşeler aynı hizada olamaz';
  }
  draw();
};
const COK_PAFTA = 'seçilen alan (çok paftalı)';
// alanı aynı ölçekte paftalara böler (Y: en, X: boy); sıra kuzeybatıdan satır satır
function paftaMerkezleri([a, b], en, boy) {
  const y0 = Math.min(a[0], b[0]),
    x1 = Math.max(a[1], b[1]),
    ny = Math.ceil(Math.abs(b[0] - a[0]) / en - 1e-9),
    nx = Math.ceil(Math.abs(b[1] - a[1]) / boy - 1e-9);
  if (ny * nx > 50) throw `Bu ölçekte ${ny * nx} pafta çıkıyor (en çok 50); ölçek paydasını büyütün`;
  return Array.from({ length: nx }, (_, i) => Array.from({ length: ny }, (_, j) => [y0 + (j + 0.5) * en, x1 - (i + 0.5) * boy])).flat();
}
// YD: kalem tablosu. Ekran rengi → baskı kalınlığı (mm) ve baskı rengi; proje ile saklanır
const kalem = (e) => D.ayar?.kalem?.[String(e.renk || layer(e.layer).c).toLowerCase()];
const KALEM_RENK = { siyah: '#000000', gri: '#808080', kırmızı: '#ff0000', mavi: '#0000ff' };
async function kalemTablosu() {
  const tablo = D.ayar?.kalem || {},
    renkler = [...new Set([...D.ly.map((l) => l.c), ...D.e.map((e) => e.renk).filter(Boolean)].map((c) => String(c).toLowerCase()))],
    v = await form('Kalem tablosu', [
      {
        ad: 'Ekran rengi (tabakaları)',
        secenek: renkler.map((c) => `${c} (${D.ly.filter((l) => l.c.toLowerCase() == c).map((l) => l.n).join(', ') || 'obje rengi'})${tablo[c] ? ` = ${tablo[c].kal} mm` : ''}`),
      },
      { ad: 'Kalınlık mm (boş = kaydı sil)', bos: true },
      { ad: 'Baskı rengi', secenek: Object.keys(KALEM_RENK) },
    ]);
  if (!v) return;
  const c = v[0].split(' ')[0],
    kal = Number(String(v[1]).replace(',', '.'));
  if (v[1] && !(kal > 0 && kal <= 5)) return bildir('Kalınlık 0 ile 5 mm arasında olmalı.');
  D.ayar ||= {};
  D.ayar.kalem ||= {};
  if (v[1]) D.ayar.kalem[c] = { kal, renk: KALEM_RENK[v[2]] };
  else delete D.ayar.kalem[c];
}

async function pafta() {
  const v = await form('Pafta', [
    { ad: 'Ölçek paydası (ör. 1000; 0 = tüm çizimi sığdır)', deger: D.ayar?.olcek || 1000 },
    { ad: 'Kâğıt', secenek: Object.keys(BASKI_KAGIT) },
    'Pafta başlığı',
    { ad: 'Yön', secenek: ['dikey', 'yatay'] },
    { ad: 'Renk', secenek: ['siyah-beyaz', 'tabaka renkleri', 'kalem tablosu'] },
    { ad: 'Baskı alanı', secenek: ['ekran ortası', ...(baskiAlani ? ['seçilen alan', COK_PAFTA] : [])], deger: baskiAlani ? 'seçilen alan' : 'ekran ortası' },
  ]);
  if (!v) return;
  const kagit = BASKI_KAGIT[v[1].toUpperCase()] ? v[1].toUpperCase() : 'A4',
    yatay = v[3] == 'yatay',
    // kâğıttan 10 mm kenar boşluğu düşülür
    [W_, H_] = (yatay ? [...BASKI_KAGIT[kagit]].reverse() : BASKI_KAGIT[kagit]).map((n) => n - 20),
    h = H_ - 20;
  let o = num_(v[0]),
    merkez = [view.y, view.x];
  if (v[5] == 'seçilen alan' && baskiAlani) {
    const [a, b] = baskiAlani;
    merkez = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // ölçek 0: alan kâğıda sığdırılır
    if (o === 0) o = Math.ceil(Math.max((Math.abs(b[0] - a[0]) * 1000) / W_, (Math.abs(b[1] - a[1]) * 1000) / h));
  } else if (o === 0 && v[5] != COK_PAFTA) ({ o, merkez } = paftaSigdir(W_, h));
  if (!(o > 0)) throw v[5] == COK_PAFTA ? 'Çok paftalı baskı için ölçek paydası girin' : 'Ölçek sıfırdan büyük olmalı';
  const merkezler = v[5] == COK_PAFTA && baskiAlani ? paftaMerkezleri(baskiAlani, (W_ * o) / 1000, (h * o) / 1000) : [merkez];
  const mm = (p) => [((p[0] - merkez[0]) * 1000) / o + W_ / 2, h / 2 - ((p[1] - merkez[1]) * 1000) / o];
  const ciz = () => {
  let s = '';
  for (const e of D.e.flatMap((o) => (o.t == 'I' ? blokObjeleri(o) : o.t == 'TB' ? tabloObjeleri(o) : o.olcu ? olcuObjeleri(o) : [o])).sort((a, b) => (b.t == 'R') - (a.t == 'R'))) {
    if (!layer(e.layer).v || layer(e.layer).yazdir === false || e.gizli) continue;
    const [x, y] = mm(e.p[0]),
      bas = s.length;
    if (e.t == 'P')
      s +=
        `<path d="M${x - 1} ${y}h2M${x} ${y - 1}v2"/><text x="${x + 1}" y="${y - 1}">${xml(e.name || '')}</text>` +
        (e.sem ? `<path transform="translate(${x} ${y}) scale(.35)" d="${SEM[e.sem]}"/>` : '');
    else if (e.t == 'R') {
      const w = (e.w * 1000) / o,
        yk = (e.yuk * 1000) / o;
      if (resimGecerli(D.resim?.[e.rid])) {
        // kırpma: birim kareye serilen resmin yalnız görünen dikdörtgeni; ayna: merkeze göre düşey çevirme
        const [x0, y0, x1, y1] = resimKirpim(e);
        s += `<g opacity="${(Number(e.saydam ?? 100) || 100) / 100}" transform="translate(${x} ${y}) rotate(${-(e.rot || 0) * 0.9}) scale(1 ${e.ayna ? -1 : 1})"><svg x="${-w / 2}" y="${-yk / 2}" width="${w}" height="${yk}" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" preserveAspectRatio="none"><image href="${xml(D.resim[e.rid])}" width="1" height="1" preserveAspectRatio="none"/></svg></g>`;
      }
    } else if (e.t == 'T')
      s += e.text
        .split('\n')
        .map(
          (t, i) =>
            `<text transform="translate(${x} ${y}) rotate(${-(e.rot || 0) * 0.9}) scale(${Number(e.gen) || 1} 1)" y="${i * 1.4}em" text-anchor="${{ orta: 'middle', sağ: 'end' }[e.hiza] || 'start'}" style="font-family:${xml(e.font || 'sans-serif')}${e.h ? `;font-size:${(e.h * 1000) / o}px` : ''}">${xml(t)}</text>`,
        )
        .join('');
    else {
      const et = etiket(e);
      if (et) {
        const [a, b] = mm(et.p);
        s += `<text x="${a}" y="${b}" text-anchor="middle">${xml(et.text)}</text>`;
      }
      s += `<polyline style="stroke-width:${(v[4] == 'kalem tablosu' && Number(kalem(e)?.kal)) || 0.2 * (e.kal || layer(e.layer).kal || 1)};stroke-dasharray:${(DASH[e.tip || layer(e.layer).tip] || []).map((n) => n / 4)}" points="${parcalar(
        e,
      )
        .map((p) => mm(p).join(','))
        .join(' ')}"/>`;
      if (taramaDortgenleri(e).length)
        s += `<path style="fill:#999;fill-opacity:.5;stroke:none" fill-rule="evenodd" d="${halkalar(taramaSiniri(e))
          .map((h) => 'M' + h.map((p) => mm(p).join(' ')).join('L') + 'Z')
          .join('')}"/>`;
      for (const [a, b] of taramaCizgileri(e))
        s += `<polyline style="stroke-width:0.1" points="${mm(a).join(',')} ${mm(b).join(',')}"/>`;
      for (const o of liderObjeleri(e)) {
        if (o.t == 'L') s += `<polyline style="stroke-width:0.2" points="${o.p.map((p) => mm(p).join(',')).join(' ')}"/>`;
        else {
          const [a, b] = mm(o.p[0]),
            h = Math.abs(mm([o.p[0][0], o.p[0][1] + o.h])[1] - b);
          s += `<text x="${a}" y="${b}" font-size="${h}" text-anchor="${o.hiza ? 'end' : 'start'}">${o.text.split('\n').map((t, i) => `<tspan x="${a}" dy="${i ? h * 1.4 : 0}">${xml(t)}</tspan>`).join('')}</text>`;
        }
      }
      for (const h of e.delik || [])
        s += `<polygon style="fill:none;stroke-width:${0.2 * (e.kal || layer(e.layer).kal || 1)}" points="${h.map((p) => mm(p).join(',')).join(' ')}"/>`;
    }
    const renk = v[4] == 'tabaka renkleri' ? baskiRengi(e.renk || layer(e.layer).c) : v[4] == 'kalem tablosu' && (kalem(e)?.renk || '#000000');
    if (renk) s = s.slice(0, bas) + `<g style="stroke:${xml(renk)}">${s.slice(bas)}</g>`;
  }
  return s;
  };
  const sayfalar = merkezler.map((m, i) => {
    merkez = m;
    const no = merkezler.length > 1 ? ` | Pafta ${i + 1}/${merkezler.length}` : '';
    let s = ciz();
    // CK-02: ek ölçekli pencereler (ilk sayfaya)
    if (!i)
      for (const p of D.ayar?.pencereler || []) {
        const ana = [merkez, o];
        merkez = [p.y, p.x];
        o = p.o;
        const g = Math.min(p.en, W_ / 2),
          y = Math.min(p.boy, h / 2),
          sol = p.yer.startsWith('sol') ? 0 : W_ - g,
          ust = p.yer.endsWith('üst') ? 0 : h - y,
          kutu = `x="${W_ / 2 - g / 2}" y="${h / 2 - y / 2}" width="${g}" height="${y}"`;
        s += `<svg x="${sol}" y="${ust}" width="${g}" height="${y}" viewBox="${W_ / 2 - g / 2} ${h / 2 - y / 2} ${g} ${y}"><rect ${kutu} style="fill:#fff"/>${ciz()}<rect ${kutu}/><text x="${W_ / 2 - g / 2 + 2}" y="${h / 2 + y / 2 - 2}">1/${p.o}</text></svg>`;
        [merkez, o] = ana;
      }
    return { s, no };
  });
  const pts_ = D.e.filter((e) => e.t == 'P' && layer(e.layer).v && layer(e.layer).yazdir !== false);
  $('#pafta')?.remove();
  const d = document.createElement('div');
  d.id = 'pafta';
  d.innerHTML =
    `<style>@page{size:${kagit} ${yatay ? 'landscape' : 'portrait'};margin:10mm}</style>` +
    sayfalar
      .map((p, i) => `<div${i ? ' style="break-before:page"' : ''}><svg width="${W_}mm" height="${h}mm" viewBox="0 0 ${W_} ${h}">${p.s}${paftaEk(W_, h, o)}<rect width="${W_}" height="${h}"/></svg><p><b>${xml(v[2])}</b> | Ölçek 1/${o} | Kuzey yukarıda | ${new Date().toLocaleDateString('tr')} | Emvalis CAD (beta)${p.no}</p></div>`)
      .join('') +
    lejant() +
    (pts_.length
      ? '<table><tr><th>Nokta<th>Y<th>X<th>Z</tr>' +
        pts_
          .map((e) => `<tr><td>${xml(e.name || '')}<td>${e.p[0].map(f3).join('<td>')}</tr>`)
          .join('') +
        '</table>'
      : '');
  document.body.append(d);
  baskiOnizle(d);
}
const bar2 = document.createElement('div');
bar2.id = 'cikti';
$('main').before(bar2);
for (const [n, f] of [
  ['Datum / dilim dönüşümü', datumDilim],
  ['Ortak noktayla dönüşüm', helmert],
  ['KML ver', kml],
  ['Pafta / PDF', pafta],
]) {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick = () => f().catch((e) => bildir(e));
  bar2.append(b);
}
