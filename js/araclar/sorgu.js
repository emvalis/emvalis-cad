// Sorgu araçları: ardışık mesafe, açı, alan sor, filtreyle seç
Object.assign(TOOLS, {
  AR: ['Ardışık mesafe', 'Noktaları verin, Enter ile bitirin'],
  AC: ['Açı sor', 'Birinci kol, köşe, ikinci kol'],
  AL: ['Alan sor', 'Kapalı alanın içine tıklayın'],
});
{
  const boy = (p) => p.slice(1).reduce((s, q, i) => s + dist(p[i], q), 0);
  const icinde = (e, p) => {
    if (e.t == 'C') return dist(e.p[0], p) <= e.r;
    if (e.t == 'E') return elipsIcinde(p, e);
    if (e.t == 'SP') return halkaIcinde(p, splineEgri(e));
    let ic = false;
    e.p.forEach((a, i) => {
      const b = e.p[(i + 1) % e.p.length];
      if (
        a[1] > p[1] != b[1] > p[1] &&
        p[0] < a[0] + ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1])
      )
        ic = !ic;
    });
    return ic;
  };
  const alanDeg = (e) =>
    e.t == 'C' ? Math.PI * e.r * e.r : e.t == 'E' ? Math.PI * e.rx * e.ry : e.t == 'SP' ? area(splineEgri(e)) : netAlan(e);
  const cevre = (e) => (e.t == 'C' ? TAU * e.r : e.t == 'E' ? elipsCevre(e) : boy(e.t == 'SP' ? splineEgri(e) : verts(e)));
  ARAC.AL = (p) => {
    const e = D.e
      .filter((e) => layer(e.layer).v && (e.t == 'C' || (e.t == 'E' && !elipsYayi(e)) || ((e.t == 'L' || e.t == 'SP') && e.closed)) && icinde(e, p) && !e.delik?.some((h) => halkaIcinde(p, h)))
      .sort((a, b) => alanDeg(a) - alanDeg(b))[0];
    if (!e) {
      $('#hint').textContent = 'Burada kapalı alan yok';
      return;
    }
    sel = new Set(layer(e.layer).kilit ? [] : [e]);
    draw();
    bildir(
      `Tabaka: ${e.layer}\nAlan: ${alanDeg(e).toFixed(2)} m²\nÇevre: ${cevre(e).toFixed(3)} m` +
        (e.t == 'L' && kendiniKesiyor(e.p) ? '\nUYARI: alan kendini kesiyor, değer yanlış' : ''),
    );
  };
  ARAC.AR = ARAC.AC = (p) => {
    pts.push([p[0], p[1], p[2] || 0]);
    if (tool == 'AR' && pts.length > 1) {
      const [a, b] = pts.slice(-2);
      $('#hint').textContent =
        `Son: ${dist(a, b).toFixed(3)} m | Toplam: ${boy(pts).toFixed(3)} m (Enter: bitir)`;
    }
    if (tool == 'AC' && pts.length == 3) {
      const [a, k, b] = pts;
      if (dist(a, k) && dist(b, k)) {
        const t = (semt(k, b) - semt(k, a) + 400) % 400;
        bildir(
          `Açı (1. koldan 2. kola, saat yönünde): ${t.toFixed(4)} grad\nTümleri (400 - açı): ${(400 - t).toFixed(4)} grad`,
        );
      }
      pts = [];
    }
    draw();
  };
  BITIR.AR = () => {
    if (pts.length > 1)
      bildir(
        pts
          .slice(1)
          .map(
            (q, i) =>
              `${i + 1}. kenar: ${dist(pts[i], q).toFixed(3)} m, semt ${semt(pts[i], q).toFixed(4)}`,
          )
          .join('\n') + `\nToplam: ${boy(pts).toFixed(3)} m`,
      );
    pts = [];
    draw();
  };
  const d = document.createElement('dialog');
  d.id = 'filtre';
  document.body.append(d);
  const TURLER = {
    '': 'Tümü',
    P: 'Nokta',
    cizgi: 'Açık çizgi',
    alan: 'Alan',
    C: 'Daire',
    E: 'Elips',
    SP: 'Spline',
    A: 'Yay',
    T: 'Yazı',
    olcu: 'Ölçü',
    I: 'Blok',
    TB: 'Tablo',
    R: 'Resim',
  };
  const ISLEM = { yeni: 'Yeni seçim', ekle: 'Seçime ekle', cikar: 'Seçimden çıkar', icinde: 'Seçim içinde süz' };
  // görünen stil: objede yoksa tabakadan gelir
  const renk = (e) => (e.renk || layer(e.layer).c).toLowerCase(),
    tip = (e) => e.tip || layer(e.layer).tip || 'düz',
    kalinlik = (e) => e.kal || layer(e.layer).kal || 1;
  const kapaliMi = (e) => e.t == 'C' || (e.t == 'E' && !elipsYayi(e)) || ((e.t == 'L' || e.t == 'SP') && !!e.closed && !e.olcu);
  const uzunluk = (e) =>
    e.olcu || !['L', 'C', 'A', 'E', 'SP'].includes(e.t) ? null : e.t == 'A' ? e.r * norm(e.a1 - e.a0) : cevre(e);
  const turUyar = (e, t) =>
    t == 'cizgi'
      ? e.t == 'L' && !e.closed && !e.olcu
      : t == 'alan'
        ? e.t == 'L' && !!e.closed && !e.olcu
        : t == 'olcu'
          ? !!e.olcu
          : e.t == t;
  const kucuk = (v) => String(v ?? '').toLocaleLowerCase('tr');
  const aralikta = (v, [az, cok]) => (az == null && cok == null) || (v != null && (az == null || v >= az - 0.001) && (cok == null || v <= cok + 0.001));
  // k: { tur, ly, ad, renk, tip, kal, oz, boy:[az,çok], alan:[az,çok] }; boş alan süzmez
  function filtreUyan(e, k) {
    const [ozAd, ...ozDeger] = kucuk(k.oz).split('=');
    return (
      (!k.tur || turUyar(e, k.tur)) &&
      (!k.ly || e.layer == k.ly) &&
      (!k.ad || [e.name, e.text, e.blok, e.kod].some((v) => kucuk(v).includes(kucuk(k.ad)))) &&
      (!k.renk || renk(e) == k.renk) &&
      (!k.tip || tip(e) == k.tip) &&
      (!k.kal || kalinlik(e) == k.kal) &&
      (!k.oz ||
        Object.entries(e.oz || {}).some(
          ([a, v]) => kucuk(a) == ozAd.trim() && (!ozDeger.length || kucuk(v) == ozDeger.join('=').trim()),
        )) &&
      aralikta(uzunluk(e), k.boy || []) &&
      aralikta(kapaliMi(e) ? alanDeg(e) : null, k.alan || [])
    );
  }
  function filtreUygula(k, islem = 'yeni') {
    const uyan = secilebilirler().filter((e) => (islem != 'icinde' || sel.has(e)) && filtreUyan(e, k));
    setTool('sec');
    if (islem == 'cikar') for (const e of uyan) sel.delete(e);
    else sel = new Set(islem == 'ekle' ? [...sel, ...uyan] : uyan);
    draw();
    const kapali = [...sel].filter(kapaliMi);
    bildir(
      `${uyan.length} obje filtreye uydu, ${sel.size} obje seçili` +
        (kapali.length ? `\nKapalı objelerin toplam alanı: ${kapali.reduce((s, e) => s + alanDeg(e), 0).toFixed(2)} m²` : ''),
    );
  }
  window.filtreUygula = filtreUygula;
  function filtre() {
    const liste = (id, ad) => `<label>${ad}<select id="${id}"></select></label>`,
      giris = (id, ad) => `<label>${ad}<input id="${id}"></label>`;
    d.innerHTML =
      '<h3>Filtreyle seç</h3>' +
      liste('f-tur', 'Tür') +
      liste('f-ly', 'Tabaka') +
      giris('f-ad', 'Ad / yazı / kod / blok içeren') +
      liste('f-renk', 'Renk') +
      liste('f-tip', 'Çizgi tipi') +
      liste('f-kal', 'Kalınlık') +
      giris('f-oz', 'Öznitelik (ad veya ad=değer)') +
      giris('f-boy0', 'Uzunluk / çevre en az (m)') +
      giris('f-boy1', 'Uzunluk / çevre en çok (m)') +
      giris('f-alan0', 'Alan en az (m²)') +
      giris('f-alan1', 'Alan en çok (m²)') +
      liste('f-is', 'İşlem') +
      '<p id="f-hata" role="alert"></p><button id="f-ok">Seç</button> <button id="f-no">Vazgeç</button>';
    const q = (s) => d.querySelector(s);
    const doldur = (id, secenekler) => secenekler.forEach(([v, a]) => q(id).add(new Option(a, v)));
    const hepsi = ['', 'Tümü'];
    doldur('#f-tur', Object.entries(TURLER));
    doldur('#f-ly', [hepsi, ...D.ly.map((l) => [l.n, l.n])]);
    // yalnız çizimde bulunan renkler listelenir
    const renkAdi = (c) => Object.keys(RENKLER).find((a) => RENKLER[a] == c) || c;
    doldur('#f-renk', [hepsi, ...[...new Set(D.e.map(renk))].map((c) => [c, renkAdi(c)])]);
    doldur('#f-tip', [hepsi, ...Object.keys(DASH).map((t) => [t, t])]);
    doldur('#f-kal', [hepsi, ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, n])]);
    doldur('#f-is', Object.entries(ISLEM));
    q('#f-no').onclick = () => d.close();
    q('#f-ok').onclick = () => {
      let hata = '';
      const sayi = (id) => {
        const m = q(id).value.trim().replace(',', '.');
        if (!m) return null;
        const n = Number(m);
        if (!(n >= 0)) hata = 'Geçersiz sayı: ' + q(id).value;
        return n;
      };
      const boy = [sayi('#f-boy0'), sayi('#f-boy1')],
        alan = [sayi('#f-alan0'), sayi('#f-alan1')];
      if ([boy, alan].some(([az, cok]) => az != null && cok != null && az > cok)) hata ||= '“En az” değeri “en çok” değerinden büyük';
      if (hata) return (q('#f-hata').textContent = hata);
      d.close();
      filtreUygula(
        {
          tur: q('#f-tur').value,
          ly: q('#f-ly').value,
          ad: q('#f-ad').value.trim(),
          renk: q('#f-renk').value,
          tip: q('#f-tip').value,
          kal: +q('#f-kal').value,
          oz: q('#f-oz').value.trim(),
          boy,
          alan,
        },
        q('#f-is').value,
      );
    };
    d.showModal();
  }
  for (const [ad, t] of [
    ['Ardışık mesafe', 'AR'],
    ['Açı sor', 'AC'],
    ['Alan sor', 'AL'],
    ['Filtreyle seç'],
  ]) {
    const b = document.createElement('button');
    b.textContent = ad;
    if (t) b.dataset.t = t;
    b.onclick = t ? () => setTool(t) : filtre;
    cubuk.firstChild.lastChild.append(b);
  }
}
