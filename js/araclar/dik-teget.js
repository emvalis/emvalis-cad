// CZ-01 Dik çizgi (DC) ve teğet çizgi (TC).
// Dik: kenar / daire / yay seç, noktayı ver: noktadan dik inilir. Nokta kenarın üstündeyse dik çıkılır.
// Teğet: noktadan daireye / yaya, ya da iki daire / yay arasında ortak teğet.
TOOLS.DC = ['Dik çizgi', 'Kenar, daire ya da yay tıklayın'];
TOOLS.TC = ['Teğet çizgi', 'Nokta ya da daire / yay tıklayın'];
CIZEN.add('DC');
CIZEN.add('TC');
let cgDurum = null, // { egri, p }: verilen seçimler
  cgHam = null; // tıklamanın yakalanmamış yeri (obje seçimi bununla yapılır)

function cgAdim(metin) {
  ADIM[tool] = [metin];
  iz = '';
  draw();
}
function cgSifirla() {
  cgDurum = null;
  ADIM.DC = [TOOLS.DC[1]];
  ADIM.TC = [TOOLS.TC[1]];
  iz = '';
}
cgSifirla();

// p yakınındaki (10 px) doğru parçası ya da daire / yay
function cgSec(p, yalnizDaire) {
  const [a, b] = S(p);
  let en = null,
    yakin = 10 * dokunmaPay;
  const bak = (nok, aday) => {
    const [c, d] = S(nok),
      m = Math.hypot(c - a, d - b);
    if (m < yakin) [yakin, en] = [m, aday];
  };
  const yaylar = uzYaylar(a, b);
  for (const e of yakinObjeler(a, b).flatMap(yakalamaAc).flatMap(halkaObjeleri)) {
    if (e.t == 'C' || e.t == 'A') {
      const t = Math.atan2(p[1] - e.p[0][1], p[0] - e.p[0][0]);
      if (yayIcinde(e, t)) bak(daireNok(e, t), { m: e.p[0], r: e.r, icinde: (u) => yayIcinde(e, u) });
    } else if (e.t == 'L') {
      const q = verts(e);
      for (let i = 1; i < q.length; i++) {
        const [s, t] = [q[i - 1], q[i]];
        if (dist(s, t) < 1e-9) continue;
        // kiriş bir yay parçasına aitse yayın kendisi seçilir
        const yay = yaylar.find(
          ({ yay: y }) => Math.abs(dist(y.m, s) - y.r) < 1e-4 && Math.abs(dist(y.m, t) - y.r) < 1e-4,
        );
        const nok = cgAyak(s, t, p, true);
        if (yay) {
          // aynı çember üzerindeki bütün yay parçaları geçerlidir
          const { m, r } = yay.yay,
            parcalar = yaylar.filter((y) => dist(y.yay.m, m) < 1e-4 && y.yay.yon > 0);
          bak(nok, {
            m: [m[0], m[1], s[2] || 0],
            r,
            icinde: (u) => parcalar.some((y) => norm(uzAci(m, y.p) - u) <= y.yay.boy + 1e-9),
          });
        } else bak(nok, { a: s, b: t });
      }
    }
  }
  return yalnizDaire && !en?.r ? null : en;
}
// p'nin ab doğrusundaki (parçada: doğru parçasındaki) dik ayağı
function cgAyak(a, b, p, parcada) {
  const dy = b[0] - a[0],
    dx = b[1] - a[1];
  let t = ((p[0] - a[0]) * dy + (p[1] - a[1]) * dx) / (dy * dy + dx * dx);
  if (parcada) t = Math.max(0, Math.min(1, t));
  return lerp([a[0], a[1], a[2] || 0], [b[0], b[1], b[2] || 0], t);
}
// eğrinin p'ye dik ayağı ve oradaki birim normal; daire merkezinde tanımsız
function cgDik(egri, p) {
  if (egri.r) {
    const d = dist(egri.m, p);
    if (d < 1e-6) return null;
    const n = [(p[0] - egri.m[0]) / d, (p[1] - egri.m[1]) / d];
    return { ayak: [egri.m[0] + n[0] * egri.r, egri.m[1] + n[1] * egri.r, egri.m[2] || 0], n };
  }
  const l = dist(egri.a, egri.b);
  return { ayak: cgAyak(egri.a, egri.b, p), n: [-(egri.b[1] - egri.a[1]) / l, (egri.b[0] - egri.a[0]) / l] };
}
// dik çıkmada q'nun normal üzerindeki izdüşümü
function cgCikma(q) {
  const { p, n } = cgDurum,
    m = (q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1];
  return [p[0] + n[0] * m, p[1] + n[1] * m, p[2] || 0];
}

