// VM-02 tablo nesnesi
// Nesne: { t:'TB', layer, p:[[Y,X,Z]] (sol üst köşe), satir:[[hücre,...],...], h: yazı yüksekliği (m), rot(grad, saat yönünün tersine),
//          en:[sütun genişliği m, 0: otomatik], hiza:['sol'|'orta'|'sağ'], birlesik:[[satır,sütun,satır sayısı,sütun sayısı]] }
// Hücrede alt satır '\n' karakteridir (pencerede \n yazılır).
// çizgi ve yazılar her seferinde yeniden üretilir.

// sekme (Excel'den yapıştırma) veya ; ile ayrılmış satırlar
function tabloAyristir(metin) {
  // baştaki/sondaki boş satırlar atılır; aradakiler birleşik hücre için korunur
  const satirlar = String(metin).replace(/^(\s*\n)+|(\n\s*)+$/g, '').split(/\r?\n/),
    ayrac = satirlar.some((s) => s.includes('\t')) ? '\t' : ';',
    satir = satirlar.map((s) => s.split(ayrac).map((h) => h.trim().replaceAll('\\n', '\n'))),
    n = Math.max(0, ...satir.map((s) => s.length));
  return satir.map((s) => [...s, ...Array(n - s.length).fill('')]);
}
const tabloMetni = (satir) => {
  const ayrac = satir.some((s) => s.some((h) => h.includes(';'))) ? '\t' : ';';
  return satir.map((s) => s.map((h) => h.replaceAll('\n', '\\n')).join(ayrac)).join('\n');
};

// yazının yüksekliğine oranla genişliği (geniş harfler hücreden taşmasın)
function yaziEni(t) {
  g.save();
  g.font = '100px sans-serif';
  const w = g.measureText(t).width / 100;
  g.restore();
  return w;
}
const birlesikBul = (e, i, j) => (e.birlesik || []).find(([r, c, n, m]) => i >= r && i < r + n && j >= c && j < c + m);

