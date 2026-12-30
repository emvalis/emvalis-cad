// AZ-03: seçili çizgi boyunca üçgen modelden en kesitler (yol projelendirme içermez)
function enkesitHesapla(hat, ucgenler, ara, sol, sag) {
  const boylar = hat.slice(1).map((p, i) => dist(hat[i], p)),
    toplam = boylar.reduce((a, b) => a + b, 0),
    kmler = [];
  if (toplam / ara > 500) throw 'En çok 500 kesit; aralığı büyütün';
  for (let k = 0; k < toplam - 1e-6; k += ara) kmler.push(k);
  kmler.push(toplam);
  return kmler.map((km) => {
    let i = 0,
      kalan = km;
    while (i < boylar.length - 1 && (kalan > boylar[i] || !boylar[i])) kalan -= boylar[i++];
    const A = hat[i],
      B = hat[i + 1],
      t = kalan / boylar[i],
      dy = (B[0] - A[0]) / boylar[i],
      dx = (B[1] - A[1]) / boylar[i],
      P = [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])],
      // ilerleme yönüne göre sağ dik: (dx, -dy)
      kesit = [[P[0] - dx * sol, P[1] + dy * sol], [P[0] + dx * sag, P[1] - dy * sag]],
      // yalnız kesit hattının çevresindeki üçgenler (hız)
      yakin = ucgenler.filter((u) =>
        [0, 1].every((e) => Math.max(u[0][e], u[1][e], u[2][e]) >= Math.min(kesit[0][e], kesit[1][e]) - 1e-6 && Math.min(u[0][e], u[1][e], u[2][e]) <= Math.max(kesit[0][e], kesit[1][e]) + 1e-6),
      );
    return { km, parcaL: kesitHesapla(kesit, yakin).map((p) => p.map(([u, z]) => [u - sol, z])) };
  });
}

async function enKesit() {
  const hatlar = [...sel].filter((e) => e.t == 'L' && !e.ucgen),
    ucgenler = D.e.filter((e) => e.ucgen && layer(e.layer).v).map((e) => e.p.slice(0, 3));
  if (hatlar.length != 1) throw 'Kesit hattı olarak tek bir çizgi seçin';
  if (!ucgenler.length) throw 'Önce “Üçgen model” oluşturun';
  const v = await form('En kesitler', [
    { ad: 'Kesit aralığı (m)', deger: 20, hatirla: true },
    { ad: 'Sol genişlik (m)', deger: 15, hatirla: true },
    { ad: 'Sağ genişlik (m)', deger: 15, hatirla: true },
    { ad: 'Düşey abartı', deger: 1 },
  ]);
  if (!v) return;
  const [ara, sol, sag, abart] = v.map(num_);
  if (!(ara > 0 && sol >= 0 && sag >= 0 && sol + sag > 0 && abart > 0)) throw 'Değerler geçersiz';
  const K = enkesitHesapla(parcalar(hatlar[0]), ucgenler, ara, sol, sag).filter((k) => k.parcaL.length);
  if (!K.length) throw 'Kesitler modelin dışında kalıyor';
  const ad = 'ENKESIT';
  if (D.ly.some((l) => l.n == ad && l.kilit)) throw `“${ad}” tabakası kilitli`;
  const kotlar = K.flatMap((k) => k.parcaL.flat().map((p) => p[1])),
    enAlt = Math.min(...kotlar),
    boy = (Math.max(...kotlar) - enAlt) * abart,
    h = Math.max((sol + sag) / 40, 0.5),
    gen = sol + sag + 12 * h,
    yuk = boy + 10 * h,
    enbuyuk = (dizi) => dizi.reduce((a, b) => Math.max(a, b), -Infinity),
    // modelin ve önceki kesitlerin sağına
    y0 = enbuyuk(D.e.filter((e) => e.ucgen || e.layer == ad).flatMap((e) => e.p.map((p) => p[0]))) + 20 + sol,
    x0 = -enbuyuk(ucgenler.flat().map((p) => -p[1])),
    liste = [],
    satir = ['Kilometraj;Uzaklık (sol -);Kot'];
  K.forEach((k, i) => {
    const oy = y0 + Math.floor(i / 6) * gen,
      ox = x0 + (i % 6) * yuk,
      alt = Math.floor(Math.min(...k.parcaL.flat().map((p) => p[1]))),
      taban = ox + 4 * h,
      yer = ([u, z]) => [oy + u, taban + (z - Math.floor(enAlt)) * abart - (alt - Math.floor(enAlt)) * abart, 0],
      yazi = (u, x, text) => liste.push({ t: 'T', layer: ad, p: [[oy + u, x, 0]], h, text, hiza: 'orta' });
    for (const p of k.parcaL) liste.push({ t: 'L', layer: ad, p: p.map(yer) });
    liste.push({ t: 'L', layer: ad, p: [[oy - sol, taban, 0], [oy + sag, taban, 0]] }, { t: 'L', layer: ad, tip: 'kesik', p: [[oy, taban, 0], [oy, taban + boy, 0]] });
    const eksen = k.parcaL.flat().reduce((a, b) => (Math.abs(b[0]) < Math.abs(a[0]) ? b : a));
    yazi(0, ox + 2 * h, `Km ${k.km.toFixed(2)}  taban ${alt}${Math.abs(eksen[0]) < 1e-6 ? `  eksen ${eksen[1].toFixed(2)}` : ''}`);
    for (const p of k.parcaL.flat()) satir.push(`${k.km.toFixed(3)};${p[0].toFixed(3)};${p[1].toFixed(3)}`);
  });
  mark();
  if (!D.ly.some((l) => l.n == ad)) D.ly.push({ n: ad, c: '#00ffff', v: true });
  D.e.push(...liste);
  refresh();
  down('en-kesitler.csv', '\ufeff' + satir.join('\r\n'));
  bildir(`${K.length} en kesit çizildi`);
}
komutEkle('Hesap', 'En kesit', enKesit, 'Hesap', 'Arazi modeli');
