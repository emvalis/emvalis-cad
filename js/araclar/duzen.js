// E4 hizala, E5 kesişimlerden böl, B1 proje ayarları
TOOLS.HZ = ['Hizala', '1. kaynak, 1. hedef, 2. kaynak, 2. hedef noktayı verin'];
ARAC.HZ = async (p) => {
  pts.push(p);
  draw();
  if (pts.length < 4) {
    $('#hint').textContent = ['1. hedef', '2. kaynak', '2. hedef'][pts.length - 1] + ' noktasını verin';
    return;
  }
  const [a, b, c, d] = pts;
  pts = [];
  if (!dist(a, c) || !dist(b, d)) return bildir('Aynı yerdeki iki noktayla hizalanamaz.');
  const olcek = await onay(`Ölçeklensin mi?\nKaynak boy ${f3(dist(a, c))} m, hedef boy ${f3(dist(b, d))} m\n(Vazgeç: ölçeksiz, yalnız taşı ve döndür)`),
    k = olcek ? dist(b, d) / dist(a, c) : 1,
    don = Math.atan2(d[1] - b[1], d[0] - b[0]) - Math.atan2(c[1] - a[1], c[0] - a[0]),
    co = k * Math.cos(don),
    si = k * Math.sin(don);
  transform(
    (q) => [b[0] + co * (q[0] - a[0]) - si * (q[1] - a[1]), b[1] + si * (q[0] - a[0]) + co * (q[1] - a[1]), q[2] || 0],
    k,
    (x) => x + don,
  );
};
function hizala() {
  if (!sel.size) return bildir('Önce hizalanacak objeleri seçin.');
  setTool('HZ');
}

// Seçili çizgileri, seçim yoksa görünen açık çizgileri, kesiştikleri yerlerden parçalar
function kesisimBol() {
  const acik_ = (e) => layer(e.layer).v && !layer(e.layer).kilit;
  const hedef = (sel.size ? [...sel] : D.e.filter((e) => !e.closed)).filter((e) => e.t == 'L' && acik_(e)),
    kesen = D.e.filter((e) => layer(e.layer).v && (e.t == 'L' || e.r)).map((e) => ({ e, k: sinirKutu(e) }));
  if (!hedef.length) throw 'Bölünecek çizgi yok';
  if (hedef.some((e) => e.delik)) throw 'Delikli alan bölünemez; önce delikleri ayırın.';
  if (hedef.length * kesen.length > 2e7) throw 'Çok fazla obje: önce bölünecek çizgileri seçin';
  const yeni = new Map();
  for (const e of hedef) {
    const q = verts(e),
      parca = [[q[0]]];
    const kes_ = (p) => {
      const son = parca.at(-1);
      if (dist(son.at(-1), p) > 0.001) son.push(p);
      if (son.length > 1) parca.push([p]);
    };
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1],
        b = q[i],
        l = dist(a, b),
        t = [];
      if (!l) continue;
      const [y0, x0, y1, x1] = sinirKutu({ p: [a, b] });
      for (const { e: o, k } of kesen) {
        if (o === e || k[0] > y1 + 0.001 || k[2] < y0 - 0.001 || k[1] > x1 + 0.001 || k[3] < x0 - 0.001) continue;
        t.push(...cross(a, b, o).filter((u) => u > -1e-9 && u < 1 + 1e-9));
      }
      t.sort((m, n) => m - n);
      // baştaki köşede kesişim
      if (t.length && t[0] * l <= 0.001 && i > 1) kes_(a);
      for (const u of t) if (u * l > 0.001 && (1 - u) * l > 0.001) kes_(lerp(a, b, u));
      const son = parca.at(-1);
      if (dist(son.at(-1), b) > 0.001) son.push(b);
    }
    const p = parca.filter((r) => r.length > 1);
    if (p.length > 1) yeni.set(e, p.map((r) => ({ ...e, closed: false, p: r })));
  }
  if (!yeni.size) return bildir('Bölünecek kesişim bulunamadı.');
  mark();
  D.e = D.e.flatMap((e) => yeni.get(e) || [e]);
  sel.clear();
  refresh();
  bildir(`${yeni.size} çizgi, ${[...yeni.values()].reduce((s, p) => s + p.length, 0)} parçaya bölündü.`);
}

async function projeAyar() {
  const a = D.ayar || {};
  const v = await form('Proje ayarları (proje dosyasında saklanır)', [
    sistemAlani('Koordinat sistemi (datum / DOM / dilim)'),
    { ad: 'Pafta ölçeği 1/', deger: a.olcek || 1000 },
  ]);
  if (!v) return;
  const olcek = num_(v[1]);
  if (!(olcek > 0)) throw 'Ölçek sıfırdan büyük olmalı';
  mark();
  D.ayar = { ...D.ayar, sistem: v[0], olcek };
  refresh();
}
komutEkle('Düzenle', 'Hizala', async () => hizala(), 'Düzenle', 'Dönüştür');
komutEkle('Düzenle', 'Kesişimlerden böl', async () => kesisimBol(), 'Düzenle', 'Geometri');
komutEkle('Proje', 'Proje ayarları', projeAyar, 'Proje', 'Dosya');

