// J1 parsel bilgisi, J2 yüzölçümü yanılma sınırı
// Tapu Planlarında Yanılma Sınırının Belirlenmesi Hakkında Yönetmelik, m.8 (RG 27.09.2022 / 31966)
const PARSEL_ALAN = ['ada', 'parsel', 'mahalle', 'pafta', 'tapu_alani', 'nitelik'];
// arşiv onaylı koordinatlı parsel: artan oranlı tablo
function sinirArsiv(alan) {
  let alt = 0,
    s = 0;
  for (const [ust, oran] of [[10, 0.05], [100, 0.02], [500, 0.01], [1000, 0.005], [5000, 0.004], [25000, 0.003], [Infinity, 0.0015]]) {
    if (alan <= alt) break;
    s += (Math.min(alan, ust) - alt) * oran;
    alt = ust;
  }
  return s;
}
// geçici koordinatlı parsel: her köşeye r yarıçaplı hata çemberi (1 grad adımlı), en küçük ve en büyük alan
function sinirGecici(p, r) {
  const yon = Math.sign(isaretli(p)),
    n = p.length;
  return [-1, 1].map((buyut) => {
    const q = p.map((a) => [...a]);
    for (let tur = 0; tur < 30; tur++)
      for (let i = 0; i < n; i++) {
        const o = q[(i + n - 1) % n],
          s = q[(i + 1) % n],
          k = buyut * yon,
          gx = k * (s[1] - o[1]),
          gy = k * (o[0] - s[0]),
          t = Math.round(Math.atan2(gy, gx) / G) * G;
        q[i] = [p[i][0] + r * Math.cos(t), p[i][1] + r * Math.sin(t)];
      }
    return area(q);
  });
}
const parselMi = (e) => e.t == 'L' && e.closed;
// bölünen veya birleşen parsele numara ve tapu alanı taşınmaz
function yeniParsel(e) {
  if (!e.oz) return e;
  const { parsel, tapu_alani, ...oz } = e.oz;
  return { ...e, oz };
}
async function parselBilgi() {
  const s = [...sel].filter(parselMi);
  if (!s.length) throw 'Önce kapalı alan (parsel) seçin';
  const o = s[0].oz || {},
    tek = s.length == 1,
    F = [
      { ad: 'Mahalle / köy', deger: o.mahalle ?? '' },
      { ad: 'Pafta', deger: o.pafta ?? '' },
      { ad: 'Ada', deger: o.ada ?? '' },
      { ad: tek ? 'Parsel' : 'İlk parsel no (seçim sırasıyla artar)', deger: o.parsel ?? '' },
      { ad: 'Nitelik', deger: o.nitelik ?? '' },
      ...(tek ? [{ ad: `Tapu alanı m² (hesap: ${netAlan(s[0]).toFixed(2)})`, deger: o.tapu_alani ?? '' }] : []),
    ];
  const bekle = form(tek ? 'Parsel bilgisi' : `Parsel bilgisi (${s.length} alan, boş alanlar değişmez)`, F);
  for (const i of dlg.querySelectorAll('input')) i.required = false;
  const v = await bekle;
  if (!v) return;
  const [mahalle, pafta, ada, no, nitelik, tapu] = v;
  if (!tek && no && !/^\d+$/.test(no)) throw 'İlk parsel numarası tam sayı olmalı';
  const alan = tapu ? num_(tapu) : '';
  if (tapu && !(alan > 0)) throw 'Tapu alanı sıfırdan büyük olmalı';
  mark();
  s.forEach((e, i) => {
    const y = { mahalle, pafta, ada, nitelik, parsel: no && (tek ? no : String(+no + i)), ...(tek && { tapu_alani: alan }) },
      oz = { ...e.oz };
    for (const [k, d] of Object.entries(y))
      if (d !== '') oz[k] = d;
      else if (tek) delete oz[k];
    e.oz = oz;
  });
  refresh();
  const say = {};
  for (const e of D.e) if (parselMi(e) && e.oz?.parsel) (say[[e.oz.mahalle, e.oz.ada, e.oz.parsel].join('/')] ||= []).push(e);
  const cift = Object.keys(say).filter((k) => say[k].length > 1);
  if (cift.length) bildir('Uyarı: aynı mahalle/ada/parsel birden fazla alanda: ' + cift.slice(0, 5).join(', '));
}
function alanKontrolHesap(liste, r) {
  return liste.map((e) => {
    const hesap = +netAlan(e).toFixed(2),
      tapu = +e.oz.tapu_alani,
      [alt, ust] = r ? sinirGecici(e.p, r) : [hesap - sinirArsiv(hesap), hesap + sinirArsiv(hesap)];
    return { ada: e.oz.ada || '', parsel: e.oz.parsel || '', tapu, hesap, fark: tapu - hesap, alt, ust, uygun: tapu >= alt - 0.005 && tapu <= ust + 0.005 };
  });
}
async function alanKontrol() {
  const aday = (sel.size ? [...sel] : D.e.filter((e) => layer(e.layer).v)).filter(parselMi),
    l = aday.filter((e) => +e.oz?.tapu_alani > 0);
  if (!l.length) throw 'Tapu alanı girilmiş parsel yok (önce “Parsel bilgisi”)';
  const v = await form(`Yanılma sınırı kontrolü (${l.length} parsel)`, [
    { ad: 'Koordinat niteliği', secenek: ['arşiv onaylı', 'geçici'] },
    { ad: 'Geçici ise nokta konum doğruluğu r (m, Yön. m.9 tablosu)', deger: '0.21' },
  ]);
  if (!v) return;
  const r = v[0] == 'geçici' ? num_(v[1]) : 0;
  if (v[0] == 'geçici' && !(r > 0)) throw 'r sıfırdan büyük olmalı';
  const s = alanKontrolHesap(l, r),
    disi = s.filter((x) => !x.uygun),
    csv = [
      ['Ada', 'Parsel', 'Tapu alanı', 'Hesap alanı', 'Fark (tapu-hesap)', 'Alt sınır', 'Üst sınır', 'Sonuç'],
      ...s.map((x) => [x.ada, x.parsel, tr(x.tapu, 2), tr(x.hesap, 2), tr(x.fark, 2), tr(x.alt, 2), tr(x.ust, 2), x.uygun ? 'İÇİNDE' : 'DIŞINDA']),
    ];
  down('yanilma-siniri.csv', '\ufeff' + csv.map((x) => x.join(';')).join('\r\n'));
  bildir(
    [`${s.length} parsel: ${s.length - disi.length} sınır içinde, ${disi.length} sınır dışında.`, ...disi.slice(0, 12).map((x) => `${x.ada}/${x.parsel}: fark ${x.fark.toFixed(2)} m²`), ...(aday.length > l.length ? [`${aday.length - l.length} alanda tapu alanı yok, kontrol edilmedi.`] : [])].join('\n'),
  );
}
komutEkle('Hesap', 'Parsel bilgisi', parselBilgi, 'Parsel', 'Kadastro');
komutEkle('Hesap', 'Yanılma sınırı', alanKontrol, 'Parsel', 'Kadastro');