// noktadan (p) daireye teğet noktaları
function cgNoktadan(p, c) {
  const d = dist(c.m, p);
  if (d < c.r - 1e-6) return { hata: 'Nokta dairenin içinde: teğet çizilemez' };
  if (d < c.r + 1e-6) return { hata: 'Nokta dairenin üstünde: dışında bir nokta verin' };
  const f = Math.atan2(p[1] - c.m[1], p[0] - c.m[0]),
    aci = [-1, 1].map((k) => f + k * Math.acos(c.r / d)).filter(c.icinde);
  return aci.length
    ? { l: aci.map((t) => [p, [...uzYayNoktasi(c.m, c.r, t), c.m[2] || 0]]) }
    : { hata: 'Teğet noktası yayın dışında kalıyor' };
}
// iki dairenin ortak teğetleri (dış ve iç)
function cgOrtak(c1, c2) {
  const d = dist(c1.m, c2.m),
    f = Math.atan2(c2.m[1] - c1.m[1], c2.m[0] - c1.m[0]),
    l = [];
  for (const s of [1, -1]) {
    const oran = (c1.r - s * c2.r) / d;
    if (!(Math.abs(oran) <= 1)) continue;
    for (const k of [-1, 1]) {
      const t1 = f + k * Math.acos(oran),
        t2 = s > 0 ? t1 : t1 + Math.PI,
        a = [...uzYayNoktasi(c1.m, c1.r, t1), c1.m[2] || 0],
        b = [...uzYayNoktasi(c2.m, c2.r, t2), c2.m[2] || 0];
      if (dist(a, b) > 1e-6 && c1.icinde(t1) && c2.icinde(t2)) l.push([a, b]);
    }
  }
  return l.length ? { l } : { hata: 'Bu iki eğrinin ortak teğeti yok' };
}
// tıklanan yere en uygun teğet: uçlarının seçim noktalarına uzaklığı en küçük olan
const cgEnUygun = (l, p1, p2) =>
  [...l].sort((x, y) => (p1 ? dist(x[0], p1) - dist(y[0], p1) : 0) + dist(x[1], p2) - dist(y[1], p2))[0];

// verilen yere göre çizilecek parça: { l: [a, b] } | { hata } | null (seçim henüz tamam değil)
function cgSonuc(p, ham) {
  const d = cgDurum;
  if (!d) return null;
  if (tool == 'DC') {
    if (d.p) return { l: [d.p, cgCikma(p)] };
    const k = cgDik(d.egri, p);
    return !k ? { hata: 'Daire merkezinden dik doğrultusu belirsiz' } : dist(p, k.ayak) < 0.001 ? null : { l: [p, k.ayak] };
  }
  const c = cgSec(ham, true);
  if (d.egri) {
    if (c) {
      const r = cgOrtak(d.egri, c);
      return r.hata ? r : { l: cgEnUygun(r.l, d.ham, ham) };
    }
    const r = cgNoktadan(p, d.egri);
    return r.hata ? r : { l: cgEnUygun(r.l, null, d.ham) };
  }
  if (!c) return { hata: 'Bir daire ya da yay tıklayın' };
  const r = cgNoktadan(d.p, c);
  return r.hata ? r : { l: cgEnUygun(r.l, null, ham) };
}

function cgCiz(l) {
  if (dist(l[0], l[1]) < 0.001) return toast('Çizgi boyu sıfır: başka bir nokta verin');
  cgSifirla();
  add({ t: 'L', p: l.map((q) => [...q]) });
}

