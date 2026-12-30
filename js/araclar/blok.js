// VM-02 blok nesnesi
// Blok tanımı: D.blok[ad] = { taban:[Y,X,Z], ic:[alt nesneler (taban'a göre, kendi tipinde)] }
// Örnek (insert): { t:'I', layer, p:[[Y,X,Z]], blok: ad, sx, sy, rot(grad) }
// Alt nesneler blokObjeleri(e) ile her çizimde taban/ölçek/açıya göre mutlak konuma dönüştürülür;
// iç içe blok (bir blok tanımının içinde başka bir 'I' olması) desteklenir (derinlik sınırı var).

// --- Geri al/yinele: D.blok de kare alınsın/kurulsun ---
KARE_EK.push({
  al: (kare) => (kare.blok = JSON.stringify(D.blok || {})),
  kur: (k) => (D.blok = k.blok ? JSON.parse(k.blok) : D.blok || {}),
});

// --- Alt nesneleri mutlak konuma çözer (çizim, seçim, DXF ver ve alan/çevre sorgusu ortak kullanır) ---
// RF: nesneleri [y0, x0, y1, x1] penceresine kırpar. Tamamı içeride olan aynen kalır;
// sınırı kesen çizgi / eğri çoklu çizgi parçalarına, nokta ve yazı ise yerine göre tutulur
function pencereyeKirp(liste, [y0, x0, y1, x1]) {
  const icte = (p) => p[0] >= y0 && p[0] <= y1 && p[1] >= x0 && p[1] <= x1;
  return liste.flatMap((e) => {
    if (e.t == 'P' || e.t == 'T' || e.t == 'R' || e.t == 'TB') return icte(e.p[0]) ? [e] : [];
    const q = [...parcalar(e)];
    if ((e.closed || e.t == 'C') && String(q[0]) != String(q.at(-1))) q.push(q[0]);
    if (q.every(icte)) return [e];
    const out = [];
    let son = null;
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1],
        d = [0, 1, 2].map((k) => (q[i][k] || 0) - (a[k] || 0));
      let t0 = 0,
        t1 = 1;
      for (const [p, m] of [[-d[0], a[0] - y0], [d[0], y1 - a[0]], [-d[1], a[1] - x0], [d[1], x1 - a[1]]]) {
        if (!p) {
          if (m < 0) t1 = -1;
        } else if (p < 0) t0 = Math.max(t0, m / p);
        else t1 = Math.min(t1, m / p);
      }
      if (t0 >= t1) {
        son = null;
        continue;
      }
      const nokta = (t) => d.map((v, k) => (a[k] || 0) + t * v);
      if (!son || t0 > 0) out.push((son = { t: 'L', layer: e.layer, renk: e.renk, p: [nokta(t0)] }));
      son.p.push(nokta(t1));
      if (t1 < 1) son = null;
    }
    return out;
  });
}