// J3 yönlü / çok parçalı ifraz, J4 çoklu tevhit
// n·(p-o) <= c tarafında kalan parça
function yariKes(P, n, o, c) {
  const d = (p) => n[0] * (p[0] - o[0]) + n[1] * (p[1] - o[1]) - c,
    r = [];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      da = d(a),
      db = d(b);
    if (da <= 1e-9) r.push(a);
    if ((da < -1e-9 && db > 1e-9) || (da > 1e-9 && db < -1e-9)) r.push(lerp(a, b, da / (da - db)));
  });
  return r.filter((p, i) => dist(p, r[(i + r.length - 1) % r.length]) > 1e-6);
}
// hat sınırı tam iki yerde geçmiyorsa parça tek değildir
function ikiGecis(P, n, o, c) {
  const s = P.map((p) => n[0] * (p[0] - o[0]) + n[1] * (p[1] - o[1]) - c).filter((v) => Math.abs(v) > 1e-6);
  return s.filter((v, i) => v > 0 != s[(i + 1) % s.length] > 0).length == 2;
}
// yontem: 'paralel' | 'dik' | {yon:[dy,dx]}, olcut: 'alan' | 'eşit parça' | 'cephe'
// delikli alanda dönüş {p, delik} parçalarıdır ve alanlar net hesaplanır
function yonluIfraz(P, tik, yontem, olcut, degerler, delik) {
  const k = [...P, P[0]],
    h = near(k, tik),
    a = k[h.i],
    b = k[h.i + 1],
    l = dist(a, b),
    u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    s = Math.sign(isaretli(P));
  let n,
    o = a;
  if (yontem == 'paralel') n = [-u[1] * s, u[0] * s];
  else if (yontem == 'dik') {
    const sondan = h.t > 0.5;
    n = sondan ? [-u[0], -u[1]] : u;
    o = sondan ? b : a;
  } else {
    const [y, x] = yontem.yon,
      m = Math.hypot(y, x);
    if (!m) throw 'Doğrultu noktaları aynı';
    n = [-x / m, y / m];
    const ort = [0, 1].map((i) => P.reduce((t, p) => t + p[i], 0) / P.length);
    if (n[0] * (ort[0] - tik[0]) + n[1] * (ort[1] - tik[1]) < 0) n = [-n[0], -n[1]];
  }
  const toplam = netAlan({ p: P, delik });
  let adet = degerler;
  if (olcut == 'eşit parça') {
    const e = degerler[0];
    if (!(Number.isInteger(e) && e > 1 && e <= 200)) throw 'Parça sayısı 2 ile 200 arasında tam sayı olmalı';
    adet = Array(e - 1).fill(toplam / e);
  }
  if (!adet.length || adet.some((v) => !(v > 0))) throw 'Değerler sıfırdan büyük olmalı';
  if (olcut != 'cephe' && adet.reduce((t, v) => t + v, 0) >= toplam - 0.01) throw `İstenen alanların toplamı parsel alanından (${toplam.toFixed(2)} m²) küçük olmalı`;
  const parcalar_ = [];
  let kalan = delik ? { p: P, delik } : P,
    cephe = 0;
  for (const v of adet) {
    const iz = (delik ? kalan.p : kalan).map((p) => n[0] * (p[0] - o[0]) + n[1] * (p[1] - o[1]));
    let c;
    if (olcut == 'cephe') c = cephe += v;
    else {
      let alt = Math.min(...iz),
        ust = Math.max(...iz);
      for (let i = 0; i < 60; i++) {
        c = (alt + ust) / 2;
        let fazla;
        if (delik) fazla = yariAlan(halkalari(kalan), n, o, c) > v;
        else {
          const q = yariKes(kalan, n, o, c);
          fazla = q.length > 2 && area(q) > v;
        }
        if (fazla) ust = c;
        else alt = c;
      }
    }
    const hataMetni = 'Bu doğrultuda hat parseli iki parçaya ayırmıyor (girintili şekil veya fazla büyük değer)';
    if (delik) {
      const iki = delikliBol(kalan, n, o, c);
      if (!iki) throw hataMetni;
      parcalar_.push(iki[0]);
      kalan = iki[1];
      continue;
    }
    if (!ikiGecis(kalan, n, o, c)) throw hataMetni;
    parcalar_.push(yariKes(kalan, n, o, c));
    kalan = yariKes(kalan, [-n[0], -n[1]], o, -c);
  }
  return [...parcalar_, kalan];
}
TOOLS.YI = ['Yönlü ifraz', 'Referans (cephe) kenarını, parçaların başlayacağı uca yakın tıklayın'];
ARAC.YI = async (p) => {
  const e = [...sel][0];
  try {
    if (sel.size != 1 || !parselMi(e)) throw 'Önce tek bir kapalı alan seçin';
    const v = await form(`Yönlü ifraz (${netAlan(e).toFixed(2)} m²)`, [
      { ad: 'Kesim hattı', secenek: ['kenara dik', 'kenara paralel', 'iki nokta doğrultusuna paralel'] },
      { ad: 'Ölçüt', secenek: ['alan', 'eşit parça', 'cephe'] },
      { ad: 'Alanlar m² / parça sayısı / cepheler m (boşlukla)', deger: '' },
      { ad: 'Doğrultu noktaları (yalnız 3. seçenekte, iki nokta adı)', deger: '-' },
    ]);
    if (!v) return;
    let yontem = v[0] == 'kenara dik' ? 'dik' : 'paralel';
    if (v[0].startsWith('iki')) {
      const ad = v[3].split(/\s+/);
      if (ad.length != 2) throw 'İki nokta adını boşlukla yazın';
      const [a, b] = ad.map(nokta);
      yontem = { yon: [b[0] - a[0], b[1] - a[1]] };
    }
    if (v[1] == 'cephe' && yontem != 'dik') throw 'Cephe ölçütü yalnız “kenara dik” ile kullanılır';
    const sonuc = yonluIfraz(e.p, p, yontem, v[1], v[2].split(/[\s;]+/).filter(Boolean).map(num_), e.delik),
      l = sonuc.map((q) => (e.delik ? q : { p: q }));
    mark();
    D.e.splice(D.e.indexOf(e), 1, ...l.map((q) => delikliParca(yeniParsel(e), q)));
    sel.clear();
    setTool('sec');
    refresh();
    bildir(l.map((q, i) => `Parça ${i + 1}: ${netAlan(q).toFixed(2)} m²`).slice(0, 20).join('\n'));
  } catch (x) {
    bildir(x);
  }
};
function cokluTevhit() {
  const s = [...sel];
  if (s.length < 2 || !s.every(parselMi)) throw 'Komşu en az iki kapalı alan seçin';
  const { govde, delik } = tevhitDelikleri(s);
  let p = govde[0].p;
  const kalan = govde.slice(1);
  while (kalan.length) {
    let i = 0,
      r = null;
    for (; i < kalan.length && !(r = birlestir(p, kalan[i].p)); i++);
    if (!r) throw 'Alanların tümü ortak kenarlarla tek parça birleşmiyor. Hiçbir şey değiştirilmedi.';
    p = r;
    kalan.splice(i, 1);
  }
  if (delik.length && !delikUygun(p, delik)) throw 'Delikler birleşen alanla çakışıyor. Hiçbir şey değiştirilmedi.';
  const yeni = delikliParca(yeniParsel(govde[0]), { p, ...(delik.length && { delik }) }),
    tapu = s.map((e) => +e.oz?.tapu_alani);
  // tevhitte tapu alanı, hepsi biliniyorsa toplamdır
  if (tapu.every((t) => t > 0)) yeni.oz = { ...yeni.oz, tapu_alani: +tapu.reduce((t, v) => t + v, 0).toFixed(2) };
  mark();
  D.e = D.e.filter((e) => !sel.has(e));
  D.e.push(yeni);
  sel.clear();
  refresh();
  bildir(`${s.length} parsel birleştirildi: ${netAlan(yeni).toFixed(2)} m²`);
}
komutEkle(
  'Hesap',
  'İfraz (yönlü / çok parçalı)',
  async () => {
    if (sel.size != 1 || !parselMi([...sel][0])) return bildir('Önce tek bir kapalı alan seçin.');
    setTool('YI');
  },
  'Parsel',
  'İfraz ve tevhit',
);