ARAC.DC = ARAC.TC = (p) => {
  const tik = cgHam && cgHam.p && dist(cgHam.p, p) < 1e-9,
    ham = tik ? cgHam.u : p;
  cgHam = null;
  if (!cgDurum) {
    const egri = cgSec(ham, tool == 'TC');
    if (tool == 'DC') {
      if (!egri) return toast('Bir kenar, daire ya da yay tıklayın');
      cgDurum = { egri };
      return cgAdim('Nokta verin (kenarın dışında: dik in, üstünde: dik çık)');
    }
    cgDurum = egri ? { egri, ham } : { p };
    return cgAdim(egri ? 'İkinci daire / yay ya da bir nokta tıklayın' : 'Daire ya da yay tıklayın');
  }
  if (tool == 'DC' && !cgDurum.p) {
    const k = cgDik(cgDurum.egri, p);
    if (k && dist(p, k.ayak) < 0.001) {
      cgDurum.p = k.ayak;
      cgDurum.n = k.n;
      return cgAdim('Boy için nokta verin ya da boyu yazıp Enter’a basın');
    }
  }
  const s = cgSonuc(p, ham);
  if (s?.hata) return toast(s.hata);
  if (s) cgCiz(s.l);
};

addEventListener(
  'pointerdown',
  (v) => {
    if ((tool != 'DC' && tool != 'TC') || v.target != cv || v.button != 0) return;
    cgHam = { p: snapped(v.offsetX, v.offsetY), u: U(v.offsetX, v.offsetY) };
  },
  true,
);
olay.dinle('arac-istendi', cgSifirla);

// dik çıkmada tuvale yazılan sayı komut satırına gider (dinamik giriş kutusu açılmaz)
const dikBoyBekliyor = () => tool == 'DC' && !!cgDurum?.p;
const cgTusEski = $('#in').onkeydown;
$('#in').onkeydown = (v) => {
  if (v.key != 'Enter' || !dikBoyBekliyor()) return cgTusEski(v);
  const m = hesapla(v.target.value.trim());
  if (!(Math.abs(m) > 0)) return cgTusEski(v);
  v.target.value = '';
  // pozitif boy imlecin bulunduğu tarafa doğrudur
  const { p, n } = cgDurum,
    yan = mouse && (mouse[0] - p[0]) * n[0] + (mouse[1] - p[1]) * n[1] < 0 ? -1 : 1;
  cgCiz([p, [p[0] + n[0] * m * yan, p[1] + n[1] * m * yan, p[2] || 0]]);
};

olay.dinle('cizildi', () => {
  if ((tool != 'DC' && tool != 'TC') || !cgDurum) return;
  g.save();
  g.strokeStyle = '#d6336c';
  g.lineWidth = 2;
  const { egri, p } = cgDurum;
  if (egri?.a) {
    g.beginPath();
    g.moveTo(...S(egri.a));
    g.lineTo(...S(egri.b));
    g.stroke();
  }
  g.lineWidth = 1;
  g.setLineDash([6, 4]);
  if (p) {
    const [a, b] = S(p);
    g.strokeRect(a - 4, b - 4, 8, 8);
  }
  const s = mouse && cgSonuc(mouse, mouse);
  if (s?.l) {
    g.beginPath();
    g.moveTo(...S(s.l[0]));
    g.lineTo(...S(s.l[1]));
    g.stroke();
  }
  g.restore();
});

KISA.dc = 'DC';
KISA.tc = 'TC';
IKON2['Dik çizgi'] = 'M3 19h18|M12 19V4|M12 14h5v5';
IKON2['Teğet çizgi'] = 'M9 15a5 5 0 1 0 0-10a5 5 0 1 0 0 10z|M3 20L21 9';
komutEkle('Proje', 'Dik çizgi', 'DC', 'Giriş', 'Çizim Araçları');
komutEkle('Proje', 'Teğet çizgi', 'TC', 'Giriş', 'Çizim Araçları');
