// CK-03: seçili çerçeveye koordinat karelajı, kuzey oku ve lejant (tek pencereden)
async function paftaDonati() {
  const c = sel.size == 1 ? [...sel][0] : null;
  if (!c?.closed) throw 'Önce tek bir pafta çerçevesi (kapalı alan) seçin';
  const [y0, x0, y1, x1] = sinirKutu(c),
    yerler = ['sağ üst', 'sol üst', 'sağ alt', 'sol alt'],
    v = await form('Karelaj, kuzey oku ve lejant', [
      { ad: 'Ölçek 1/', deger: D.ayar?.olcek || 1000 },
      { ad: 'Karelaj aralığı (mm, kâğıtta)', deger: 100 },
      { ad: 'Kuzey oku', secenek: [...yerler, 'yok'], hatirla: true },
      { ad: 'Lejant', secenek: ['sağ alt', 'sol alt', 'sağ üst', 'sol üst', 'yok'], hatirla: true },
    ]);
  if (!v) return;
  const olcek = num_(v[0]),
    ara = (num_(v[1]) * olcek) / 1000,
    m = (mm) => (mm * olcek) / 1000;
  if (!(olcek > 0) || !(ara > 0)) throw 'Ölçek ve aralık sıfırdan büyük olmalı';
  if (((y1 - y0) / ara) * ((x1 - x0) / ara) > 1000) throw 'Karelaj çok sık; aralığı büyütün';
  const liste = [],
    cizgi = (a, b, d, e, renk) => liste.push({ t: 'L', p: [[a, b, 0], [d, e, 0]], ...(renk && { renk }) }),
    yazi = (y, x, text, mm, hiza, rot) => liste.push({ t: 'T', p: [[y, x, 0]], text, h: m(mm), ...(hiza && { hiza }), ...(rot && { rot }) }),
    kat = (a, b) => {
      const l = [];
      for (let n = Math.ceil(a / ara); n * ara <= b; n++) l.push(n * ara);
      return l;
    },
    Y = kat(y0, y1),
    X = kat(x0, x1),
    k = m(3);
  for (const y of Y) {
    // köşeye çok yakın değer yazılmaz (yazılar taşmasın)
    cizgi(y, x0, y, x0 + k);
    cizgi(y, x1, y, x1 - k);
    if (y - y0 < m(12) || y1 - y < m(12)) continue;
    yazi(y, x0 + k + m(1), String(+y.toFixed(3)), 2, 'orta');
    yazi(y, x1 - k - m(3), String(+y.toFixed(3)), 2, 'orta');
  }
  for (const x of X) {
    cizgi(y0, x, y0 + k, x);
    cizgi(y1, x, y1 - k, x);
    if (x - x0 < m(12) || x1 - x < m(12)) continue;
    yazi(y0 + k + m(1), x, String(+x.toFixed(3)), 2);
    yazi(y1 - k - m(1), x, String(+x.toFixed(3)), 2, 'sağ');
  }
  // iç kesişimlerde artı işaretleri
  for (const y of Y)
    for (const x of X)
      if (y - y0 > k && y1 - y > k && x - x0 > k && x1 - x > k) {
        cizgi(y - m(2), x, y + m(2), x);
        cizgi(y, x - m(2), y, x + m(2));
      }
  // köşeye yerleştirme: verilen boyutta kutunun sol alt noktası
  const kose = (yer, g, h) => [yer.startsWith('sol') ? y0 + m(12) : y1 - m(12) - g, yer.endsWith('alt') ? x0 + m(12) : x1 - m(12) - h];
  if (v[2] != 'yok') {
    const [y, x] = kose(v[2], m(8), m(22));
    cizgi(y + m(4), x, y + m(4), x + m(16));
    cizgi(y + m(4), x + m(16), y + m(1), x + m(10));
    cizgi(y + m(4), x + m(16), y + m(7), x + m(10));
    yazi(y + m(4), x + m(18), 'K', 4, 'orta');
  }
  if (v[3] != 'yok') {
    const tabakalar = D.ly.filter((l) => l.v && !l.n.startsWith('PAFTA') && D.e.some((e) => e.layer == l.n));
    const g = m(55),
      h = m(tabakalar.length * 6 + 10),
      [y, x] = kose(v[3], g, h);
    liste.push({ t: 'L', closed: true, p: [[y, x, 0], [y + g, x, 0], [y + g, x + h, 0], [y, x + h, 0]] });
    yazi(y + m(3), x + h - m(6), 'LEJANT', 3.5);
    tabakalar.forEach((l, i) => {
      const s = x + h - m(12 + i * 6);
      cizgi(y + m(3), s + m(1), y + m(15), s + m(1), l.c);
      yazi(y + m(18), s, l.n, 2.5);
    });
  }
  grupluEkle('PAFTA', liste);
}
komutEkle('Objeler', 'Karelaj / kuzey / lejant', paftaDonati, 'Eğri', 'İşaret');