function blokObjeleri(e, derin = 0) {
  const b = D.blok?.[e.blok];
  if (!b || derin > 6) return [];
  const rot = ((e.rot || 0) * Math.PI) / 200,
    ca = Math.cos(rot),
    sa = Math.sin(rot),
    sx = e.sx ?? 1,
    sy = e.sy ?? 1,
    olcek = (Math.abs(sx) + Math.abs(sy)) / 2,
    // dönüşüm = φ kadar döndürme, ayna ise (tek eksende eksi ölçek) önce y'yi çevirme
    ayna = sx * sy < 0,
    m = ayna ? -1 : 1,
    φ = rot + (sx < 0 ? Math.PI : 0),
    grad = (a) => ((((m * (a || 0) + (φ * 200) / Math.PI) % 400) + 400) % 400),
    f = (p) => {
      const x = (p[0] - b.taban[0]) * sx,
        y = (p[1] - b.taban[1]) * sy;
      return [e.p[0][0] + x * ca - y * sa, e.p[0][1] + x * sa + y * ca, (p[2] || 0) - b.taban[2] + (e.p[0][2] || 0)];
    };
  const out = [];
  for (const alt of b.ic.flatMap((o) => (o.t == 'TB' ? tabloObjeleri(o).map((x) => ({ ...x, tablo: true })) : [o]))) {
    if (alt.t == 'I') {
      out.push(
        ...blokObjeleri(
          {
            ...alt,
            oz: { ...e.oz, ...alt.oz },
            p: [f(alt.p[0])],
            rot: grad(alt.rot),
            sx: (alt.sx ?? 1) * Math.abs(sx),
            sy: (alt.sy ?? 1) * Math.abs(sy) * m,
          },
          derin + 1,
        ),
      );
      continue;
    }
    const n = { ...alt, p: alt.p.map(f) };
    // öznitelikli yazı: {AD} yerine örneğin değeri; değer yoksa yer tutucu görünür
    if (n.t == 'T') n.text = String(n.text ?? '').replace(ETIKET, (m, k) => e.oz?.[k] ?? m);
    if (n.delik) n.delik = n.delik.map((h) => h.map(f));
    if (n.r) n.r *= olcek;
    if (n.h) n.h *= olcek;
    if (n.t == 'R') {
      n.w *= Math.abs(sx);
      n.yuk *= Math.abs(sy);
      n.rot = grad(n.rot);
      if (ayna) n.ayna = !n.ayna;
    }
    if (n.t == 'T') {
      n.rot = grad(n.rot);
      // aynalanan yazı ters ya da baş aşağı görünmesin
      if (ayna && n.rot > 100 && n.rot <= 300) n.rot = (n.rot + 200) % 400;
    }
    if (n.t == 'A') [n.a0, n.a1] = ayna ? [norm(φ - n.a1), norm(φ - n.a0)] : [norm(n.a0 + φ), norm(n.a1 + φ)];
    if (n.t == 'E') {
      n.rx *= Math.abs(sx);
      n.ry *= Math.abs(sy);
      n.rot = grad(n.rot);
      if (ayna && elipsYayi(n)) [n.a0, n.a1] = [norm(-n.a1), norm(-n.a0)];
    }
    if (n.tarama) n.tarama = { ...n.tarama, aci: m * n.tarama.aci + (φ * 180) / Math.PI };
    out.push(n);
  }
  return e.kirp ? pencereyeKirp(out, e.kirp) : out;
}
const ETIKET = /\{([^{}\n]+)\}/g;
// bir blokta (iç bloklar ve tablolar dahil) doldurulacak öznitelik adları
function blokEtiketleri(ad, derin = 0, adlar = new Set()) {
  if (derin > 6) return [...adlar];
  for (const o of D.blok?.[ad]?.ic || [])
    if (o.t == 'I') blokEtiketleri(o.blok, derin + 1, adlar);
    else
      for (const y of o.t == 'TB' ? tabloObjeleri(o) : [o])
        if (y.t == 'T') for (const m of String(y.text ?? '').matchAll(ETIKET)) adlar.add(m[1]);
  return [...adlar];
}
// KML/GeoJSON/SHP için: blok örneklerini gerçek nesnelerine açar, blok adını öznitelik olarak ekler
function blokDuz(liste) {
  return liste.flatMap((e) => (e.t == 'I' ? blokObjeleri(e).filter((n) => !n.tablo).map((n) => ({ ...n, oz: { ...n.oz, ...e.oz, blok: e.blok } })) : [e]));
}
function blokYaricap(ad) {
  const b = D.blok?.[ad];
  if (!b) return 0;
  if (b.yaricap === undefined) {
    let r = 0;
    for (const alt of b.ic) {
      for (const p of alt.t == 'TB' ? tabloKoseleri(alt) : alt.t == 'R' ? resimKoseleri(alt) : alt.p || []) r = Math.max(r, dist(b.taban, p));
      const q = alt.r || Math.max(alt.rx || 0, alt.ry || 0);
      if (q) r = Math.max(r, dist(b.taban, alt.p[0]) + q);
    }
    b.yaricap = r || 1;
  }
  return b.yaricap;
}
function blokDisarida(e) {
  if (!D.blok?.[e.blok]) return true;
  const olcek = Math.max(Math.abs(e.sx ?? 1), Math.abs(e.sy ?? 1)),
    r = blokYaricap(e.blok) * olcek * view.k + 60,
    [x, y] = S(e.p[0]);
  return x < -r || x > W + r || y < -r || y > H + r;
}
function blokCiz(e) {
  const vurgu = sel.has(e) ? '#ff2fc0' : null;
  for (const n of blokObjeleri(e)) {
    const l = layer(n.layer);
    g.strokeStyle = g.fillStyle = vurgu || (typeof renk == 'function' ? renk(n.renk || l.c) : n.renk || l.c);
    g.lineWidth = (n.kal || l.kal || 1) + (sel.has(e) ? 1.5 : 0) + (typeof GOR == 'object' && GOR.kalin ? 1.5 : 0);
    g.setLineDash((typeof DASH == 'object' && n.t != 'P' && DASH[n.tip || l.tip]) || []);
    if (n.t == 'P') {
      const [a, b] = S(n.p[0]);
      g.beginPath();
      g.moveTo(a - 4, b);
      g.lineTo(a + 4, b);
      g.moveTo(a, b - 4);
      g.lineTo(a, b + 4);
      g.stroke();
    } else if (n.t == 'R') resimCiz(n);
    else if (n.t == 'T') yaziCiz(n);
    else {
      path(n);
      g.stroke();
      if (n.tarama) taramaCiz(n);
    }
  }
}
olay.dinle('cizildi', () => {
  for (const e of D.e) {
    if (e.t != 'I') continue;
    const l = layer(e.layer);
    if (!l.v || blokDisarida(e)) continue;
    blokCiz(e);
  }
});
olay.dinle('bilgi', () => {
  if (sel.size == 1) {
    const e = [...sel][0];
    if (e.t == 'I')
      $('#info').textContent +=
        `\nBlok: ${e.blok}\nÖlçek: ${(e.sx ?? 1).toFixed(3)} x ${(e.sy ?? 1).toFixed(3)}\nAçı: ${(e.rot || 0).toFixed(3)} grad`;
  }
});

