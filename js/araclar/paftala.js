// KS-04: alanı paftalara böl; her paftaya çerçeve ve numara, yanına indeks
async function otomatikPaftala() {
  const kaynak = sel.size ? [...sel] : D.e.filter((e) => e.layer != 'PAFTA-BÖLÜM' && !layer(e.layer).off),
    kutular = kaynak.map(sinirKutu).filter((k) => k.every(isFinite));
  if (!kutular.length) throw 'Paftalanacak obje yok';
  const v = await form(`Otomatik paftalama (${sel.size ? 'seçili objeler' : 'tüm çizim'})`, [
    { ad: 'Kâğıt', secenek: Object.keys(KAGIT), deger: 'A3 yatay', hatirla: true },
    { ad: 'Ölçek 1/', deger: D.ayar?.olcek || 1000 },
    { ad: 'Kenar boşluğu (mm)', deger: 10 },
  ]);
  if (!v) return;
  const olcek = num_(v[1]),
    bosluk = num_(v[2]);
  if (!(olcek > 0) || !(bosluk >= 0)) throw 'Ölçek ve boşluk geçersiz';
  const [en, boy] = KAGIT[v[0]].map((mm) => ((mm - 2 * bosluk) * olcek) / 1000);
  if (!(en > 0 && boy > 0)) throw 'Kenar boşluğu kâğıttan büyük';
  const y0 = Math.min(...kutular.map((k) => k[0])),
    x0 = Math.min(...kutular.map((k) => k[1])),
    ny = Math.max(1, Math.ceil((Math.max(...kutular.map((k) => k[2])) - y0) / en)),
    nx = Math.max(1, Math.ceil((Math.max(...kutular.map((k) => k[3])) - x0) / boy));
  if (ny * nx > 400) throw `${ny * nx} pafta çıkıyor; ölçek paydasını büyütün`;
  const dikdortgen = (y, x, g, h) => ({ t: 'L', closed: true, p: [[y, x, 0], [y + g, x, 0], [y + g, x + h, 0], [y, x + h, 0]] }),
    yazi = (y, x, text, h) => ({ t: 'T', p: [[y, x, 0]], text, h, hiza: 'orta' }),
    liste = [],
    // indeks: çizimin sağında küçültülmüş pafta şeması
    iy = y0 + ny * en + en * 0.2,
    kg = en / Math.max(ny, nx, 4),
    kh = (kg * boy) / en;
  let no = 0;
  // numaralar sol üstten sağa, sonra aşağı
  for (let s = nx - 1; s >= 0; s--)
    for (let k = 0; k < ny; k++) {
      const y = y0 + k * en,
        x = x0 + s * boy;
      if (!kutular.some((b) => b[0] <= y + en && b[2] >= y && b[1] <= x + boy && b[3] >= x)) continue;
      no++;
      liste.push(
        dikdortgen(y, x, en, boy),
        yazi(y + en / 2, x + boy - (8 * olcek) / 1000, `PAFTA ${no}`, (5 * olcek) / 1000),
        dikdortgen(iy + k * kg, x0 + s * kh, kg, kh),
        yazi(iy + (k + 0.5) * kg, x0 + (s + 0.4) * kh, String(no), kh * 0.3),
      );
    }
  liste.push(yazi(iy + (ny * kg) / 2, x0 + nx * kh + kh * 0.2, 'PAFTA İNDEKSİ', kh * 0.25));
  grupluEkle('PAFTA-BÖLÜM', liste);
  fit();
  bildir(`${no} pafta oluşturuldu (1/${olcek}, ${v[0]})`);
}
komutEkle('Objeler', 'Otomatik paftalama', otomatikPaftala, 'Eğri', 'İşaret');
