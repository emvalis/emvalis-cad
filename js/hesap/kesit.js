// TM: üçgen modelden seçili çizgi boyunca boy kesit. Model doğrusal parçalı olduğundan
// yalnız üçgen kenarlarıyla kesişimler ve çizgi köşeleri yeterlidir
function ucgenKotu(ucgenler, y, x) {
  for (const [a, b, c] of ucgenler) {
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (!d) continue;
    const u = ((b[1] - c[1]) * (y - c[0]) + (c[0] - b[0]) * (x - c[1])) / d,
      v = ((c[1] - a[1]) * (y - c[0]) + (a[0] - c[0]) * (x - c[1])) / d;
    if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) return u * a[2] + v * b[2] + (1 - u - v) * c[2];
  }
  return null;
}

// dönüş: kesintisiz parçalar; her nokta [kilometraj, kot]. Model dışında kalan kısım parçayı böler
function kesitHesapla(hat, ucgenler) {
  const parcaL = [];
  let km = 0,
    son = null;
  for (let i = 1; i < hat.length; i++) {
    const A = hat[i - 1],
      dy = hat[i][0] - A[0],
      dx = hat[i][1] - A[1],
      boy = Math.hypot(dy, dx);
    if (!boy) continue;
    const t = [0, 1];
    for (const u of ucgenler)
      for (let k = 0; k < 3; k++) {
        const p = u[k],
          q = u[(k + 1) % 3],
          ey = q[0] - p[0],
          ex = q[1] - p[1],
          d = dy * ex - dx * ey;
        if (!d) continue;
        const s = ((p[0] - A[0]) * ex - (p[1] - A[1]) * ey) / d,
          r = ((p[0] - A[0]) * dx - (p[1] - A[1]) * dy) / d;
        if (s > 0 && s < 1 && r >= -1e-9 && r <= 1 + 1e-9) t.push(s);
      }
    t.sort((a, b) => a - b);
    const sirali = t.filter((v, n) => !n || v - t[n - 1] > 1e-9),
      nokta = (s) => [km + s * boy, ucgenKotu(ucgenler, A[0] + s * dy, A[1] + s * dx)];
    for (let n = 1; n < sirali.length; n++) {
      if (nokta((sirali[n - 1] + sirali[n]) / 2)[1] == null) {
        son = null;
        continue;
      }
      if (!son) parcaL.push((son = [nokta(sirali[n - 1])]));
      son.push(nokta(sirali[n]));
    }
    km += boy;
  }
  return parcaL;
}

async function boyKesit() {
  const hatlar = [...sel].filter((e) => e.t == 'L' && !e.ucgen),
    ucgenler = D.e.filter((e) => e.ucgen && layer(e.layer).v).map((e) => e.p.slice(0, 3));
  if (hatlar.length != 1) throw 'Kesit hattı olarak tek bir çizgi seçin';
  if (!ucgenler.length) throw 'Önce “Üçgen model” oluşturun';
  const v = await form('Boy kesit', [{ ad: 'Düşey abartı', deger: 10 }]);
  if (!v) return;
  const abart = num_(v[0]);
  if (!(abart > 0)) throw 'Abartı sıfırdan büyük olmalı';
  const parcaL = kesitHesapla(parcalar(hatlar[0]), ucgenler);
  if (!parcaL.length) throw 'Seçili çizgi modelin üzerinden geçmiyor';
  const ad = 'KESIT';
  if (D.ly.some((l) => l.n == ad && l.kilit)) throw `“${ad}” tabakası kilitli`;
  mark();
  if (!D.ly.some((l) => l.n == ad)) D.ly.push({ n: ad, c: '#00ffff', v: true });
  const hepsi = parcaL.flat(),
    kotlar = hepsi.map((p) => p[1]),
    alt = Math.floor(Math.min(...kotlar)),
    kose = ucgenler.flat(),
    onceki = D.e.filter((e) => e.layer == ad).flatMap((e) => e.p.map((p) => p[1])),
    // model sağına; önceki kesitlerin altına
    y0 = Math.max(...kose.map((p) => p[0])) + 20,
    x0 = onceki.length ? Math.min(...onceki) - (Math.max(...kotlar) - alt) * abart - 20 : Math.min(...kose.map((p) => p[1])),
    yer = ([km, z]) => [y0 + km, x0 + (z - alt) * abart, 0],
    uzun = Math.max(...hepsi.map((p) => p[0]));
  for (const p of parcaL) D.e.push({ t: 'L', layer: ad, p: p.map(yer) });
  D.e.push({ t: 'L', layer: ad, p: [[y0, x0, 0], [y0 + uzun, x0, 0]] });
  D.e.push({ t: 'T', layer: ad, p: [[y0, x0 - 4, 0]], h: 2, text: `Boy kesit  L=${uzun.toFixed(2)} m  taban kotu ${alt}  en yüksek ${Math.max(...kotlar).toFixed(2)}  düşey ×${abart}` });
  refresh();
  down('boy-kesit.csv', '\ufeffKilometraj;Kot\r\n' + hepsi.map((p) => `${p[0].toFixed(3)};${p[1].toFixed(3)}`).join('\r\n'));
}
komutEkle('Hesap', 'Boy kesit', boyKesit, 'Hesap', 'Arazi modeli');