// --- Özellikler: Tabaka/Blok/Y/X/Z/Ölçek/Açı; diğer tipler için önceki (elips dahil) pencere ---
turKaydet('I', {
  async ozellikler(e) {
    const etiketler = blokEtiketleri(e.blok);
    const s = form('Özellikler', [
      { ad: 'Tabaka', deger: e.layer, secenek: D.ly.map((l) => l.n) },
      { ad: 'Blok', deger: e.blok, secenek: Object.keys(D.blok || {}) },
      { ad: 'Y', deger: f3(e.p[0][0]) },
      { ad: 'X', deger: f3(e.p[0][1]) },
      { ad: 'Z', deger: f3(e.p[0][2] || 0) },
      { ad: 'Ölçek X', deger: e.sx ?? 1 },
      { ad: 'Ölçek Y', deger: e.sy ?? 1 },
      { ad: 'Açı (grad, saat yönünün tersine)', deger: e.rot || 0 },
      ...etiketler.map((k) => ({ ad: k, deger: e.oz?.[k] ?? '', bos: true })),
    ]);
    dlg.querySelector('button[value=ok]').textContent = 'Uygula';
    const v = await s;
    if (!v) return;
    const o = structuredClone(e);
    o.layer = v[0];
    o.blok = v[1];
    o.p = [[num_(v[2]), num_(v[3]), num_(v[4])]];
    o.sx = num_(v[5]);
    o.sy = num_(v[6]);
    o.rot = num_(v[7]);
    if (etiketler.length) o.oz = { ...o.oz, ...Object.fromEntries(etiketler.map((k, i) => [k, v[8 + i]])) };
    if (!o.sx || !o.sy) throw 'Ölçek sıfır olamaz';
    if (!D.blok?.[o.blok]) throw 'Blok bulunamadı';
    mark();
    ensure(o.layer);
    D.e[D.e.indexOf(e)] = o;
    sel = new Set([o]);
    refresh();
  },
});

// --- Taşı/kopyala/döndür/ölçekle/aynala: diğer tipler önceki (elips dahil) davranışla aynı ---

// --- "Blok yap": seçiliden blok tanımı + tek örnek oluşturur ---
async function blokYap() {
  const s = [...sel];
  if (!s.length) throw 'Önce blok olacak nesneleri seçin';
  if (s.some(kilitliObje)) throw 'Seçimde kilitli obje var; önce kilidi açın';
  const v = await form('Blok yap', ['Blok adı', 'Taban noktası (Y,X[,Z] veya nokta adı)']);
  if (!v) return;
  const ad = v[0].trim();
  if (!ad) throw 'Blok adı gerekli';
  D.blok ||= {};
  if (D.blok[ad]) throw 'Bu adda blok zaten var';
  const taban = nokta(v[1]);
  mark();
  D.blok[ad] = { taban, ic: s.map((e) => structuredClone(e)) };
  D.e = D.e.filter((e) => !sel.has(e));
  D.e.push({ layer: cur, t: 'I', p: [taban], blok: ad, sx: 1, sy: 1, rot: 0 });
  sel.clear();
  refresh();
}
komutEkle('Objeler', 'Blok yap', blokYap, 'Giriş', 'Çizim');

