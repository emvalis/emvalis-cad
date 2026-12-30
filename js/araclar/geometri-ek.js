// EK-02 Eşit parçalara böl, yönü değiştir, X / Y ayrı ölçek
// (Kır: js/araclar/kose.js; 2 noktadan dönüşüm: Hizala, js/araclar/duzen.js)
{
  const kilitli = (e) => layer(e.layer).kilit || kilitliNokta(e);
  const secili = () => {
    const s = [...sel].filter((e) => !kilitli(e));
    if (!s.length) throw sel.size ? 'Seçili objeler kilitli' : 'Önce obje seçin';
    return s;
  };

  async function yonDegistir() {
    const s = secili().filter((e) => (e.t == 'L' && !e.olcu) || e.t == 'SP');
    if (!s.length) throw 'Yönü değişecek çizgi, alan veya eğri seçin';
    mark();
    for (const e of s) {
      // kapalı alanda başlangıç köşesi aynı kalır
      e.p = e.closed ? [e.p[0], ...e.p.slice(1).reverse()] : [...e.p].reverse();
      if (e.nurbs) e.nurbs = { d: e.nurbs.d, k: e.nurbs.k.map((v) => -v).reverse(), w: [...e.nurbs.w].reverse() };
    }
    refresh();
    bildir(`${s.length} objenin yönü değiştirildi.`);
  }

  // n eşit parça; bölünemeyen tür için null
  function bol(e, n) {
    if (e.t == 'A' || e.t == 'C') {
      const a0 = e.t == 'A' ? e.a0 : 0,
        boy = e.t == 'A' ? norm(e.a1 - e.a0) : TAU;
      return Array.from({ length: n }, (_, i) => ({
        ...e,
        t: 'A',
        p: [[...e.p[0]]],
        a0: norm(a0 + (boy * i) / n),
        a1: norm(a0 + (boy * (i + 1)) / n),
      }));
    }
    if (e.t != 'L' || e.olcu || e.delik) return null;
    const q = verts(e),
      yol = [0];
    for (let i = 1; i < q.length; i++) yol.push(yol[i - 1] + dist(q[i - 1], q[i]));
    const toplam = yol.at(-1);
    if (!(toplam / n > 0.001)) return null;
    const yerinde = (s) => {
      let i = 1;
      while (i < q.length - 1 && yol[i] < s) i++;
      const d = yol[i] - yol[i - 1];
      return lerp(q[i - 1], q[i], d ? (s - yol[i - 1]) / d : 0);
    };
    return Array.from({ length: n }, (_, k) => {
      const bas = (toplam * k) / n,
        son = (toplam * (k + 1)) / n,
        ara = q.filter((v, i) => yol[i] > bas + 1e-6 && yol[i] < son - 1e-6),
        o = { ...e, closed: false, p: [yerinde(bas), ...ara.map((v) => [...v]), yerinde(son)] };
      delete o.tarama;
      return o;
    });
  }
  async function esitBol() {
    const s = secili();
    const v = await form('Eşit parçalara böl (çizgi, alan, yay, daire)', [{ ad: 'Parça sayısı', deger: 2 }]);
    if (!v) return;
    const n = num_(v[0]);
    if (!Number.isInteger(n) || n < 2 || n > 1000) throw 'Parça sayısı 2 ile 1000 arasında tam sayı olmalı';
    const yeni = new Map();
    for (const e of s) {
      const p = bol(e, n);
      if (p) yeni.set(e, p);
    }
    if (!yeni.size) throw 'Bölünebilen obje yok';
    mark();
    D.e = D.e.flatMap((e) => yeni.get(e) || [e]);
    sel = new Set([...yeni.values()].flat());
    refresh();
    bildir(`${yeni.size} obje ${n} parçaya bölündü.` + (s.length > yeni.size ? ` ${s.length - yeni.size} obje atlandı.` : ''));
  }

  // elipsin matrisi ölçeklenip yeniden eksen + dönüklüğe ayrılır (2×2 tekil değer ayrışımı)
  function elipsOlcek(e, a, b) {
    const r = ((e.rot || 0) * Math.PI) / 200,
      m00 = a * Math.cos(r) * e.rx,
      m01 = -a * Math.sin(r) * e.ry,
      m10 = b * Math.sin(r) * e.rx,
      m11 = b * Math.cos(r) * e.ry,
      E = (m00 + m11) / 2,
      F = (m00 - m11) / 2,
      G = (m10 + m01) / 2,
      H = (m10 - m01) / 2,
      Q = Math.hypot(E, H),
      R = Math.hypot(F, G),
      a1 = Math.atan2(G, F),
      a2 = Math.atan2(H, E),
      kay = (a2 - a1) / 2;
    e.rx = Q + R;
    e.ry = Q - R;
    e.rot = (norm((a2 + a1) / 2) * 200) / Math.PI;
    if (elipsYayi(e)) [e.a0, e.a1] = [norm(e.a0 + kay), norm(e.a1 + kay)];
  }
  // a: Y (sağa) katsayısı, b: X (yukarı) katsayısı; uygulanamıyorsa false
  function olcekle(e, baz, a, b) {
    const f = (p) => [baz[0] + (p[0] - baz[0]) * a, baz[1] + (p[1] - baz[1]) * b, p[2]],
      esit = Math.abs(a - b) < 1e-12;
    if (e.t == 'C') {
      if (!esit) Object.assign(e, { t: 'E', rx: e.r * a, ry: e.r * b, rot: 0 }), delete e.r;
      else e.r *= a;
    } else if (e.t == 'A') {
      // yay açısı, elipsin parametre açısına birebir karşılık gelir
      if (!esit) Object.assign(e, { t: 'E', rx: e.r * a, ry: e.r * b, rot: 0 }), delete e.r;
      else e.r *= a;
    } else if (e.t == 'E') elipsOlcek(e, a, b);
    else if (e.t == 'I' || e.t == 'R') {
      // eğik duran blok / resimde farklı katsayı çarpılma üretir, gösterilemez
      const ceyrek = (e.rot || 0) / 100;
      if (!esit && Math.abs(ceyrek - Math.round(ceyrek)) > 1e-9) return false;
      const [u, v] = Math.abs(Math.round(ceyrek)) % 2 ? [b, a] : [a, b];
      if (e.t == 'I') Object.assign(e, { sx: (e.sx ?? 1) * u, sy: (e.sy ?? 1) * v });
      else Object.assign(e, { w: e.w * u, yuk: e.yuk * v });
    } else if (!['L', 'P', 'T', 'TB', 'SP'].includes(e.t)) return false;
    noktaDonustur(e, f);
    return true;
  }
  TOOLS.XY = ['X / Y ölçekle', 'Ölçek için baz noktasını verin'];
  ARAC.XY = async (baz) => {
    setTool('sec');
    const s = secili();
    const v = await form('X / Y ayrı ölçek (yazı ve tablo boyu değişmez)', [
      { ad: 'Y katsayısı (sağa)', deger: 1 },
      { ad: 'X katsayısı (yukarı)', deger: 1 },
    ]);
    if (!v) return;
    const [a, b] = v.map(num_);
    if (!(a > 0 && b > 0)) throw 'Katsayılar sıfırdan büyük olmalı (ters çevirmek için Aynala)';
    if (a == 1 && b == 1) return;
    mark();
    const atlanan = s.filter((e) => !olcekle(e, baz, a, b)).length;
    refresh();
    if (atlanan) bildir(`${atlanan} obje ölçeklenemedi (eğik blok / resim).`);
  };
  async function xyOlcek() {
    secili();
    setTool('XY');
  }

  komutEkle('Düzenle', 'Eşit parçalara böl', esitBol, 'Düzenle', 'Geometri');
  komutEkle('Düzenle', 'Yönü değiştir', yonDegistir, 'Düzenle', 'Geometri');
  komutEkle('Düzenle', 'X / Y ölçekle', xyOlcek, 'Düzenle', 'Dönüştür');
}