// J5 yola terk, ihdas, alan dengeleme
const yuvarla2 = (v) => +v.toFixed(2);
// a-b hattının yol tarafında (yan) kalan kısımları ayırır; hepsi denetlenip tek adımda uygulanır
function yolaTerkUygula(secili, a, b, yan) {
  const l = dist(a, b);
  if (l < 0.001) throw 'Yol hattının iki noktası aynı';
  let n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const d = n[0] * (yan[0] - a[0]) + n[1] * (yan[1] - a[1]);
  if (Math.abs(d) < 0.001) throw 'Yol tarafını hattın dışında bir noktayla gösterin';
  if (d > 0) n = [-n[0], -n[1]];
  const yeni = new Map(),
    rapor = [];
  for (const e of secili) {
    const iz = e.p.map((p) => n[0] * (p[0] - a[0]) + n[1] * (p[1] - a[1]));
    if (!iz.some((v) => v < -0.001)) continue;
    const ad = [e.oz?.ada, e.oz?.parsel].filter(Boolean).join('/') || 'parsel';
    if (!iz.some((v) => v > 0.001)) throw `${ad} tümüyle yol tarafında kalıyor; hiçbir şey değiştirilmedi.`;
    const iki = e.delik ? delikliBol(e, n, a, 0) : ikiGecis(e.p, n, a, 0) && [{ p: yariKes(e.p, n, a, 0) }, { p: yariKes(e.p, [-n[0], -n[1]], a, 0) }];
    if (!iki) throw `${ad}: yol hattı parseli ikiden fazla yerden kesiyor; hiçbir şey değiştirilmedi.`;
    const [terk, kalan] = iki,
      oz = { ...e.oz };
    if (oz.tapu_alani) oz.tapu_alani = yuvarla2(oz.tapu_alani - netAlan(terk));
    layer('YOLA TERK');
    yeni.set(e, [
      { ...delikliParca(e, kalan), oz },
      { t: 'L', closed: true, layer: 'YOLA TERK', ...terk, oz: { ...(oz.ada && { ada: oz.ada }), nitelik: 'Yola terk' } },
    ]);
    rapor.push(`${ad}: terk ${netAlan(terk).toFixed(2)} m², kalan ${netAlan(kalan).toFixed(2)} m²`);
  }
  if (!yeni.size) throw 'Yol hattının o tarafında kalan seçili parsel yok';
  mark();
  D.e = D.e.flatMap((e) => yeni.get(e) || [e]);
  sel.clear();
  refresh();
  return rapor;
}
TOOLS.YT = ['Yola terk', 'Yeni yol sınırının iki noktasını, sonra yol tarafında bir noktayı verin'];
ARAC.YT = (p) => {
  pts.push(p);
  if (pts.length < 3) {
    $('#hint').textContent = pts.length == 1 ? 'Yol hattının ikinci noktasını verin' : 'Yol tarafında bir noktaya tıklayın';
    return draw();
  }
  const [a, b, yan] = pts;
  pts = [];
  try {
    const r = yolaTerkUygula([...sel].filter(parselMi), a, b, yan);
    setTool('sec');
    bildir(r.slice(0, 20).join('\n'));
  } catch (x) {
    draw();
    bildir(x);
  }
};
function ihdas() {
  if ([...sel].some((e) => e.delik)) return bildir('Delikli alanda bu işlem yapılamaz; önce delikleri ayırın.');
  const s = [...sel];
  if (s.length != 1 || !parselMi(s[0])) return bildir('İhdas edilecek tek bir kapalı alan seçin.');
  mark();
  layer('İHDAS');
  const e = s[0];
  Object.assign(e, { layer: 'İHDAS', oz: { ...e.oz, nitelik: 'İhdas', tapu_alani: yuvarla2(area(e.p)) } });
  refresh();
  bildir(`İhdas alanı: ${e.oz.tapu_alani.toFixed(2)} m². Komşu parselle birleştirmek için Tevhit kullanın.`);
}
// toplamı hedefe tam eşit, hesap alanıyla orantılı dağıtım (hane: 0 veya 2)
function dengele(alanlar, hedef, hane) {
  const k = 10 ** hane,
    T = alanlar.reduce((t, v) => t + v, 0),
    ham = alanlar.map((v) => ((v * hedef) / T) * k),
    r = ham.map(Math.floor);
  let artan = Math.round(hedef * k) - r.reduce((t, v) => t + v, 0);
  ham
    .map((v, i) => [v - r[i], i])
    .sort((x, y) => y[0] - x[0])
    .forEach(([, i]) => artan-- > 0 && r[i]++);
  return r.map((v) => v / k);
}
async function alanDengele() {
  const s = [...sel].filter(parselMi);
  if (s.length < 2) throw 'Dengelenecek parselleri seçin (en az 2)';
  const alanlar = s.map(netAlan),
    hesap = alanlar.reduce((t, v) => t + v, 0),
    tapu = s.every((e) => +e.oz?.tapu_alani > 0) ? s.reduce((t, e) => t + +e.oz.tapu_alani, 0) : 0;
  const v = await form(`Alan dengeleme (${s.length} parsel, hesap toplamı ${hesap.toFixed(2)} m²)`, [
    { ad: 'Kontrol (ada) alanı m²', deger: (tapu || hesap).toFixed(2) },
    { ad: 'Yuvarlama', secenek: ['desimetrekare (0,01)', 'metrekare (1)'] },
  ]);
  if (!v) return;
  const hedef = num_(v[0]),
    hane = v[1].startsWith('metre') ? 0 : 2,
    sinir = sinirArsiv(hedef);
  if (!(hedef > 0)) throw 'Kontrol alanı sıfırdan büyük olmalı';
  if (Math.abs(hedef - hesap) > sinir && !(await onay(`Fark ${(hedef - hesap).toFixed(2)} m², yanılma sınırı ${sinir.toFixed(2)} m². Sınır dışında; yine de dağıtılsın mı?`))) return;
  const d = dengele(alanlar, hedef, hane);
  mark();
  s.forEach((e, i) => (e.oz = { ...e.oz, denge_alan: d[i] }));
  refresh();
  const csv = [['Ada', 'Parsel', 'Hesap alanı', 'Düzeltme', 'Dengeli alan'], ...s.map((e, i) => [e.oz.ada || '', e.oz.parsel || '', tr(alanlar[i], 2), tr(d[i] - alanlar[i], 2), tr(d[i], 2)])];
  down('alan-dengeleme.csv', '\ufeff' + csv.map((x) => x.join(';')).join('\r\n'));
}
komutEkle(
  'Hesap',
  'Yola terk',
  async () => {
    if (![...sel].some(parselMi)) return bildir('Önce yola terk edilecek parselleri seçin.');
    setTool('YT');
  },
  'Parsel',
  'Kadastro',
);
komutEkle('Hesap', 'İhdas', async () => ihdas(), 'Parsel', 'Kadastro');
komutEkle('Hesap', 'Alan dengeleme', alanDengele, 'Parsel', 'Kadastro');