// x: sütun sınırları, y: satır sınırları (tablonun üstünden aşağı, artı)
function tabloOlcu(e) {
  const h = e.h || 1,
    sutun = e.satir[0]?.length || 0,
    eni = (t) => Math.max(...t.split('\n').map(yaziEni)) * 1.1 + 1,
    elle = (j) => e.en?.[j] > 0,
    gen = Array.from({ length: sutun }, (_, j) =>
      elle(j)
        ? e.en[j]
        : Math.max(3, ...e.satir.map((s, i) => ((birlesikBul(e, i, j)?.[3] || 1) > 1 ? 0 : eni(s[j])))) * h,
    );
  // birleşik hücrenin yazısı sığmıyorsa otomatik olan son sütunu genişlet
  for (const [r, c, , m] of e.birlesik || []) {
    if (m < 2) continue;
    const eksik = eni(e.satir[r][c]) * h - gen.slice(c, c + m).reduce((t, v) => t + v, 0);
    let j = c + m - 1;
    while (j >= c && elle(j)) j--;
    if (eksik > 0 && j >= c) gen[j] += eksik;
  }
  const x = [0],
    y = [0];
  for (const w of gen) x.push(x.at(-1) + w);
  e.satir.forEach((s, i) => {
    // çok satırlı birleşik hücre yüksekliğini kapladığı satırlara paylaştırır
    const n = Math.max(
      1,
      ...s.map((t, j) => Math.ceil(t.split('\n').length / (birlesikBul(e, i, j)?.[2] || 1))),
    );
    y.push(y[i] + (1.4 * n + 0.4) * h);
  });
  for (const [r, c, n] of e.birlesik || []) {
    const eksik = (1.4 * e.satir[r][c].split('\n').length + 0.4) * h - (y[r + n] - y[r]);
    if (eksik > 1e-9) for (let i = r + n; i < y.length; i++) y[i] += eksik;
  }
  return { h, x, y };
}
// tablonun yerel (sağa u, yukarı v) koordinatını çizim koordinatına çevirir
function tabloNokta(e, u, v) {
  const a = ((e.rot || 0) * Math.PI) / 200,
    o = e.p[0];
  return [o[0] + u * Math.cos(a) - v * Math.sin(a), o[1] + u * Math.sin(a) + v * Math.cos(a), o[2] || 0];
}
function tabloKoseleri(e) {
  const { x, y } = tabloOlcu(e),
    w = x.at(-1),
    alt = -y.at(-1);
  return [[0, 0], [w, 0], [w, alt], [0, alt]].map(([u, v]) => tabloNokta(e, u, v));
}
// çizgi ve yazı olarak açılım: ekran, DXF, pafta, yakalama, patlatma ve blok ortak kullanır
function tabloObjeleri(e) {
  const { h, x, y } = tabloOlcu(e),
    satir = y.length - 1,
    sutun = x.length - 1,
    ortak = { layer: e.layer, renk: e.renk, kal: e.kal, tip: e.tip },
    cizgi = (a, b) => ({ ...ortak, t: 'L', p: [tabloNokta(e, ...a), tabloNokta(e, ...b)] }),
    out = [];
  // birleşik hücrenin içinden geçen parçalar atlanır, bitişik parçalar tek çizgi olur
  const cizgiler = (adet, boy, ayni, uc) => {
    for (let i = 0; i <= adet; i++) {
      let bas = null;
      for (let j = 0; j <= boy; j++) {
        const var_ = j < boy && !(i > 0 && i < adet && ayni(i, j));
        if (var_ && bas === null) bas = j;
        if (!var_ && bas !== null) {
          out.push(cizgi(uc(i, bas), uc(i, j)));
          bas = null;
        }
      }
    }
  };
  const ic = (a, b) => a && a === b;
  cizgiler(satir, sutun, (i, j) => ic(birlesikBul(e, i - 1, j), birlesikBul(e, i, j)), (i, j) => [x[j], -y[i]]);
  cizgiler(sutun, satir, (j, i) => ic(birlesikBul(e, i, j - 1), birlesikBul(e, i, j)), (j, i) => [x[j], -y[i]]);
  e.satir.forEach((s, i) =>
    s.forEach((metin, j) => {
      const b = birlesikBul(e, i, j);
      if (!metin || (b && (b[0] != i || b[1] != j))) return;
      const [n, m] = b ? [b[2], b[3]] : [1, 1],
        parca = metin.split('\n'),
        en = x[j + m] - x[j],
        bos = (y[i + n] - y[i] - (1.4 * parca.length + 0.4) * h) / 2,
        hiza = e.hiza?.[j] || 'sol',
        u = hiza == 'sağ' ? x[j + m] - 0.5 * h : hiza == 'orta' ? x[j] + en / 2 : x[j] + 0.5 * h;
      parca.forEach((t, k) => {
        if (!t) return;
        // elle daraltılan sütunda yazı sıkıştırılır
        const gen = Math.min(1, Math.max(0, en - h) / (yaziEni(t) * h)) || 1;
        out.push({
          ...ortak,
          t: 'T',
          p: [tabloNokta(e, u, -(y[i] + bos + (1.35 + 1.4 * k) * h))],
          text: t,
          h,
          rot: e.rot || 0,
          ...(hiza != 'sol' && { hiza }),
          ...(gen < 0.999 && { gen }),
        });
      });
    }),
  );
  return out;
}
// döndürülmüş, hizalı ve sıkıştırılmış yazı (tablo ve blok içi ortak)
function yaziCiz(o) {
  const boy = o.h ? o.h * view.k : 12;
  if (boy < 2) return; // çok uzakta yazı okunmaz
  g.save();
  g.translate(...S(o.p[0]));
  g.rotate((-(o.rot || 0) * Math.PI) / 200);
  g.font = boy + 'px sans-serif';
  g.textAlign = { orta: 'center', sağ: 'right' }[o.hiza] || 'left';
  g.scale(o.gen || 1, 1);
  (o.text || '').split('\n').forEach((t, i) => g.fillText(t, 0, i * boy * 1.4));
  g.restore();
}
function tabloCiz(e) {
  for (const o of tabloObjeleri(e))
    if (o.t == 'T') yaziCiz(o);
    else {
      path(o);
      g.stroke();
    }
}

