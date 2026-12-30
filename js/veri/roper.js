// CK-04: röper krokisi ve nokta protokol föyü (A4). p[0] = Y (sağa), p[1] = X (yukarı)
async function roperFoyu() {
  const secili = [...sel].find((e) => e.t == 'P');
  const v = await form('Röper krokisi / protokol föyü', [
    { ad: 'Nokta adı', deger: secili?.name || '' },
    { ad: 'Röper noktaları (ad, boşlukla; 2-6 adet)' },
    { ad: 'İl / İlçe / Mahalle', bos: true, hatirla: true },
    { ad: 'Tesis cinsi', bos: true, hatirla: true },
    { ad: 'Yapan', bos: true, hatirla: true },
    { ad: 'Açıklama', bos: true, cok: true },
  ]);
  if (!v) return;
  const P = nokta(v[0].trim()),
    adlar = v[1].split(/[\s;,]+/).filter(Boolean);
  if (adlar.length < 2 || adlar.length > 6) throw '2 ile 6 arasında röper noktası girin';
  const r = adlar.map((ad) => {
    const p = nokta(ad);
    if (!(dist(P, p) > 0)) throw `${ad} röperi nokta ile aynı yerde`;
    return { ad, p, m: dist(P, p), s: semt(P, p) };
  });
  const enUzak = Math.max(...r.map((x) => x.m)),
    mm = (p) => [95 + ((p[0] - P[0]) * 55) / enUzak, 120 - ((p[1] - P[1]) * 55) / enUzak],
    yazi = (x, y, t, boy = 3.2, hiza = 'start') => `<text x="${x}" y="${y}" text-anchor="${hiza}" style="font-size:${boy}px">${xml(t)}</text>`,
    kutu = (y, h) => `<rect x="0" y="${y}" width="190" height="${h}"/>`;
  let s = kutu(0, 275) + yazi(95, 9, 'RÖPER KROKİSİ VE NOKTA PROTOKOL FÖYÜ', 5, 'middle') + kutu(14, 30);
  [
    ['Nokta adı', v[0]],
    ['İl / İlçe / Mahalle', v[2]],
    ['Tesis cinsi', v[3]],
    ['Y / X / Z', P.slice(0, 3).map((n) => (+n || 0).toFixed(3)).join('   ')],
  ].forEach(([a, b], i) => (s += yazi(3, 21 + i * 6.5, a) + yazi(48, 21 + i * 6.5, b)));
  // kroki: kuzey yukarıda
  s += yazi(3, 51, 'Kroki (kuzey yukarıda)') + '<path d="M180 66V52l-2 5M180 52l2 5"/>' + yazi(180, 71, 'K', 3.2, 'middle');
  for (const x of r) {
    const [a, b] = mm(x.p);
    s += `<path d="M95 120L${a} ${b}" style="stroke-dasharray:2 1"/><circle cx="${a}" cy="${b}" r="1"/>` + yazi(a, b - 2, x.ad, 3, 'middle') + yazi((95 + a) / 2, (120 + b) / 2 - 1, x.m.toFixed(2) + ' m', 2.6, 'middle');
  }
  s += '<path d="M95 117l3 5h-6z"/>' + yazi(99, 124, v[0]) + kutu(185, 8 + r.length * 6);
  const satir = (y, l) => l.map((t, i) => yazi([3, 50, 90, 130][i], y, t)).join('');
  s += satir(190, ['Röper', 'Yatay mesafe (m)', 'Semt (g)', 'Y / X']);
  r.forEach((x, i) => (s += satir(196 + i * 6, [x.ad, x.m.toFixed(3), x.s.toFixed(4), `${x.p[0].toFixed(2)} / ${x.p[1].toFixed(2)}`])));
  String(v[5] || '').split('\n').slice(0, 3).forEach((t, i) => (s += yazi(3, 244 + i * 5, t)));
  s += kutu(258, 17) + yazi(3, 264, 'Yapan: ' + v[4]) + yazi(100, 264, 'Kontrol:') + yazi(3, 272, 'Tarih: ' + new Date().toLocaleDateString('tr-TR'));
  $('#pafta')?.remove();
  const d = document.createElement('div');
  d.id = 'pafta';
  d.innerHTML = `<style>@page{size:A4 portrait;margin:10mm}</style><div><svg width="190mm" height="276mm" viewBox="-0.5 -0.5 191 276">${s}</svg></div>`;
  document.body.append(d);
  baskiOnizle(d);
}
komutEkle('Hesap', 'Röper föyü', roperFoyu, 'Hesap', 'Saha');
