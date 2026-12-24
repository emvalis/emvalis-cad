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
  return out;
}
// KML/GeoJSON/SHP için: blok örneklerini gerçek nesnelerine açar, blok adını öznitelik olarak ekler
function blokDuz(liste) {
  return liste.flatMap((e) => (e.t == 'I' ? blokObjeleri(e).filter((n) => !n.tablo).map((n) => ({ ...n, oz: { ...n.oz, blok: e.blok } })) : [e]));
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
    g.strokeStyle = g.fillStyle = vurgu || n.renk || l.c;
    g.lineWidth = (n.kal || l.kal || 1) + (sel.has(e) ? 1.5 : 0);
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
    const s = form('Özellikler', [
      { ad: 'Tabaka', deger: e.layer, secenek: D.ly.map((l) => l.n) },
      { ad: 'Blok', deger: e.blok, secenek: Object.keys(D.blok || {}) },
      { ad: 'Y', deger: f3(e.p[0][0]) },
      { ad: 'X', deger: f3(e.p[0][1]) },
      { ad: 'Z', deger: f3(e.p[0][2] || 0) },
      { ad: 'Ölçek X', deger: e.sx ?? 1 },
      { ad: 'Ölçek Y', deger: e.sy ?? 1 },
      { ad: 'Açı (grad, saat yönünün tersine)', deger: e.rot || 0 },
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
  if (s.some(kilitliNokta)) throw 'Seçimde kilitli nokta var; önce kilidi açın';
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
  const v = await form('Blok ekle', [
    { ad: 'Blok', secenek: adlar },
    { ad: 'Ölçek X', deger: 1 },
    { ad: 'Ölçek Y', deger: 1 },
    { ad: 'Açı (grad)', deger: 0 },
  ]);
  if (!v) return;
  const p = { blok: v[0], sx: num_(v[1]), sy: num_(v[2]), rot: num_(v[3]) };
  if (!p.sx || !p.sy) throw 'Ölçek sıfır olamaz';
  blokEkleParam = p;
  setTool('BI');
}
TOOLS.BI = ['Blok ekle', 'Eklenecek noktayı tıklayın'];
ARAC.BI = (p) => {
  if (blokEkleParam) add({ t: 'I', p: [p], ...blokEkleParam });
};
komutEkle('Objeler', 'Blok ekle', blokEkleBaslat, 'Giriş', 'Çizim');

// --- DXF ver: bloklar gerçek BLOCKS tanımı + INSERT olarak yazılır ---
// İçinde delikli alan olan blok varsa (XDATA gerektirir) eskisi gibi düzleştirilir.
// Resimli projede resim-dxf.js blokları zaten düzleştirip verir.
function blokluDxfMetni(nesneler) {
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
    [0, 'INSERT', 8, esc(e.layer), 2, esc(e.blok), 10, e.p[0][0], 20, e.p[0][1], 30, e.p[0][2] || 0,
      41, e.sx ?? 1, 42, e.sy ?? 1, 43, 1, 50, (e.rot || 0) * 0.9].join('\r\n');
  // ENTITIES bölümünün içi: iç içe bloklar INSERT, kalanlar mevcut yazıcıdan
  const govde = (liste) => {
    const metin = dxfMetni(liste.filter((e) => e.t != 'I')),
      bas = metin.indexOf('\r\nENTITIES') + '\r\nENTITIES'.length,
      son = metin.lastIndexOf('\r\n0\r\nENDSEC');
    const ic = metin.slice(bas, son);
    return { metin, bas, son, ic: ic + liste.filter((e) => e.t == 'I' && D.blok?.[e.blok]).map((e) => '\r\n' + insert(e)).join('') };
  };
  const bloklar = [...adlar]
    .map((ad) => {
      const b = D.blok[ad],
        t = b.taban;
      return (
        [0, 'BLOCK', 8, '0', 2, esc(ad), 70, 0, 10, t[0], 20, t[1], 30, t[2] || 0, 3, esc(ad)].join('\r\n') +
        govde(b.ic.flatMap((o) => (o.t == 'TB' ? tabloObjeleri(o) : [o]))).ic +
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
