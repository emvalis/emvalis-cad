// EK-06 Lejant ve ölçek çubuğu (çizime gruplu obje olarak eklenir; baskıdakiler: pafta)
(() => {
  'use strict';
  const DISARIDA = ['LEJANT', 'OLCEK', 'PAFTA', 'KARELAJ'];
  let hazir = null; // tıklanan noktada objeleri üretecek işlev

  const cizgi = (p, ek) => ({ t: 'L', p: p.map((q) => [q[0], q[1], 0]), ...ek });
  const kutu = (y0, x0, y1, x1) => cizgi([[y0, x0], [y1, x0], [y1, x1], [y0, x1]], { closed: true });
  const yazi = (y, x, text, h, hiza) => ({ t: 'T', p: [[y, x, 0]], text, h, ...(hiza && { hiza }) });

  async function olcekSor(baslik) {
    const v = await form(baslik, [{ ad: 'Pafta ölçeği 1/', deger: D.ayar?.olcek || 1000 }]);
    if (!v) return null;
    const o = num_(v[0]);
    if (!(o > 0)) throw 'Ölçek sıfırdan büyük olmalı';
    return o;
  }
  function yerlestir(tabaka, uret) {
    hazir = { tabaka, uret };
    setTool('LJ');
  }

  async function lejantEkle() {
    const tabakalar = D.ly.filter((l) => l.v && !DISARIDA.includes(l.n) && D.e.some((e) => e.layer == l.n));
    const semboller = [...new Set(D.e.filter((e) => e.sem && layer(e.layer).v).map((e) => e.sem))];
    if (!tabakalar.length) throw 'Lejanta girecek obje yok';
    const o = await olcekSor('Lejant ekle');
    if (!o) return;
    yerlestir('LEJANT', ([y, x]) => {
      const m = (mm) => (mm * o) / 1000, // kâğıttaki mm → arazideki m
        n = tabakalar.length + semboller.length,
        en = m(Math.max(40, 20 + Math.max(...[...tabakalar.map((l) => l.n), ...semboller].map((a) => a.length)) * 2)),
        sira = (i) => x - m(14 + i * 6);
      const l_ = [kutu(y, x, y + en, x - m(12 + n * 6)), yazi(y + m(3), x - m(6), 'LEJANT', m(3.5))];
      tabakalar.forEach((l, i) => {
        // örnek çizgi, tabakanın görünümünü taşır
        l_.push(cizgi([[y + m(3), sira(i)], [y + m(13), sira(i)]], { renk: l.c, tip: l.tip || 'düz', kal: l.kal || 1 }));
        l_.push(yazi(y + m(16), sira(i) - m(1.2), l.n, m(2.5)));
      });
      semboller.forEach((s, i) => {
        const x_ = sira(tabakalar.length + i);
        l_.push({ t: 'P', p: [[y + m(8), x_, 0]], name: '', sem: s }, yazi(y + m(16), x_ - m(1.2), s, m(2.5)));
      });
      return l_;
    });
  }

  async function cubukEkle() {
    const o = await olcekSor('Ölçek çubuğu ekle');
    if (!o) return;
    // kâğıtta en çok 60 mm olan yuvarlak boy
    const us = 10 ** Math.floor(Math.log10((60 * o) / 1000)),
      boy = [5, 2, 1].map((k) => k * us).find((b) => b <= (60 * o) / 1000);
    yerlestir('OLCEK', ([y, x]) => {
      const m = (mm) => (mm * o) / 1000,
        d = boy / 4,
        l_ = [];
      for (let i = 0; i < 4; i++) {
        l_.push(kutu(y + i * d, x, y + (i + 1) * d, x + m(2)));
        // bölmeler sırayla dolu görünsün diye orta çizgi
        if (!(i % 2)) l_.push(cizgi([[y + i * d, x + m(1)], [y + (i + 1) * d, x + m(1)]], { kal: 6 }));
      }
      const say = (v) => String(+v.toFixed(4));
      l_.push(
        yazi(y, x + m(3), '0', m(2.5), 'orta'),
        yazi(y + boy / 2, x + m(3), say(boy / 2), m(2.5), 'orta'),
        yazi(y + boy, x + m(3), say(boy) + ' m', m(2.5), 'orta'),
        yazi(y + boy / 2, x - m(4), 'Ölçek 1/' + o, m(2.5), 'orta'),
      );
      return l_;
    });
  }

  TOOLS.LJ = ['Yerleştir', 'Yerleştirilecek köşeyi tıklayın'];
  ARAC.LJ = async (p) => {
    const is = hazir;
    if (!is) return setTool('sec');
    grupluEkle(is.tabaka, is.uret(p));
    hazir = null;
    setTool('sec');
  };
  komutEkle('Objeler', 'Lejant ekle', lejantEkle, 'Eğri', 'İşaret');
  komutEkle('Objeler', 'Ölçek çubuğu ekle', cubukEkle, 'Eğri', 'İşaret');
})();
