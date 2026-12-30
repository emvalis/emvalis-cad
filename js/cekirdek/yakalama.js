// Yakalamanın tamamı burada. Öncelik: kesişim > uç/orta/merkez > yay ucu/teğet/dik > en yakın
const yayIcinde = (e, t) => e.t == 'C' || norm(t - e.a0) <= norm(e.a1 - e.a0) + 1e-9;
const yakinObjeler = (a, b) => yakindakiler(a, b).filter((e) => layer(e.layer).v);
const yakalandi = (p) => {
  const r = [...p];
  r.s = 1;
  if (p.hat) r.hat = p.hat; // uzantı / paralel kılavuzu
  return r;
};
// adaylardan imlece m pikselden yakın olan en iyisi
function enIyi(aday, a, b, m = 10) {
  let best = null;
  for (const p of aday) {
    const s = S(p),
      d = Math.hypot(s[0] - a, s[1] - b);
    if (d < m) {
      m = d;
      best = p;
    }
  }
  return best;
}
const daireNok = (e, t) => [e.p[0][0] + e.r * Math.cos(t), e.p[0][1] + e.r * Math.sin(t), e.p[0][2] || 0];

function kesisimBul(obj, a, b) {
  const u = U(a, b),
    s = [];
  for (const e of obj) {
    if (e.t != 'L') continue;
    const q = verts(e);
    for (let i = 1; i < q.length; i++)
      if (near([q[i - 1], q[i]], u).d * view.k < 10) s.push([q[i - 1], q[i], e, i, q.length - 1]);
  }
  const aday = [];
  for (let i = 0; i < s.length && i < 20; i++)
    for (let j = i + 1; j < s.length && j < 20; j++) {
      // aynı çizginin ardışık parçalarının ortak köşesi kesişim değildir (“Uç” yakalar)
      const [, , e, k, n] = s[i],
        ara = Math.abs(k - s[j][3]);
      if (YAK.uc && e === s[j][2] && (ara == 1 || (e.closed && ara == n - 1))) continue;
      const t = cross(s[i][0], s[i][1], { t: 'L', p: [s[j][0], s[j][1]] })[0];
      if (t >= 0 && t <= 1) aday.push(lerp(s[i][0], s[i][1], t));
    }
  return enIyi(aday, a, b);
}

function ucOrtaMerkez(obj) {
  const c = [];
  for (const e of obj) {
    const ozel = TUR[e.t]?.yakala?.(e);
    if (ozel) {
      c.push(...ozel);
      continue;
    }
    if ((e.t == 'E' || e.r) ? YAK.mer : YAK.uc) c.push(...e.p);
    if (elipsYayi(e) && YAK.uc) c.push(elipsNokta(e, e.a0), elipsNokta(e, e.a1));
    if (e.t == 'L' && YAK.orta) {
      const q = verts(e);
      for (let i = 1; i < q.length; i++)
        c.push([
          (q[i][0] + q[i - 1][0]) / 2,
          (q[i][1] + q[i - 1][1]) / 2,
          ((q[i][2] || 0) + (q[i - 1][2] || 0)) / 2,
        ]);
    }
  }
  return c;
}

// yay uçları; son verilen noktaya göre teğet ve dik ayak
function yayTegetDik(obj) {
  const c = [],
    son = pts.at(-1);
  for (const e of obj) {
    if (e.t == 'A' && YAK.uc) c.push(daireNok(e, e.a0), daireNok(e, e.a1));
    if (!son) continue;
    if (e.r) {
      if (!YAK.teg) continue;
      const o = e.p[0],
        d = dist(o, son),
        f = Math.atan2(son[1] - o[1], son[0] - o[0]);
      if (d > e.r)
        for (const k of [-1, 1]) {
          const t = f + k * Math.acos(e.r / d);
          if (yayIcinde(e, t)) c.push(daireNok(e, t));
        }
    } else if (e.t == 'L' && YAK.dik) {
      const q = verts(e);
      for (let i = 1; i < q.length; i++) {
        const p = q[i - 1],
          dx = q[i][0] - p[0],
          dy = q[i][1] - p[1],
          t = ((son[0] - p[0]) * dx + (son[1] - p[1]) * dy) / (dx * dx + dy * dy);
        if (t > 0 && t < 1) c.push(lerp(p, q[i], t));
      }
    }
  }
  return c;
}