// --- "Blok ekle": var olan tanımdan, tıklanan noktalara tekrar tekrar örnek yerleştirir ---
let blokEkleParam = null;
async function blokEkleBaslat() {
  const adlar = Object.keys(D.blok || {});
  if (!adlar.length) throw 'Önce "Blok yap" ile bir blok tanımlayın';
  const s = form('Blok ekle', [
    { ad: 'Blok', secenek: adlar },
    { ad: 'Ölçek X', deger: 1 },
    { ad: 'Ölçek Y', deger: 1 },
    { ad: 'Açı (grad)', deger: 0 },
  ]);
  blokKucukResim((v) => v);
  const v = await s;
  if (!v) return;
  const p = { blok: v[0], sx: num_(v[1]), sy: num_(v[2]), rot: num_(v[3]) };
  if (!p.sx || !p.sy) throw 'Ölçek sıfır olamaz';
  const etiketler = blokEtiketleri(p.blok);
  if (etiketler.length) {
    const d = await form('Blok öznitelikleri', etiketler.map((ad) => ({ ad, bos: true })));
    if (!d) return;
    p.oz = Object.fromEntries(etiketler.map((k, i) => [k, d[i]]));
  }
  blokEkleParam = p;
  setTool('BI');
}
TOOLS.BI = ['Blok ekle', 'Eklenecek noktayı tıklayın'];
ARAC.BI = (p) => {
  if (blokEkleParam) add({ t: 'I', p: [p], ...structuredClone(blokEkleParam) });
};
komutEkle('Objeler', 'Blok ekle', blokEkleBaslat, 'Giriş', 'Çizim');
// canlı önizleme: blok imlecin ucunda yarı saydam görünür
olay.dinle('cizildi', () => {
  if (tool != 'BI' || !mouse || !blokEkleParam || !D.blok?.[blokEkleParam.blok]) return;
  g.save();
  g.globalAlpha = 0.5;
  blokCiz({ t: 'I', layer: cur, p: [mouse], ...blokEkleParam });
  g.restore();
});

// --- Pencerede seçili bloğun küçük resmi; adAl seçenek metninden blok adını çıkarır ---
function blokKucukResim(adAl) {
  const secim = dlg.querySelector('select');
  if (!secim) return;
  const c = Object.assign(document.createElement('canvas'), { width: 220, height: 140, className: 'blok-resim' });
  c.style.cssText = 'display:block;margin:6px auto;max-width:100%;border:1px solid #8886;color:inherit';
  secim.parentElement.after(c);
  const ciz = () => {
    const k = c.getContext('2d');
    k.clearRect(0, 0, c.width, c.height);
    const nesneler = blokObjeleri({ t: 'I', p: [[0, 0, 0]], blok: adAl(secim.value) }),
      cizgiler = nesneler.map((n) => (n.t == 'T' || n.t == 'P' ? [n.p[0]] : secimCizgileri(n))),
      duz = nesneler.flatMap((n, i) => (n.t == 'T' || n.t == 'P' ? cizgiler[i] : cizgiler[i].flat()));
    if (!duz.length) return;
    let a = Infinity, b = Infinity, x = -Infinity, y = -Infinity;
    for (const [p, q] of duz) (a = Math.min(a, p)), (b = Math.min(b, q)), (x = Math.max(x, p)), (y = Math.max(y, q));
    const o = Math.min((c.width - 30) / (x - a || 1), (c.height - 30) / (y - b || 1)),
      T = (p) => [c.width / 2 + (p[0] - (a + x) / 2) * o, c.height / 2 - (p[1] - (b + y) / 2) * o];
    k.strokeStyle = k.fillStyle = getComputedStyle(c).color;
    nesneler.forEach((n, i) => {
      if (n.t == 'T') {
        k.font = Math.min(24, Math.max(9, (n.h || 1) * o)) + 'px sans-serif';
        k.fillText(n.text, ...T(n.p[0]));
      } else if (n.t == 'P') k.fillRect(...T(n.p[0]).map((v) => v - 2), 4, 4);
      else
        for (const l of cizgiler[i]) {
          k.beginPath();
          l.forEach((p, j) => k[j ? 'lineTo' : 'moveTo'](...T(p)));
          k.stroke();
        }
    });
  };
  secim.addEventListener('change', ciz);
  ciz();
}

