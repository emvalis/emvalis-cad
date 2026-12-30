// YZ: seçili objelere otomatik etiket (kenar boyu, semt, alan, yarıçap, nokta bilgisi)
// Etiketler o anki değerlerden üretilen bağımsız yazılardır; obje değişince güncellenmez.
{
  const EH = ['evet', 'hayır'];
  // yazı açısı (grad, saat yönünün tersine); baş aşağı gelmesin diye (-100, 100] aralığında
  const okunur = (dy, dx) => {
    let a = (Math.atan2(dx, dy) * 200) / Math.PI;
    if (a > 100) a -= 200;
    if (a <= -100) a += 200;
    return a;
  };
  const icinde = (halka, q) => {
    let ic = false;
    halka.forEach((a, i) => {
      const b = halka[(i + 1) % halka.length];
      if (a[1] > q[1] != b[1] > q[1] && q[0] < a[0] + ((q[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) ic = !ic;
    });
    return ic;
  };
  const alanda = (halkalar_, q) => halkalar_.reduce((s, h) => s != icinde(h, q), false);
  // ağırlık merkezi alanın dışında ya da delikteyse, aynı hizadaki en geniş iç parçanın ortası
  const alanYeri = (halkalar_) => {
    const n = halkalar_[0].length,
      o = halkalar_[0][0];
    let A = 0,
      y = 0,
      x = 0;
    halkalar_[0].forEach((a, i) => {
      const b = halkalar_[0][(i + 1) % n],
        c = (a[0] - o[0]) * (b[1] - o[1]) - (b[0] - o[0]) * (a[1] - o[1]);
      A += c;
      y += (a[0] + b[0] - 2 * o[0]) * c;
      x += (a[1] + b[1] - 2 * o[1]) * c;
    });
    if (!A) return null;
    const m = [o[0] + y / (3 * A), o[1] + x / (3 * A), o[2] || 0];
    if (alanda(halkalar_, m)) return m;
    const k = [];
    for (const h of halkalar_)
      h.forEach((a, i) => {
        const b = h[(i + 1) % h.length];
        if (a[1] > m[1] != b[1] > m[1]) k.push(a[0] + ((m[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      });
    k.sort((a, b) => a - b);
    let en = 0;
    for (let i = 0; i + 1 < k.length; i += 2)
      if (k[i + 1] - k[i] > en) {
        en = k[i + 1] - k[i];
        m[0] = (k[i] + k[i + 1]) / 2;
      }
    return m;
  };

  // ayar: { boy, hane, boyu, semti, alani, yaricap, nokta }
  function etiketler(e, ayar) {
    const { boy: h, hane } = ayar,
      l = [],
      yaz = (p, text, rot = 0, hiza = 'orta') => l.push({ t: 'T', p: [p], text, h, rot, hiza });
    // yön (dy,dx) boyunca, q noktasının üstüne (ust) ya da altına yazı
    const kenara = (q, dy, dx, text, ust) => {
      const rot = okunur(dy, dx),
        a = (rot * Math.PI) / 200,
        k = ust ? 0.3 * h : -1.3 * h;
      yaz([q[0] - k * Math.sin(a), q[1] + k * Math.cos(a), q[2] || 0], text, rot);
    };
    if (e.t == 'P') {
      const [y, x, z = 0] = e.p[0],
        text = { kot: z.toFixed(hane), koordinat: `Y=${y.toFixed(hane)}\nX=${x.toFixed(hane)}\nZ=${z.toFixed(hane)}` }[ayar.nokta];
      if (text) yaz([y + 0.5 * h, x - 0.5 * h, z], text, 0, 'sol');
    } else if (e.t == 'C') {
      if (ayar.yaricap) yaz([e.p[0][0], e.p[0][1] + 0.3 * h, e.p[0][2] || 0], 'R=' + e.r.toFixed(hane));
    } else if (e.t == 'A') {
      const t = norm(e.a1 - e.a0),
        a = e.a0 + t / 2,
        q = [e.p[0][0] + e.r * Math.cos(a), e.p[0][1] + e.r * Math.sin(a), e.p[0][2] || 0],
        parca = [ayar.yaricap && 'R=' + e.r.toFixed(hane), ayar.boyu && 'L=' + (e.r * t).toFixed(hane)].filter(Boolean);
      // yayın dış tarafı
      if (parca.length) {
        const rot = okunur(-Math.sin(a), Math.cos(a)),
          b = (rot * Math.PI) / 200,
          disUstte = -Math.cos(a) * Math.sin(b) + Math.sin(a) * Math.cos(b) > 0;
        kenara(q, -Math.sin(a), Math.cos(a), parca.join('  '), disUstte);
      }
    } else {
      const halkalar_ = e.closed ? [e.p, ...(e.delik || [])] : [e.p];
      halkalar_.forEach((halka, no) => {
        // kapalı alanda boy dışa (delikte deliğin içine), semt ters tarafa yazılır
        let alan2 = 0;
        if (e.closed)
          halka.forEach((p, i) => {
            const q = halka[(i + 1) % halka.length];
            alan2 += (p[0] - halka[0][0]) * (q[1] - halka[0][1]) - (q[0] - halka[0][0]) * (p[1] - halka[0][1]);
          });
        const yon = (alan2 > 0 ? 1 : -1) * (no ? -1 : 1);
        for (let i = 0; i < halka.length - (e.closed ? 0 : 1); i++) {
          const p = halka[i],
            q = halka[(i + 1) % halka.length],
            boyu = dist(p, q);
          if (boyu < 0.001) continue;
          const dy = q[0] - p[0],
            dx = q[1] - p[1],
            orta = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, ((p[2] || 0) + (q[2] || 0)) / 2],
            a = (okunur(dy, dx) * Math.PI) / 200,
            // dış normal (yon*dx, -yon*dy) yazının üst tarafında mı
            ust = !e.closed || yon * (-dx * Math.sin(a) - dy * Math.cos(a)) > 0;
          if (ayar.boyu) kenara(orta, dy, dx, boyu.toFixed(hane), ust);
          if (ayar.semti) kenara(orta, dy, dx, semt(p, q).toFixed(4) + 'g', !ust);
        }
      });
      if (e.closed && ayar.alani) {
        const m = alanYeri(halkalar_);
        if (m) yaz(m, netAlan(e).toFixed(2) + ' m²');
      }
    }
    return l;
  }

  const uygun = (e) => ['L', 'C', 'A', 'P'].includes(e.t) && !e.olcu && !e.lider;

  async function otomatikEtiket() {
    const s = [...sel].filter(uygun);
    if (!s.length) throw 'Önce çizgi, alan, daire, yay veya nokta seçin';
    const atlanan = sel.size - s.length,
      sec = (ad, deger) => ({ ad, secenek: EH, deger });
    const v = await form(`Otomatik etiket (${s.length} obje)`, [
      sec('Kenar uzunluğu', 'evet'),
      sec('Kenar semti (grad)', 'hayır'),
      sec('Alan (kapalı alanlarda)', 'evet'),
      sec('Yarıçap (daire ve yay)', 'evet'),
      { ad: 'Noktalara', secenek: ['yazma', 'kot', 'koordinat'] },
      { ad: 'Yazı yüksekliği (m)', deger: (2 * (D.ayar?.olcek || 1000)) / 1000 },
      { ad: 'Ondalık basamak (0-4)', deger: 2, hatirla: (v) => /^[0-4]$/.test(v.trim()) },
      { ad: 'Etiket tabakası', deger: 'ETIKET' },
    ]);
    if (!v) return;
    const boy = num_(v[5]),
      hane = num_(v[6]),
      tabaka = v[7].trim();
    if (!(boy > 0)) throw 'Yazı yüksekliği sıfırdan büyük olmalı';
    if (!Number.isInteger(hane) || hane < 0 || hane > 4) throw 'Ondalık basamak 0 ile 4 arasında olmalı';
    if (!tabaka) throw 'Tabaka adı gerekli';
    const l = D.ly.find((x) => x.n == tabaka);
    if (l?.kilit || l?.don) throw `${tabaka} tabakası kilitli ya da donmuş`;
    const ayar = { boy, hane, boyu: v[0] == 'evet', semti: v[1] == 'evet', alani: v[2] == 'evet', yaricap: v[3] == 'evet', nokta: v[4] };
    const yeni = s.flatMap((e) => etiketler(e, ayar)).map((o) => ({ ...o, layer: tabaka }));
    if (!yeni.length) return bildir('Seçilen ayarlarla yazılacak etiket yok.');
    mark();
    ensure(tabaka);
    D.ly.find((x) => x.n == tabaka).v = true;
    D.e.push(...yeni);
    // yeni etiketler seçili kalır: topluca silinebilir ya da taşınabilir
    sel = new Set(yeni);
    refresh();
    if (atlanan) bildir(`${yeni.length} etiket yazıldı. Desteklenmeyen ${atlanan} obje atlandı.`);
  }
  komutEkle('Objeler', 'Otomatik etiket', otomatikEtiket, 'Giriş', 'Çizim');
}