function enYakin(obj, a, b) {
  const u = U(a, b);
  let en = null,
    m = (10 * dokunmaPay) / view.k;
  for (const e of obj) {
    let p = null;
    if (e.t == 'L') {
      const q = verts(e),
        h = near(q, u);
      if (h.d < m) p = lerp(q[h.i], q[h.i + 1], h.t);
    } else if (e.r) {
      const o = e.p[0],
        t = Math.atan2(u[1] - o[1], u[0] - o[0]);
      if (yayIcinde(e, t)) p = [o[0] + e.r * Math.cos(t), o[1] + e.r * Math.sin(t), o[2] || 0];
    }
    if (p && dist(p, u) < m) {
      m = dist(p, u);
      en = p;
    }
  }
  return en;
}

// eklentiler için: ek yakalama noktaları (önce denenir) ve bulunan noktaya son işlem
const YAKALAMA_EK = [], // (a, b) => nokta | null
  YAKALAMA_SON = [], // obje yakalaması bulunamazsa denenir: (a, b) => nokta | null
  NOKTA_SON = []; // (nokta) => nokta; kayıt sırasıyla uygulanır
function objeYakala(a, b) {
  if (!snap) return null;
  for (const f of YAKALAMA_EK) {
    const p = f(a, b);
    if (p) return p;
  }
  const obj = yakinObjeler(a, b).filter((e) => !e.gizli).flatMap(yakalamaAc).flatMap(halkaObjeleri).map((e) => (e.t == 'XL' ? TUR.XL.sinir(e) : e));
  return (
    (YAK.kes && kesisimBul(obj, a, b)) ||
    enIyi(ucOrtaMerkez(obj), a, b) ||
    yayTegetDik(obj).find((p) => enIyi([p], a, b)) ||
    (YAK.yakin && enYakin(obj, a, b)) ||
    sonYakalama(a, b)
  );
}
function sonYakalama(a, b) {
  for (const f of YAKALAMA_SON) {
    const p = f(a, b);
    if (p) return p;
  }
  return null;
}

// blok içindeki kenar ve köşeler de yakalanır; blok nesnesi ekleme noktası için listede kalır.
// Açılım saklanır: her imleç hareketinde yeniden hesaplanmaz
const blokAcilimi = new WeakMap();
let cizimSurumu = 0;
olay.dinle('degisti', () => cizimSurumu++);
function yakalamaAc(e) {
  if (e.t != 'I') return [e];
  const anahtar = [cizimSurumu, e.blok, e.p[0], e.sx, e.sy, e.rot].join();
  let k = blokAcilimi.get(e);
  if (k?.anahtar != anahtar) blokAcilimi.set(e, (k = { anahtar, liste: [e, ...blokObjeleri(e)] }));
  return k.liste;
}

function snapped(a, b) {
  if (tool == 'BB' || tool == 'AB') return U(a, b); // obje seçilir: nokta / ızgara yakalaması yok
  if (tool == 'ES' && pts.length < 2) return U(a, b); // bu aşamada ham nokta gerekir
  const p = tool != 'AL' && !['AB', 'CB', 'CU', 'IF', 'YI', 'UC'].includes(tool) && objeYakala(a, b),
    r = p ? yakalandi(p) : U(a, b),
    l = pts.at(-1);
  // dik mod: yakalama yoksa son noktaya göre yatay/düşey kilitle
  if (!r.s && ayar.dik && l && !['ZW', 'DK'].includes(tool)) {
    if (Math.abs(r[0] - l[0]) > Math.abs(r[1] - l[1])) r[1] = l[1];
    else r[0] = l[0];
  }
  return NOKTA_SON.reduce((q, f) => f(q), r);
}