// --- DXF ver: bloklar gerçek BLOCKS tanımı + INSERT olarak yazılır ---
// İçinde delikli alan olan blok varsa (XDATA gerektirir) eskisi gibi düzleştirilir.
// Resimli projede resim-dxf.js blokları zaten düzleştirip verir.
function blokluDxfMetni(nesneler) {
  // öznitelikli örnekler değerleri kaybolmasın diye parçalanarak yazılır
  // Yalnız “{AD}” biçimindeki yazılar ATTDEF / ATTRIB olabilir; karışık yazılı ya da iç içe öznitelikli blok parçalanır
  const tekEtiket = (o) => o.t == 'T' && /^\{[^{}\s]+\}$/.test(o.text),
    ozUygun = (ad) => blokEtiketleri(ad).every((k) => D.blok[ad].ic.some((o) => tekEtiket(o) && o.text == `{${k}}`)) &&
      D.blok[ad].ic.every((o) => tekEtiket(o) || (o.t != 'TB' && o.t != 'I' && !String(o.text ?? '').includes('{')) || (o.t == 'I' && !blokEtiketleri(o.blok).length));
  nesneler = nesneler.flatMap((e) => (e.t == 'I' && blokEtiketleri(e.blok).length && !ozUygun(e.blok) ? blokObjeleri(e) : [e]));
  if (!nesneler.some((e) => e.t == 'I')) return dxfMetni(nesneler);
  const adlar = new Set();
  const topla = (liste) => {
    for (const e of liste)
      if (e.t == 'I' && D.blok?.[e.blok] && !adlar.has(e.blok)) {
        adlar.add(e.blok);
        topla(D.blok[e.blok].ic);
      }
  };
  topla(nesneler);
  if ([...adlar].some((a) => D.blok[a].ic.some((e) => e.delik?.length)))
    return dxfMetni(nesneler.flatMap((e) => (e.t == 'I' ? blokObjeleri(e) : [e])));
  const insert = (e) =>
    [0, 'INSERT', 8, dxfKatman(e.layer), 2, dxfBlokAdi(e.blok), 10, e.p[0][0], 20, e.p[0][1], 30, e.p[0][2] || 0,
      41, e.sx ?? 1, 42, e.sy ?? 1, 43, 1, 50, (e.rot || 0) * 0.9, ...oznitelikler(e)].join('\r\n');
  // INSERT'e bağlı ATTRIB kayıtları: yazının dünya konumu tek elemanlı geçici blokla bulunur
  const oznitelikler = (e) => {
    const ekler = (D.blok?.[e.blok]?.ic || []).filter(tekEtiket).flatMap((o) => {
      const gecici = '\u0001oz';
      D.blok[gecici] = { taban: D.blok[e.blok].taban, ic: [{ ...o, text: 'x' }] };
      const [y] = blokObjeleri({ ...e, blok: gecici });
      delete D.blok[gecici];
      const ad = o.text.slice(1, -1);
      return [0, 'ATTRIB', 8, dxfKatman(y.layer), 10, y.p[0][0], 20, y.p[0][1], 30, y.p[0][2] || 0, 40, y.h || 1,
        1, esc(String(e.oz?.[ad] ?? '')), 2, dxfBlokAdi(ad), 70, 0, 50, (y.rot || 0) * 0.9];
    });
    return ekler.length ? [66, 1, ...ekler, 0, 'SEQEND', 8, dxfKatman(e.layer)] : [];
  };
  // ENTITIES bölümünün içi: iç içe bloklar INSERT, kalanlar mevcut yazıcıdan
  const govde = (liste, blokta) => {
    const metin = dxfMetni(liste.filter((e) => e.t != 'I' && !(blokta && tekEtiket(e)))),
      bas = metin.indexOf('\r\nENTITIES') + '\r\nENTITIES'.length,
      son = metin.lastIndexOf('\r\n0\r\nENDSEC');
    const ic = metin.slice(bas, son);
    const tanimlar = (blokta ? liste.filter(tekEtiket) : []).map((o) =>
      '\r\n' + [0, 'ATTDEF', 8, dxfKatman(o.layer), 10, o.p[0][0], 20, o.p[0][1], 30, o.p[0][2] || 0, 40, o.h || 1,
        1, '', 3, esc(o.text.slice(1, -1)), 2, esc(o.text.slice(1, -1)), 70, 0, 50, (o.rot || 0) * 0.9].join('\r\n')).join('');
    return { metin, bas, son, ic: ic + tanimlar + liste.filter((e) => e.t == 'I' && D.blok?.[e.blok]).map((e) => '\r\n' + insert(e)).join('') };
  };
  const bloklar = [...adlar]
    .map((ad) => {
      const b = D.blok[ad],
        t = b.taban;
      return (
        [0, 'BLOCK', 8, '0', 2, dxfBlokAdi(ad), 70, 0, 10, t[0], 20, t[1], 30, t[2] || 0, 3, dxfBlokAdi(ad)].join('\r\n') +
        govde(b.ic.flatMap((o) => (o.t == 'TB' ? tabloObjeleri(o) : [o])), true).ic +
        '\r\n0\r\nENDBLK\r\n8\r\n0'
      );
    })
    .join('\r\n');
  const g = govde(nesneler),
    tam = g.metin.slice(0, g.bas) + g.ic + g.metin.slice(g.son);
  return tam.replace('0\r\nSECTION\r\n2\r\nENTITIES', () => `0\r\nSECTION\r\n2\r\nBLOCKS\r\n${bloklar}\r\n0\r\nENDSEC\r\n0\r\nSECTION\r\n2\r\nENTITIES`);
}