// --- Pencere metni <-> nesne ('-' : yok / otomatik) ---
const listeAyir = (s) => (String(s).trim() == '-' ? [] : String(s).split(';').map((v) => v.trim()));
function tabloEnOku(metin, sutun) {
  const en = listeAyir(metin).slice(0, sutun).map((v) => {
    if (!v || v == 'oto') return 0;
    const n = num_(v);
    if (!(n > 0)) throw 'Sütun genişliği sıfırdan büyük olmalı: ' + v;
    return n;
  });
  return en.some(Boolean) ? en : undefined;
}
function tabloHizaOku(metin, sutun) {
  const hiza = listeAyir(metin).slice(0, sutun).map((v) => {
    const h = { '': 'sol', sol: 'sol', orta: 'orta', sağ: 'sağ', sag: 'sağ' }[v.toLocaleLowerCase('tr')];
    if (!h) throw 'Hizalama sol, orta veya sağ olmalı: ' + v;
    return h;
  });
  return hiza.some((h) => h != 'sol') ? hiza : undefined;
}
// "1:1-1:3, 2:1-3:1" (satır:sütun, 1'den başlar)
function tabloBirlesikOku(metin, satir) {
  if (String(metin).trim() == '-') return undefined;
  const out = String(metin)
    .split(',')
    .map((parca) => {
      const m = /^\s*(\d+):(\d+)\s*-\s*(\d+):(\d+)\s*$/.exec(parca);
      if (!m) throw 'Birleşik hücre biçimi 1:1-1:3 olmalı';
      const [a, b, c, d] = m.slice(1).map((v) => v - 1),
        r = Math.min(a, c),
        s = Math.min(b, d),
        n = Math.abs(c - a) + 1,
        k = Math.abs(d - b) + 1;
      if (r < 0 || s < 0 || r + n > satir.length || s + k > satir[0].length) throw 'Birleşik hücre tablonun dışında: ' + parca;
      for (let i = r; i < r + n; i++)
        for (let j = s; j < s + k; j++)
          if ((i > r || j > s) && satir[i][j]) throw `Birleşecek hücrede yazı var (${i + 1}:${j + 1}), önce boşaltın`;
      return [r, s, n, k];
    });
  out.forEach(([r, s, n, k], i) => {
    if (out.slice(i + 1).some(([a, b, c, d]) => r < a + c && a < r + n && s < b + d && b < s + k))
      throw 'Birleşik alanlar üst üste biniyor';
  });
  return out;
}
const tabloBirlesikMetni = (b) =>
  b?.length ? b.map(([r, c, n, m]) => `${r + 1}:${c + 1}-${r + n}:${c + m}`).join(', ') : '-';

// --- Seçim: çizgilerin yanında tablonun içine tıklamak da seçer ---
// kenara denk gelmezse içine tıklayarak da seçilir
turKaydet('TB', { icAlan: (e) => tabloKoseleri(e) });
olay.dinle('bilgi', () => {
  const e = sel.size == 1 && [...sel][0];
  if (e && e.t == 'TB') $('#info').textContent += `\nTablo: ${e.satir.length} satır x ${e.satir[0].length} sütun`;
});