// E1 buda ve uzat: çizgi, alan, yay, daire; çitle toplu uygulama
const aciBul = (o, p) => norm(Math.atan2(p[1] - o[1], p[0] - o[0]));
// e dairesinin (tam çember) diğer objelerle kesişim açıları
function daireKesim(e, digerleri) {
  const o = e.p[0],
    C = { t: 'C', p: e.p, r: e.r },
    out = [];
  for (let k of digerleri) {
    k = TUR[k.t]?.sinir?.(k) || k;
    if (k.t == 'L') {
      for (const q of [verts(k), ...(k.delik || []).map((h) => [...h, h[0]])])
        for (let i = 1; i < q.length; i++)
          for (const t of cross(q[i - 1], q[i], C))
            if (t > -1e-9 && t < 1 + 1e-9) out.push(aciBul(o, lerp(q[i - 1], q[i], t)));
    } else if (k.r) {
      const d = dist(o, k.p[0]);
      if (!d || d > e.r + k.r || d < Math.abs(e.r - k.r)) continue;
      const a = (e.r * e.r - k.r * k.r + d * d) / (2 * d),
        h = Math.sqrt(Math.max(0, e.r * e.r - a * a)),
        f = aciBul(o, k.p[0]),
        g_ = Math.atan2(h, a);
      for (const t of [f - g_, f + g_]) {
        const p = [o[0] + e.r * Math.cos(t), o[1] + e.r * Math.sin(t)];
        if (yayIcinde(k, aciBul(k.p[0], p))) out.push(norm(t));
      }
    }
  }
  return out;
}
// Delikli alanda yalnız tıklanan halka budanır; diğer halkalar kaybolmaz
function budaDelikli(e, p, digerleri) {
  const H = [e.p, ...e.delik],
    uzak = H.map((h) => near([...h, h[0]], p).d),
    i = uzak.indexOf(Math.min(...uzak)),
    cizgi = (h) => ({ t: 'L', closed: true, layer: e.layer, renk: e.renk, kal: e.kal, tip: e.tip, p: h }),
    halka = i ? cizgi(H[i]) : { ...e, delik: undefined },
    s = budaObje(halka, p, digerleri);
  if (typeof s == 'string') return s;
  if (!i) {
    // dış sınır açıldı: alan kalmaz, delikler bağımsız kapalı çizgi olur
    for (const x of s) delete x.delik;
    return [...s, ...e.delik.map(cizgi)];
  }
  const kalan = { ...e, delik: e.delik.filter((_, j) => j != i - 1) };
  if (!kalan.delik.length) delete kalan.delik;
  return [kalan, ...s];
}
// Yeni obje listesi veya hata metni döner
function budaObje(e, p, digerleri) {
  if (TUR[e.t]?.buda) return TUR[e.t].buda(e, p, digerleri);
  if (e.r) {
    const tam = e.t == 'C',
      a0 = tam ? aciBul(e.p[0], p) : e.a0,
      boy = tam ? TAU : norm(e.a1 - e.a0),
      u = daireKesim(e, digerleri)
        .map((a) => norm(a - a0))
        .filter((a) => a > 1e-7 && a < boy - 1e-7)
        .sort((a, b) => a - b)
        .filter((a, i, l) => !i || a - l[i - 1] > 1e-7),
      yay = (b, s) => ({ ...e, t: 'A', p: [[...e.p[0]]], a0: norm(a0 + b), a1: norm(a0 + s) });
    if (tam) return u.length < 2 ? 'Daireyi en az iki yerden kesen obje gerekli' : [yay(u[0], u.at(-1))];
    const c = norm(aciBul(e.p[0], p) - a0),
      lo = u.filter((a) => a < c).at(-1),
      hi = u.find((a) => a > c);
    if (lo === undefined && hi === undefined) return 'Bu parçayı kesen obje yok';
    return [...(lo === undefined ? [] : [yay(0, lo)]), ...(hi === undefined ? [] : [yay(hi, boy)])];
  }
  if (e.delik) return budaDelikli(e, p, digerleri);
  if (e.olcu) return 'Ölçüyü değiştirmek için önce patlatın';
  const q = verts(e),
    L = q.length - 1,
    h = near(q, p),
    c = h.i + h.t;
  let cuts = [];
  for (let i = 1; i < q.length; i++)
    for (const o of digerleri)
      for (const t of cross(q[i - 1], q[i], o)) if (t >= -1e-9 && t <= 1 + 1e-9) cuts.push(i - 1 + t);
  if (e.closed) cuts = cuts.map((s) => (s > L - 1e-6 ? 0 : Math.max(0, s)));
  cuts = cuts.sort((a, b) => a - b).filter((s, i, l) => !i || s - l[i - 1] > 1e-6);
  const at = (s) => {
      const k = e.closed ? ((s % L) + L) % L : s,
        i = Math.min(Math.floor(k), L - 1);
      return lerp(q[i], q[i + 1], k - i);
    },
    temiz = (r) => r.filter((v, i) => !i || dist(v, r[i - 1]) > 1e-6);
  if (e.closed) {
    if (cuts.length < 2) return 'Alanı en az iki yerden kesen obje gerekli';
    const lo = cuts.filter((s) => s < c).at(-1) ?? cuts.at(-1) - L,
      hi = cuts.find((s) => s > c) ?? cuts[0] + L,
      r = [at(hi)];
    for (let k = Math.floor(hi) + 1; k < lo + L; k++) r.push(q[((k % L) + L) % L]);
    r.push(at(lo));
    return [{ ...e, closed: false, p: temiz(r) }];
  }
  const lo = cuts.filter((s) => s < c && s > 1e-6).at(-1),
    hi = cuts.find((s) => s > c && s < L - 1e-6),
    parca = [];
  if (lo === undefined && hi === undefined) return 'Bu parçayı kesen obje yok';
  if (lo !== undefined) parca.push(temiz([...q.slice(0, Math.floor(lo) + 1), at(lo)]));
  if (hi !== undefined) parca.push(temiz([at(hi), ...q.slice(Math.floor(hi) + 1)]));
  return parca.filter((r) => r.length > 1).map((r) => ({ ...e, p: r }));
}
function uzatObje(e, p, digerleri) {
  if (TUR[e.t]?.uzat) return TUR[e.t].uzat(e, p, digerleri);
  if (e.t == 'A') {
    const boy = norm(e.a1 - e.a0),
      bas = norm(aciBul(e.p[0], p) - e.a0) < boy / 2,
      u = daireKesim(e, digerleri)
        .map((a) => norm(a - e.a0))
        .filter((a) => a > boy + 1e-7 && a < TAU - 1e-7);
    if (!u.length) return 'Bu yönde uzatılacak sınır yok';
    return [bas ? { ...e, a0: norm(e.a0 + Math.max(...u)) } : { ...e, a1: norm(e.a0 + Math.min(...u)) }];
  }
  if (e.t != 'L' || e.closed) return 'Açık bir çizgi veya yay tıklayın';
  const q = e.p,
    h = near(q, p),
    bas = h.i + h.t < (q.length - 1) / 2,
    uc = bas ? q[0] : q.at(-1),
    onceki = bas ? q[1] : q.at(-2);
  let en = 1 / 0;
  for (const o of digerleri) for (const t of cross(onceki, uc, o)) if (t > 1 + 1e-6 && t < en) en = t;
  if (!isFinite(en)) return 'Bu yönde uzatılacak sınır yok';
  const n = lerp(onceki, uc, en);
  n[2] = uc[2] || 0;
  const k = [...q];
  k[bas ? 0 : k.length - 1] = n;
  return [{ ...e, p: k }];
}
const gorunen = () => D.e.filter((o) => layer(o.layer).v);
function budaUzat(e, p) {
  const s = (tool == 'TR' ? budaObje : uzatObje)(
    e,
    p,
    gorunen().filter((o) => o !== e),
  );
  if (typeof s == 'string') return ($('#hint').textContent = s);
  mark();
  D.e.splice(D.e.indexOf(e), 1, ...s);
  sel.clear();
  refresh();
}
// Çitin kestiği her objeye aynı işlem; sınırlar işlem öncesindeki çizimdir
function citUygula(a, b, islem) {
  const sinir = gorunen(),
    yeni = new Map();
  for (const e of sinir) {
    if (layer(e.layer).kilit || !(e.t == 'L' || e.t == 'SP' || e.t == 'E' || e.r)) continue;
    const t = cross(a, b, e).find((t) => t >= 0 && t <= 1);
    if (t === undefined) continue;
    const s = islem(
      e,
      lerp(a, b, t),
      sinir.filter((o) => o !== e),
    );
    if (typeof s != 'string') yeni.set(e, s);
  }
  if (yeni.size) {
    mark();
    D.e = D.e.flatMap((e) => yeni.get(e) || [e]);
    sel.clear();
    refresh();
  }
  return yeni.size;
}
TOOLS.CB = ['Çitle buda', 'Budanacak parçaların üzerinden geçen çitin iki noktasını verin'];
TOOLS.CU = ['Çitle uzat', 'Uzatılacak uçların yakınından geçen çitin iki noktasını verin'];
ARAC.CB = ARAC.CU = (p) => {
  pts.push(p);
  if (pts.length == 2) {
    const n = citUygula(...pts, tool == 'CB' ? budaObje : uzatObje);
    pts = [];
    $('#hint').textContent = n ? `${n} obje işlendi` : 'Çitin kestiği uygun obje yok';
  }
  draw();
};
TOOLS.TR[1] = 'Çizgi, alan, yay veya dairenin silinecek parçasını tıklayın';
TOOLS.EX[1] = 'Çizginin veya yayın uzatılacak ucuna tıklayın';
komutEkle('Düzenle', 'Çitle buda', 'CB', 'Düzenle', 'Geometri');
komutEkle('Düzenle', 'Çitle uzat', 'CU', 'Düzenle', 'Geometri');