// --- DXF al: BLOCK tanımı D.blok'a, INSERT native 'I' örneğine dönüşür (iç içe blok desteklenir);
// DIMENSION eskisi gibi düzleştirilmeye devam eder ---
const blokDxfOnbellek = new WeakMap(); // aynı blok tanımı bir okumada bir kez çevrilir
dxfOkuKaydet('INSERT', (c, blok, derin, say) => {
  const o = c.o,
    num = (k, d = 0) => (k in o ? +o[k] : d),
    n = unesc(o[8] || '0'),
    ad = unesc(o[2] || ''),
    b = blok[ad];
  if (!b || derin > 8) {
    say(c.type);
    return [];
  }
  D.blok ||= {};
  if (!blokDxfOnbellek.has(b)) {
    D.blok[ad] = { taban: b.taban, ic: b.ic.flatMap((e) => dxfObje(e, blok, derin + 1, say)) };
    blokDxfOnbellek.set(b, true);
  }
  // öznitelik değerleri (ATTRIB) örneğe yazılır
  const oz = Object.fromEntries(
    c.kids.filter((k) => k.type == 'ATTRIB' && k.o[2]).map((k) => [dxfEtiket(k.o[2]), dxfSembol(unesc(k.o[1] || ''))]),
  );
  const ins = [num(10), num(20), num(30)],
    sx = num(41, 1),
    sy = num(42, 1),
    rotDeg = num(50),
    a = (rotDeg * Math.PI) / 180,
    ca = Math.cos(a),
    sa = Math.sin(a),
    sutun = num(70, 1) || 1,
    sira = num(71, 1) || 1;
  if (sutun * sira > 1000) {
    say('çok büyük blok dizisi');
    return [];
  }
  const s = [];
  for (let i = 0; i < sutun; i++)
    for (let j = 0; j < sira; j++) {
      const x = i * num(44),
        y = j * num(45);
      s.push({
        layer: n,
        t: 'I',
        p: [[ins[0] + x * ca - y * sa, ins[1] + x * sa + y * ca, ins[2]]],
        blok: ad,
        ...(Object.keys(oz).length && { oz: { ...oz } }),
        sx,
        sy,
        rot: (((rotDeg * 200) / 180) % 400 + 400) % 400,
      });
    }
  return s;
});

turKaydet('I', {
  vur(e, a, b) {
    for (const n of blokObjeleri(e)) if (objeVur(n, a, b)) return true;
  },
});
