// CK-05: poligon / nirengi kanavası (A4 / A3). p[0] = Y (sağa), p[1] = X (yukarı)
async function kanava() {
  const P = D.e.filter((e) => e.t == 'P'),
    secili = P.filter((e) => sel.has(e)),
    kontrol = secili.length ? secili : P.filter((e) => e.sinif == 'Nirengi' || e.sinif == 'Poligon');
  const v = await form('Poligon / nirengi kanavası', [
    { ad: 'Noktalar (ad, boşlukla)', cok: true, deger: kontrol.map((e) => e.name).join(' ') },
    { ad: 'Bağlantılar (her satır bir güzergâh: N1 P1 P2 N2)', cok: true, bos: true },
    { ad: 'Kâğıt', secenek: ['A4', 'A3'], hatirla: true },
    { ad: 'Başlık', deger: D.ad || '', bos: true },
  ]);
  if (!v) return;
  const ayir = (t) => String(t).split(/[\s;,]+/).filter(Boolean),
    yollar = String(v[1]).split('\n').map(ayir).filter((l) => l.length),
    adlar = [...new Set([...ayir(v[0]), ...yollar.flat()])];
  if (adlar.length < 2) throw 'En az iki nokta girin';
  const N = new Map(
    adlar.map((ad) => {
      const p = nokta(ad);
      return [ad, { p, nirengi: P.find((e) => e.name == ad)?.sinif == 'Nirengi' }];
    }),
  );
  const [W_, H_] = v[2] == 'A3' ? [277, 400] : [190, 276],
    ys = [...N.values()].map((n) => n.p[0]),
    xs = [...N.values()].map((n) => n.p[1]),
    y0 = Math.min(...ys),
    x1 = Math.max(...xs),
    dy = Math.max(...ys) - y0,
    dx = x1 - Math.min(...xs),
    // çizim alanı: üstte başlık, altta açıklama
    k = Math.min((W_ - 30) / Math.max(dy, 1e-9), (H_ - 80) / Math.max(dx, 1e-9)),
    mm = (p) => [15 + (W_ - 30 - dy * k) / 2 + (p[0] - y0) * k, 40 + (x1 - p[1]) * k],
    yazi = (x, y, t, boy = 3, hiza = 'start') => `<text x="${x}" y="${y}" text-anchor="${hiza}" style="font-size:${boy}px">${xml(t)}</text>`;
  let s = `<rect width="${W_}" height="${H_}"/>` + yazi(W_ / 2, 10, 'POLİGON / NİRENGİ KANAVASI', 5, 'middle') + yazi(W_ / 2, 17, v[3], 3.5, 'middle');
  s += `<path d="M${W_ - 8} 30V16l-2 5M${W_ - 8} 16l2 5"/>` + yazi(W_ - 8, 34, 'K', 3, 'middle');
  let toplam = 0;
  for (const yol of yollar)
    for (let i = 1; i < yol.length; i++) {
      const A = N.get(yol[i - 1]).p,
        B = N.get(yol[i]).p,
        [a, b] = mm(A),
        [c, d] = mm(B),
        m = dist(A, B);
      toplam += m;
      s += `<path d="M${a} ${b}L${c} ${d}"/>` + yazi((a + c) / 2, (b + d) / 2 - 1, m.toFixed(2), 2.3, 'middle');
    }
  for (const [ad, n] of N) {
    const [a, b] = mm(n.p);
    s += (n.nirengi ? `<path style="fill:#fff" d="M${a} ${b - 2.5}l2.5 4h-5z"/>` : `<circle style="fill:#fff" cx="${a}" cy="${b}" r="1.6"/>`) + yazi(a + 3, b - 1.5, ad);
  }
  const alt = H_ - 8;
  s += yazi(5, alt - 8, '△ Nirengi    ○ Poligon / diğer') + yazi(5, alt - 2, `${N.size} nokta, bağlantı toplamı ${toplam.toFixed(2)} m`);
  s += yazi(W_ - 5, alt - 2, 'Şematik (ölçeksiz) | ' + new Date().toLocaleDateString('tr-TR'), 3, 'end');
  $('#pafta')?.remove();
  const d = document.createElement('div');
  d.id = 'pafta';
  d.innerHTML = `<style>@page{size:${v[2]} portrait;margin:10mm}</style><div><svg width="${W_}mm" height="${H_}mm" viewBox="-0.5 -0.5 ${W_ + 1} ${H_}">${s}</svg></div>`;
  document.body.append(d);
  baskiOnizle(d);
}
komutEkle('Hesap', 'Kanava', kanava, 'Hesap', 'Saha');
