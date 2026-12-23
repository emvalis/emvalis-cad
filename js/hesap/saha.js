// G1 takeometri karnesi, G2 aplikasyon krokisi, G3 yan nokta / prizmatik
const DUNYA_R = 6373000,
  KIRILMA = 0.13;
const tr = (n, h = 3) => n.toFixed(h).replace(/^-(?=[0.]+$)/, '').replace('.', ',');
const satirlar = (s) =>
  s
    .split('\n')
    .map((r, i) => ({ no: i + 1, a: r.trim().split(/[\s;]+/) }))
    .filter((r) => r.a[0]);
// hepsi hesaplanıp denetlendikten sonra tek adımda eklenir
function noktalariEkle(liste) {
  const ad = new Set(D.e.filter((e) => e.t == 'P').map((e) => String(e.name)));
  for (const n of liste) {
    if (ad.has(n.name)) throw `“${n.name}” adlı nokta zaten var. Hiçbir nokta eklenmedi.`;
    ad.add(n.name);
  }
  mark();
  layer(cur);
  D.e.push(...liste.map((n) => ({ t: 'P', layer: cur, ...n })));
  refresh();
  fit();
}

// satır: ad yatayAçı düşeyAçı eğikMesafe reflektörY [kod]
function takeometriHesap(durulan, aletY, bakilan, geriAci, metin) {
  const yon = semt(durulan, bakilan) - geriAci,
    z0 = durulan[2] || 0;
  return satirlar(metin).map(({ no, a }) => {
    if (a.length < 5) throw `${no}. satır eksik: ad, yatay açı, düşey açı, eğik mesafe, reflektör yüksekliği`;
    let [hz, v, s, t] = a.slice(1, 5).map(num_);
    // II. dürbün durumu
    if (v > 200) [v, hz] = [400 - v, hz - 200];
    if (!(v > 0 && v < 200 && s > 0)) throw `${no}. satırda düşey açı veya mesafe geçersiz`;
    const yatay = s * Math.sin(v * G),
      dh = s * Math.cos(v * G) + aletY - t + ((1 - KIRILMA) * yatay * yatay) / (2 * DUNYA_R),
      p = git(durulan, yon + hz, yatay);
    p[2] = z0 + dh;
    return { name: a[0], p: [p], ...(a[5] && { kod: a.slice(5).join(' ') }) };
  });
}
async function takeometri() {
  const v = await form('Takeometri karnesi (açılar grad)', [
    'Durulan nokta',
    { ad: 'Alet yüksekliği (m)', deger: '1.500' },
    'Bakılan nokta',
    { ad: 'Bakılan noktaya okunan yatay açı', deger: '0.0000' },
    { ad: 'Her satır: ad, yatay açı, düşey açı, eğik mesafe, reflektör yüks., [kod]', cok: true },
  ]);
  if (!v) return;
  const l = takeometriHesap(nokta(v[0]), num_(v[1]), nokta(v[2]), num_(v[3]), v[4]);
  noktalariEkle(l);
  bildir(`${l.length} nokta hesaplandı ve “${cur}” tabakasına eklendi.`);
}

