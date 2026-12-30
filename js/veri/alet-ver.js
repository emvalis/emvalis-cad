// HS-07: alete aplikasyon dosyası (Leica GSI-8 / GSI-16). p[0] = Y (sağa, WI 81), p[1] = X (yukarı, WI 82)
function gsiMetni(noktalar, n) {
  const tr = { ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U' },
    gorulen = new Set();
  return noktalar
    .map((e, i) => {
      const ad = String(e.name || i + 1)
        .replace(/[çÇğĞıİöÖşŞüÜ]/g, (c) => tr[c])
        .replace(/[^A-Za-z0-9._-]/g, '_');
      // kısaltma iki noktayı aynı ada düşürmesin
      if (ad.length > n) throw `Nokta adı ${n} karakterden uzun: ${e.name}`;
      if (gorulen.has(ad)) throw `Aynı nokta adı iki kez var: ${ad}`;
      gorulen.add(ad);
      const deger = (wi, v) => {
        const mm = String(Math.round(Math.abs(v) * 1000));
        if (mm.length > n) throw `${ad}: koordinat GSI-${n} alanına sığmıyor (GSI-16 seçin)`;
        return `${wi}..10${v < 0 && +mm ? '-' : '+'}${mm.padStart(n, '0')} `;
      };
      const no = String((i + 1) % 10000).padStart(4, '0');
      const [y, x, z] = e.p[0];
      return (n == 16 ? '*' : '') + `11${no}+${ad.padStart(n, '0')} ` + deger(81, y) + deger(82, x) + deger(83, z || 0);
    })
    .join('\r\n') + '\r\n';
}

async function aletVer() {
  const secili = [...sel].filter((e) => e.t == 'P'),
    noktalar = secili.length ? secili : D.e.filter((e) => e.t == 'P');
  if (!noktalar.length) throw 'Verilecek nokta yok';
  const v = await form(`Alete veri ver (${noktalar.length} ${secili.length ? 'seçili ' : ''}nokta)`, [
    { ad: 'Biçim', secenek: ['GSI-16', 'GSI-8'], deger: 'GSI-16', hatirla: true },
  ]);
  if (!v) return;
  down('aplikasyon.gsi', gsiMetni(noktalar, v[0] == 'GSI-8' ? 8 : 16));
}
komutEkle('Hesap', 'Alete veri ver (GSI)', aletVer, 'Hesap', 'Saha');