// --- Ekleme ---
const tabloAlanlari = (metin, h) => [
  { ad: 'İçerik (her satır bir tablo satırı; hücreler ; veya sekme ile)', deger: metin, cok: true },
  { ad: 'Yazı yüksekliği (m)', deger: h },
];
function tabloDegerleri(metin, yuk) {
  const satir = tabloAyristir(metin),
    h = num_(yuk);
  if (!satir.some((s) => s.some(Boolean))) throw 'Tablo içeriği boş';
  if (satir.length * satir[0].length > 2000) throw 'Tablo en çok 2000 hücre olabilir';
  if (!(h > 0)) throw 'Yazı yüksekliği sıfırdan büyük olmalı';
  return { satir, h };
}
let tabloParam = null;
async function tabloBaslat() {
  const v = await form('Tablo', tabloAlanlari(undefined, (2.5 * (D.ayar?.olcek || 1000)) / 1000));
  if (!v) return;
  tabloParam = tabloDegerleri(v[0], v[1]);
  setTool('TBL');
}
TOOLS.TBL = ['Tablo', 'Tablonun sol üst köşesini tıklayın'];
ARAC.TBL = (p) => {
  if (!tabloParam) return;
  add({ t: 'TB', p: [p], rot: 0, ...structuredClone(tabloParam) });
  tabloParam = null;
  setTool('sec');
};
komutEkle('Objeler', 'Tablo', tabloBaslat, 'Giriş', 'Çizim');

// --- Özellikler ---
turKaydet('TB', {
  async ozellikler(e) {
    const s = form('Özellikler', [
      { ad: 'Tabaka', deger: e.layer, secenek: D.ly.map((l) => l.n) },
      ...tabloAlanlari(tabloMetni(e.satir), e.h),
      { ad: 'Sütun genişlikleri (m; örnek: oto;12;8, - : hepsi otomatik)', deger: e.en ? e.en.map((w) => w || 'oto').join(';') : '-' },
      { ad: 'Sütun hizaları (örnek: sol;orta;sağ, - : sola)', deger: e.hiza ? e.hiza.join(';') : '-' },
      { ad: 'Birleşik hücreler (satır:sütun, örnek: 1:1-1:3, - : yok)', deger: tabloBirlesikMetni(e.birlesik) },
      { ad: 'Açı (grad, saat yönünün tersine)', deger: e.rot || 0 },
      { ad: 'Y', deger: f3(e.p[0][0]) },
      { ad: 'X', deger: f3(e.p[0][1]) },
      { ad: 'Z', deger: f3(e.p[0][2] || 0) },
    ]);
    dlg.querySelector('button[value=ok]').textContent = 'Uygula';
    const v = await s;
    if (!v) return;
    const d = tabloDegerleri(v[1], v[2]),
      sutun = d.satir[0].length,
      o = {
        ...structuredClone(e),
        ...d,
        layer: v[0],
        en: tabloEnOku(v[3], sutun),
        hiza: tabloHizaOku(v[4], sutun),
        birlesik: tabloBirlesikOku(v[5], d.satir),
        rot: num_(v[6]),
        p: [[num_(v[7]), num_(v[8]), num_(v[9])]],
      };
    mark();
    ensure(o.layer);
    D.e[D.e.indexOf(e)] = o;
    sel = new Set([o]);
    refresh();
  },
});

// --- Seçili noktalardan koordinat tablosu (o anki değerlerin kopyası) ---
async function koordinatTablosu() {
  const n = [...sel].filter((e) => e.t == 'P').sort((a, b) => String(a.name).localeCompare(String(b.name), 'tr', { numeric: true }));
  if (!n.length) throw 'Önce noktaları seçin';
  if (n.length > 499) throw 'Tabloya en çok 499 nokta sığar';
  tabloParam = {
    satir: [['Nokta', 'Y', 'X', 'Z'], ...n.map((e) => [String(e.name || '-'), ...[0, 1, 2].map((i) => (e.p[0][i] || 0).toFixed(3))])],
    h: (2.5 * (D.ayar?.olcek || 1000)) / 1000,
    hiza: ['sol', 'sağ', 'sağ', 'sağ'],
  };
  setTool('TBL');
}
komutEkle('Objeler', 'Koordinat tablosu', koordinatTablosu, 'Giriş', 'Çizim');
