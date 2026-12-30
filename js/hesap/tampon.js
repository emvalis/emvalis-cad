// EK-03 / EK-04 Tampon bölge ve alan bindirme (Clipper). Tampon: nokta, çizgi, yay, eğri ve alanların verilen uzaklıktaki sınırı
{
  const KAT = 1000, // Clipper tam sayı ister: milimetre
    TOLERANS = 5; // yuvarlak köşelerde en büyük sapma, mm

  // obje → { halkalar, kapali }; desteklenmeyen tür için null
  function geometri(e) {
    if (e.olcu || !['P', 'L', 'C', 'A', 'E', 'SP'].includes(e.t)) return null;
    if (e.t == 'P') return { halkalar: [[e.p[0]]], kapali: false };
    if (e.t == 'L') {
      return { halkalar: e.closed ? [e.p, ...(e.delik || [])] : [e.p], kapali: !!e.closed };
    }
    if (e.t == 'C' || e.t == 'A') {
      const boy = e.t == 'C' ? TAU : norm(e.a1 - e.a0),
        a0 = e.t == 'C' ? 0 : e.a0,
        adim = 2 * Math.acos(1 - Math.min(1, TOLERANS / KAT / e.r)),
        n = Math.min(2000, Math.max(16, Math.ceil(boy / adim))),
        p = Array.from({ length: n + 1 }, (_, i) => {
          const a = a0 + (boy * i) / n;
          return [e.p[0][0] + e.r * Math.cos(a), e.p[0][1] + e.r * Math.sin(a)];
        });
      if (e.t == 'C') p.pop();
      return { halkalar: [p], kapali: e.t == 'C' };
    }
    const p = secimCizgileri(e)[0];
    return { halkalar: [p], kapali: p.length > 2 && dist(p[0], p.at(-1)) < 0.001 };
  }

  // liste: geometriler; d: uzaklık (m); sonuç: [{p, delik}]
  function tamponHesapla(liste, d) {
    const C = ClipperLib,
      o = liste[0].halkalar[0][0],
      yol = (h) => h.map((q) => ({ X: Math.round((q[0] - o[0]) * KAT), Y: Math.round((q[1] - o[1]) * KAT) })),
      co = new C.ClipperOffset(2, TOLERANS);
    for (const g_ of liste) {
      if (g_.kapali) {
        // dış sınır artı, delikler eksi yönde olmalı
        const h = g_.halkalar.map(yol);
        h.forEach((r, i) => C.Clipper.Orientation(r) != (i == 0) && r.reverse());
        co.AddPaths(h, C.JoinType.jtRound, C.EndType.etClosedPolygon);
      } else if (d > 0) co.AddPath(yol(g_.halkalar[0]), C.JoinType.jtRound, C.EndType.etOpenRound);
    }
    const agac = new C.PolyTree();
    co.Execute(agac, d * KAT);
    const geri = (r) => r.map((q) => [o[0] + q.X / KAT, o[1] + q.Y / KAT, 0]);
    return C.JS.PolyTreeToExPolygons(agac).map((x) => ({
      p: geri(x.outer),
      ...(x.holes.length && { delik: x.holes.map(geri) }),
    }));
  }

  async function tampon() {
    const s = [...sel];
    if (!s.length) throw 'Önce tampon alınacak objeleri seçin';
    const liste = s.map(geometri).filter(Boolean);
    if (!liste.length) throw 'Nokta, çizgi, alan, daire, yay veya eğri seçin';
    const v = await form('Tampon bölge', [
      { ad: 'Uzaklık, m (eksi: alanı içe daraltır)', deger: 5 },
      { ad: 'Çakışanlar', secenek: ['birleştir', 'ayrı kalsın'], deger: 'birleştir' },
      { ad: 'Tabaka', deger: 'TAMPON' },
    ]);
    if (!v) return;
    const d = num_(v[0]),
      tabaka = v[2].trim();
    if (!(Math.abs(d) >= 0.001 && Math.abs(d) <= 100000)) throw 'Uzaklık 0,001 ile 100000 m arasında olmalı';
    if (!tabaka) throw 'Tabaka adı boş olamaz';
    if (D.ly.some((l) => l.n == tabaka && l.kilit)) throw `“${tabaka}” tabakası kilitli`;
    const sonuc = v[1] == 'birleştir' ? tamponHesapla(liste, d) : liste.flatMap((g_) => tamponHesapla([g_], d));
    if (!sonuc.length) throw d < 0 ? 'İçe daraltma sonucu alan kalmadı (yalnız kapalı alanlar daralır)' : 'Tampon oluşmadı';
    mark();
    ensure(tabaka);
    layer(tabaka).v = true;
    const yeni = sonuc.map((a) => ({ t: 'L', closed: true, layer: tabaka, ...a }));
    D.e.push(...yeni);
    sel = new Set(yeni);
    refresh();
    const atlanan = s.length - liste.length;
    bildir(`${yeni.length} tampon alanı “${tabaka}” tabakasında oluşturuldu.` + (atlanan ? ` ${atlanan} obje desteklenmediği için atlandı.` : ''));
  }

  komutEkle('Düzenle', 'Tampon bölge', tampon, 'Analiz', 'İnceleme');

  // EK-04 Alan bindirme: kapalı alanların kesişimi, birleşimi, farkı
  const ISLEM = ['Kesişim', 'Birleşim', 'Fark: A − B', 'Fark: B − A'],
    alanGeo = (e) => {
      const g_ = geometri(e);
      return g_?.kapali ? g_ : null;
    };
  function yollar(gl, o) {
    return gl.flatMap((g_) =>
      g_.halkalar.map((h, i) => {
        const r = h.map((q) => ({ X: Math.round((q[0] - o[0]) * KAT), Y: Math.round((q[1] - o[1]) * KAT) }));
        if (ClipperLib.Clipper.Orientation(r) != (i == 0)) r.reverse();
        return r;
      }),
    );
  }
  // konu ve kesen: yol listeleri; agac verilirse delikli sonuç ona yazılır
  function bindirmeKirp(tur, konu, kesen, agac) {
    const C = ClipperLib,
      c = new C.Clipper(),
      sonuc = agac || new C.Paths();
    c.AddPaths(konu, C.PolyType.ptSubject, true);
    if (kesen.length) c.AddPaths(kesen, C.PolyType.ptClip, true);
    c.Execute(C.ClipType[tur], sonuc, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
    return sonuc;
  }
  function bindirmeUygula(objeler, islem, tabaka) {
    const gl = objeler.map(alanGeo),
      C = ClipperLib,
      o = gl[0].halkalar[0][0],
      agac = new C.PolyTree(),
      y = gl.map((g_) => yollar([g_], o));
    if (islem == 'Birleşim') bindirmeKirp('ctUnion', y.flat(), [], agac);
    else if (islem == 'Kesişim') {
      const ara = y.slice(1, -1).reduce((s, b) => bindirmeKirp('ctIntersection', s, b), y[0]);
      bindirmeKirp('ctIntersection', ara, y.at(-1), agac);
    } else {
      const [a, b] = islem == ISLEM[2] ? [y[0], y[1]] : [y[1], y[0]];
      bindirmeKirp('ctDifference', a, b, agac);
    }
    const geri = (r) => r.map((q) => [o[0] + q.X / KAT, o[1] + q.Y / KAT, 0]);
    const yeni = C.JS.PolyTreeToExPolygons(agac)
      .map((x) => ({
        t: 'L',
        closed: true,
        layer: tabaka,
        p: geri(x.outer),
        ...(x.holes.length && { delik: x.holes.map(geri) }),
      }))
      // milimetre yuvarlamasından kalan kıymıklar alan sayılmaz
      .filter((e) => netAlan(e) >= 0.001);
    if (!yeni.length) throw islem == 'Kesişim' ? 'Alanların ortak kısmı yok' : 'Sonuçta alan kalmadı';
    mark();
    ensure(tabaka);
    layer(tabaka).v = true;
    D.e.push(...yeni);
    sel = new Set(yeni);
    refresh();
    return yeni;
  }
  async function bindirmeSor(objeler, islemler) {
    const v = await form('Alan bindirme (asıl alanlar korunur)', [
      { ad: 'İşlem', secenek: islemler, deger: islemler[0] },
      { ad: 'Tabaka', deger: 'BINDIRME' },
    ]);
    if (!v) return;
    const tabaka = v[1].trim();
    if (!tabaka) throw 'Tabaka adı boş olamaz';
    if (D.ly.some((l) => l.n == tabaka && l.kilit)) throw `“${tabaka}” tabakası kilitli`;
    const yeni = bindirmeUygula(objeler, v[0], tabaka);
    bildir(`${v[0]}: ${yeni.length} alan, toplam ${yeni.reduce((t, e) => t + netAlan(e), 0).toFixed(2)} m² (“${tabaka}” tabakası).`);
  }

  let ilk = null;
  TOOLS.AB = ['Alan bindirme', 'A alanının kenarına tıklayın'];
  ARAC.AB = async (p) => {
    const e = hit(...S(p));
    if (!e) return;
    if (!alanGeo(e)) return bildir('Kapalı bir alan veya daire tıklayın.');
    if (e.t == 'L' && kendiniKesiyor(e.p)) return bildir('Bu alan kendini kesiyor, önce düzeltin.');
    if (!ilk) {
      ilk = e;
      sel = new Set([e]);
      $('#hint').textContent = 'B alanının kenarına tıklayın';
      return draw();
    }
    if (e === ilk) return;
    const a = ilk;
    ilk = null;
    setTool('sec');
    await bindirmeSor([a, e], ISLEM);
  };
  // üç ve daha çok alan seçiliyse doğrudan; yoksa A ve B tıklanır (tek seçili alan A olur)
  async function bindirme() {
    const s = [...sel].filter(alanGeo);
    if (s.length > 2) {
      if (s.some((e) => e.t == 'L' && kendiniKesiyor(e.p))) throw 'Seçimde kendini kesen alan var';
      return bindirmeSor(s, ['Birleşim', 'Kesişim']);
    }
    setTool('AB');
    ilk = s.length == 1 ? s[0] : null;
    sel = new Set(s.length == 1 ? s : []);
    if (ilk) $('#hint').textContent = 'B alanının kenarına tıklayın';
    draw();
  }
  komutEkle('Düzenle', 'Alan bindirme', bindirme, 'Analiz', 'İnceleme');
}