// satır: ad dikAyak dikBoy (sağ +, sol -)
function yanNoktaHesap(A, B, olculen, metin) {
  const boy = dist(A, B);
  if (boy < 0.001) throw 'Taban doğrusunun uçları aynı';
  const k = olculen > 0 ? boy / olculen : 1,
    u = [(B[0] - A[0]) / boy, (B[1] - A[1]) / boy];
  return satirlar(metin).map(({ no, a }) => {
    if (a.length < 2) throw `${no}. satır eksik: ad, dik ayak, [dik boy]`;
    const ayak = num_(a[1]) * k,
      dik = a[2] ? num_(a[2]) * k : 0,
      kot = !dik && A[2] && B[2] ? A[2] + ((B[2] - A[2]) * ayak) / boy : 0;
    return { name: a[0], p: [[A[0] + u[0] * ayak + u[1] * dik, A[1] + u[1] * ayak - u[0] * dik, kot]] };
  });
}
async function yanNokta() {
  const v = await form('Yan nokta / prizmatik hesap', [
    'Taban başlangıcı (nokta adı veya Y,X)',
    'Taban sonu',
    { ad: 'Arazide ölçülen taban boyu (0: kullanma)', deger: '0' },
    { ad: 'Her satır: ad, dik ayak, dik boy (sağ +, sol -)', cok: true },
  ]);
  if (!v) return;
  noktalariEkle(yanNoktaHesap(nokta(v[0]), nokta(v[1]), num_(v[2]), v[3]));
}
async function dikKoordinat() {
  const s = [...sel].filter((e) => e.t == 'P');
  if (!s.length) throw 'Önce noktaları seçin';
  const v = await form(`Dik ayak / dik boy (${s.length} nokta)`, ['Taban başlangıcı', 'Taban sonu']);
  if (!v) return;
  const A = nokta(v[0]),
    B = nokta(v[1]),
    boy = dist(A, B);
  if (boy < 0.001) throw 'Taban doğrusunun uçları aynı';
  const u = [(B[0] - A[0]) / boy, (B[1] - A[1]) / boy],
    r = s.map((e) => {
      const y = e.p[0][0] - A[0],
        x = e.p[0][1] - A[1];
      return [e.name, tr(y * u[0] + x * u[1]), tr(y * u[1] - x * u[0])];
    });
  down('dik-koordinat.csv', '\ufeff' + [['Nokta', 'Dik ayak', 'Dik boy'], ...r].map((x) => x.join(';')).join('\r\n'));
}

function aplikasyonHesap(D0, B0, hedefler) {
  const yon = semt(D0, B0);
  return hedefler.map(([ad, p]) => {
    const s = semt(D0, p);
    return { ad, p, semt: s, aci: (s - yon + 400) % 400, yatay: dist(D0, p) };
  });
}
async function aplikasyonKrokisi() {
  const v = await form('Aplikasyon krokisi ve çizelgesi', [
    'Durulan nokta',
    'Bakılan nokta (açı sıfırlanır)',
    {
      ad: 'Aplike edilecek nokta adları (boşlukla)',
      cok: true,
      deger: [...sel].filter((e) => e.t == 'P').map((e) => e.name).join(' '),
    },
  ]);
  if (!v) return;
  const A = nokta(v[0]),
    B = nokta(v[1]),
    l = aplikasyonHesap(
      A,
      B,
      v[2].split(/[\s;]+/).filter(Boolean).map((ad) => [ad, nokta(ad)]),
    );
  const csv = [
    ['Durulan', v[0], 'Bakılan', v[1], 'Mesafe', tr(dist(A, B))],
    ['Nokta', 'Y', 'X', 'Semt (g)', 'Açı (g)', 'Yatay mesafe (m)'],
    ...l.map((r) => [r.ad, tr(r.p[0]), tr(r.p[1]), tr(r.semt, 4), tr(r.aci, 4), tr(r.yatay)]),
  ];
  mark();
  const n = 'APLİKASYON';
  layer(n);
  for (const r of [{ p: B, yazi: 'Bakılan: 0,0000g' }, ...l.map((r) => ({ p: r.p, yazi: `${r.ad}: ${tr(r.aci, 4)}g / ${tr(r.yatay, 2)} m` }))]) {
    let rot = (Math.atan2(r.p[1] - A[1], r.p[0] - A[0]) * 200) / Math.PI;
    // yazı baş aşağı gelmesin
    if (rot > 100) rot -= 200;
    if (rot < -100) rot += 200;
    D.e.push({ t: 'L', layer: n, tip: 'kesik', p: [[...A], [...r.p]] });
    D.e.push({ t: 'T', layer: n, p: [lerp(A, r.p, 0.55)], text: r.yazi, rot, hiza: 'orta' });
  }
  refresh();
  down('aplikasyon-cizelgesi.csv', '\ufeff' + csv.map((x) => x.join(';')).join('\r\n'));
}

komutEkle('Hesap', 'Takeometri karnesi', takeometri, 'Hesap', 'Saha');
komutEkle('Hesap', 'Yan nokta / prizmatik', yanNokta, 'Hesap', 'Saha');
komutEkle('Hesap', 'Dik ayak / dik boy', dikKoordinat, 'Hesap', 'Saha');
komutEkle('Hesap', 'Aplikasyon krokisi', aplikasyonKrokisi, 'Hesap', 'Saha');
