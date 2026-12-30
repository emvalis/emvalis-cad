// Harita ve alan hesapları
const G = Math.PI / 200,
  f3 = (n) => n.toFixed(3),
  sayi = (s) => parseFloat(String(s).trim().replace(',', '.'));
const anaDlg = document.createElement('dialog');
// form() normalde pencereye çizer; özellik paneli kısa süreliğine kendi kutusunu gösterir
let dlg = anaDlg;
document.body.append(anaDlg);
// alan: 'Etiket' ya da { ad, secenek: [...], deger }; secenek verilirse liste olur
// GA-19: pencerelerde son girilen değerler (bu tarayıcıda). Yalnız çağıranın değer vermediği
// ya da hatirla: true dediği alanlar doldurulur; nesnenin kendi değeri ezilmez
const FORM_HAFIZA = 'emvalis-form-hafiza';
function formHafiza() {
  try {
    return JSON.parse(localStorage.getItem(FORM_HAFIZA)) || {};
  } catch {
    return {};
  }
}
// başlıktaki ve alan adındaki sayılar (3 nesne, 12 nokta) anahtarı değiştirmesin
const formAnahtar = (baslik, ad) => (baslik.replace(/\(.*?\)/g, '') + '|' + ad).replace(/\d+/g, '').trim();
function form(title, fields) {
  return new Promise((res) => {
    const d = dlg,
      pencerede = d == anaDlg;
    d.textContent = '';
    const f = document.createElement('form');
    if (pencerede) f.method = 'dialog';
    const h = document.createElement('h3');
    h.textContent = title;
    f.append(h);
    const hafiza = formHafiza(),
      hatirlanan = [];
    const ins = fields.map((t) => {
      const { ad, secenek, deger, cok, bos, ham, hatirla } = typeof t == 'string' ? { ad: t } : t,
        l = document.createElement('label'),
        i = document.createElement(secenek ? 'select' : cok ? 'textarea' : 'input');
      l.textContent = ad;
      i.required = !bos;
      // ham: baştaki/sondaki boşluk korunur (ön ek, son ek)
      if (ham) i.dataset.ham = '1';
      if (secenek) i.append(...secenek.map((s) => new Option(s)));
      if (deger !== undefined) i.value = deger;
      if (deger === undefined || hatirla) {
        const anahtar = formAnahtar(title, ad),
          eski = hafiza[anahtar];
        // hatirla bir işlevse yalnız onun kabul ettiği değer saklanır
        hatirlanan.push([anahtar, i, typeof hatirla == 'function' ? hatirla : null]);
        // silme seçenekleri kendiliğinden seçili gelmesin
        if (typeof eski == 'string' && (!secenek || (secenek.includes(eski) && !/sil/i.test(eski)))) {
          i.value = eski;
          if (!secenek) i.onfocus = () => i.select();
        }
      }
      l.append(i);
      f.append(l);
      return i;
    });
    for (const [t, v] of [
      ['Tamam', 'ok'],
      ['Vazgeç', 'no'],
    ]) {
      const b = document.createElement('button');
      b.textContent = t;
      b.value = v;
      if (v == 'no') b.formNoValidate = true;
      f.append(b);
    }
    d.append(f);
    const sonuc = (ok) => {
      if (ok && hatirlanan.length) {
        const h = formHafiza();
        for (const [anahtar, i, gecerli] of hatirlanan) if (!gecerli || gecerli(i.value)) h[anahtar] = i.value;
        yaz(FORM_HAFIZA, JSON.stringify(h));
      }
      res(ok ? ins.map((i) => (i.dataset.ham ? i.value : i.value.trim())) : null);
    };
    if (!pencerede) {
      f.onsubmit = (v) => {
        v.preventDefault();
        sonuc(v.submitter?.value != 'no');
      };
      return;
    }
    d.returnValue = '';
    d.onclose = () => sonuc(d.returnValue == 'ok');
    d.showModal();
    olay.yay('form-acildi');
  });
}
function nokta(s) {
  const e = D.e.find((e) => e.t == 'P' && String(e.name) == s);
  if (e) return e.p[0];
  const a = s.split(/[ ;,]+/).map(sayi);
  if (a.length > 1 && a.every(isFinite)) return [a[0], a[1], a[2] || 0];
  throw 'Nokta bulunamadı: ' + s;
}
const num_ = (s) => {
  const v = sayi(s);
  if (!isFinite(v)) throw 'Sayı okunamadı: ' + s;
  return v;
};
const git = (a, t, s) => [a[0] + s * Math.sin(t * G), a[1] + s * Math.cos(t * G), a[2]];
async function ekle(p) {
  const n = await sor(`Y: ${f3(p[0])}\nX: ${f3(p[1])}\nNoktayı eklemek için ad verin`, num);
  if (n) {
    add({ t: 'P', p: [p], name: n });
    if (+n) num = +n + 1;
  }
}
function kes(a, b, c, d) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    ex = d[0] - c[0],
    ey = d[1] - c[1],
    k = dx * ey - dy * ex;
  if (Math.abs(k) < 1e-9) throw 'Doğrular paralel';
  const u = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / k;
  return [a[0] + u * dx, a[1] + u * dy, 0];
}
const HESAP = {
  'Kutupsal alım': async () => {
    const v = await form('Kutupsal alım', [
      'Durulan nokta',
      'Bakılan nokta',
      'Yatay açı (grad)',
      'Yatay mesafe (m)',
    ]);
    if (!v) return;
    const a = nokta(v[0]);
    ekle(git(a, semt(a, nokta(v[1])) + num_(v[2]), num_(v[3])));
  },
  Aplikasyon: async () => {
    const hedef = [...sel].filter((e) => e.t == 'P');
    if (!hedef.length) throw 'Önce aplike edilecek noktaları seçin';
    const v = await form('Aplikasyon', ['Durulan nokta', 'Bakılan nokta']);
    if (!v) return;
    const a = nokta(v[0]),
      r = semt(a, nokta(v[1]));
    const t =
      'Nokta\tAçı (grad)\tMesafe (m)\r\n' +
      hedef
        .map(
          (e) =>
            `${e.name}\t${((semt(a, e.p[0]) - r + 400) % 400).toFixed(4)}\t${f3(dist(a, e.p[0]))}`,
        )
        .join('\r\n');
    down('aplikasyon.txt', t);
    bildir(t);
  },
  'Önden kestirme': async () => {
    const v = await form('Önden kestirme', [
      'A noktası',
      'A’dan semt (grad)',
      'B noktası',
      'B’den semt (grad)',
    ]);
    if (!v) return;
    const a = nokta(v[0]),
      b = nokta(v[2]),
      s = num_(v[1]),
      t = num_(v[3]),
      p = kes(a, git(a, s, 1), b, git(b, t, 1));
    if (
      Math.abs(((semt(a, p) - s + 600) % 400) - 200) > 1 ||
      Math.abs(((semt(b, p) - t + 600) % 400) - 200) > 1
    )
      throw 'Işınlar ileri yönde kesişmiyor';
    ekle(p);
  },
  'Dik inme': async () => {
    const v = await form('Dik inme', ['Doğru başı', 'Doğru sonu', 'İndirilecek nokta']);
    if (!v) return;
    const [a, b, p] = v.map(nokta),
      l = dist(a, b);
    if (!l) throw 'Doğru noktaları aynı';
    const x = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l,
      y = ((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l;
    bildir(`Dik ayağı: ${f3(x)} m\nDik boyu: ${f3(Math.abs(y))} m (${y < 0 ? 'sol' : 'sağ'})`);
    ekle(lerp(a, b, x / l));
  },
  Kesişim: async () => {
    const v = await form('İki doğrunun kesişimi', [
      '1. doğru başı',
      '1. doğru sonu',
      '2. doğru başı',
      '2. doğru sonu',
    ]);
    if (!v) return;
    const [a, b, c, d] = v.map(nokta),
      p = kes(a, b, c, d);
    // kot: kesişimdeki değer 1. doğrudan, kotsuzsa 2. doğrudan alınır
    const kot = (m, n) => {
      const t = dist(m, n) ** 2,
        u = ((p[0] - m[0]) * (n[0] - m[0]) + (p[1] - m[1]) * (n[1] - m[1])) / t;
      return m[2] && n[2] ? m[2] + u * (n[2] - m[2]) : 0;
    };
    p[2] = kot(a, b) || kot(c, d);
    ekle(p);
  },
  'İfraz (alana göre)': async () => {
    setTool('IF');
  },
  Tevhit: async () => cokluTevhit(), // kadastro.js
};
function isaretli(p) {
  return (
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length],
        o = p[0];
      return s + (a[0] - o[0]) * (b[1] - o[1]) - (b[0] - o[0]) * (a[1] - o[1]);
    }, 0) / 2
  );
}
function birlestir(A, B) {
  const ayni = (a, b) => dist(a, b) < 0.002,
    yon = (p) => (isaretli(p) < 0 ? [...p].reverse() : p);
  A = yon(A);
  B = yon(B);
  const kenar = (P, Q) =>
    P.flatMap((a, i) => {
      const b = P[(i + 1) % P.length],
        l = dist(a, b),
        ara = Q.filter((q) => {
          const t = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (l * l);
          return t > 0 && t < 1 && !ayni(q, a) && !ayni(q, b) && dist(q, lerp(a, b, t)) < 0.002;
        }).sort((x, y) => dist(a, x) - dist(a, y)),
        z = [a, ...ara, b];
      return z.slice(1).map((v, j) => [z[j], v]);
    });
  const x = kenar(A, B),
    y = kenar(B, A),
    ters = (e, l) => l.some((f) => ayni(e[0], f[1]) && ayni(e[1], f[0]));
  const k = [...x.filter((e) => !ters(e, y)), ...y.filter((e) => !ters(e, x))];
  if (k.length == x.length + y.length) return null;
  const r = [k[0][0]];
  let u = k.shift()[1];
  while (!ayni(u, r[0])) {
    const i = k.findIndex((e) => ayni(e[0], u));
    if (i < 0) return null;
    r.push(u);
    u = k.splice(i, 1)[0][1];
  }
  return k.length ? null : r;
}
// i. kenara paralel hatla, o kenar tarafında istenen alanı ayırır
function ifraz(P, i, alan) {
  const a = P[i],
    b = P[(i + 1) % P.length],
    l = dist(a, b),
    s = Math.sign(isaretli(P)),
    nx = (-(b[1] - a[1]) / l) * s,
    ny = ((b[0] - a[0]) / l) * s,
    h = (p) => (p[0] - a[0]) * nx + (p[1] - a[1]) * ny;
  const bol = (d) => {
    const ic = [],
      dis = [];
    let n = 0;
    P.forEach((p, j) => {
      const q = P[(j + 1) % P.length],
        u = h(p) - d,
        v = h(q) - d;
      (u <= 0 ? ic : dis).push(p);
      if (u <= 0 != v <= 0) {
        const m = lerp(p, q, u / (u - v));
        ic.push(m);
        dis.push(m);
        n++;
      }
    });
    return { ic, dis, n };
  };
  let lo = Math.min(...P.map(h)),
    hi = Math.max(...P.map(h));
  for (let j = 0; j < 80; j++) {
    const m = (lo + hi) / 2,
      c = bol(m).ic;
    if (c.length > 2 && area(c) >= alan) hi = m;
    else lo = m;
  }
  const r = bol(hi);
  return r.n == 2 && Math.abs(area(r.ic) - alan) < 0.05 ? r : null;
}
async function ifrazSec(e, p) {
  const i = near(verts(e), p).i,
    v = await form(`İfraz (toplam ${netAlan(e).toFixed(2)} m²)`, [
      'Tıklanan kenardan ayrılacak alan (m²)',
    ]);
  if (!v) return;
  const alan = num_(v[0]);
  if (!(alan > 0 && alan < netAlan(e))) throw 'Alan, parsel alanından küçük olmalı';
  let q;
  if (e.delik) q = delikliIfraz(e, i, alan);
  else {
    const r = ifraz(e.p, i, alan);
    q = r && [{ p: r.ic }, { p: r.dis }];
  }
  if (!q) throw 'Bu şekil bu kenardan iki parçaya bölünemiyor';
  mark();
  D.e.splice(D.e.indexOf(e), 1, ...q.map((x) => delikliParca(yeniParsel(e), x)));
  sel.clear();
  setTool('sec');
  refresh();
  bildir(q.map((x, i) => `Parça ${i + 1}: ${netAlan(x).toFixed(2)} m²`).join('\n'));
}
const bar = document.createElement('div');
bar.id = 'hesap';
$('main').before(bar);
for (const [n, f] of Object.entries(HESAP)) {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick = () => f().catch((e) => bildir(e));
  bar.append(b);
}
