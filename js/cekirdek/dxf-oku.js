// DXF okuma: blok, MTEXT, tarama sınırı, spline, elips, ölçü
// son okumada atlanan nesne türleri: { tür: adet }
let dxfAtlanan = {};
function readDxf(t) {
  const r = t.split(/\r?\n/),
    ana = [],
    blok = {};
  let bolum = '',
    hedef = null,
    c = null,
    ust = null;
  cizgiTipiDxfAl(r);
  dxfResimTanimAl(r);
  for (let i = 0; i + 1 < r.length; i += 2) {
    const k = +r[i],
      v = r[i + 1].trim();
    if (k != 0) {
      if (c) {
        c.g.push([k, v]);
        if (!(k in c.o)) c.o[k] = v;
      } else if (k == 2 && !bolum) bolum = v;
      continue;
    }
    if (c && c.type == 'BLOCK')
      blok[unesc(c.o[2] || '')] = {
        taban: [+c.o[10] || 0, +c.o[20] || 0, +c.o[30] || 0],
        ic: (hedef = []),
      };
    c = null;
    if (v == 'SECTION') {
      bolum = '';
      continue;
    }
    if (v == 'ENDSEC') {
      bolum = 'x';
      hedef = ust = null;
      continue;
    }
    if (bolum == 'ENTITIES') hedef ||= ana;
    else if (bolum != 'BLOCKS') continue;
    if (v == 'ENDBLK') {
      hedef = ust = null;
      continue;
    }
    if (v == 'SEQEND') {
      ust = null;
      continue;
    }
    c = { type: v, g: [], o: {}, kids: [] };
    if (v == 'BLOCK') continue;
    if (ust && (v == 'VERTEX' || v == 'ATTRIB')) ust.kids.push(c);
    else if (hedef) {
      hedef.push(c);
      ust = v == 'POLYLINE' || v == 'INSERT' ? c : null;
    }
  }
  const atla = {},
    say = (t) => (atla[t] = (atla[t] || 0) + 1),
    cikti = [],
    rad = (d) => (d * Math.PI) / 180;
  for (const e of ana) if (e.o[67] != '1') for (const o of dxfObje(e, blok, 0, say)) cikti.push(o);
  dxfAtlanan = atla;
  const bas = D.e.length,
    renk = renkler(r),
    tipler = cizgiTipleri(r);
  for (const o of cikti) {
    ensure(o.layer);
    if (renk[o.layer]) layer(o.layer).c = renk[o.layer];
    if (tipler[o.layer]) layer(o.layer).tip = tipler[o.layer];
    D.e.push(o);
  }
  adlar(bas);
  delikHalkalariBirlestir(bas);
  return Object.values(atla).reduce((a, b) => a + b, 0);
}

function dxfObje(c, blok, derin, say) {
  if (c.o[60] == '1') return [];
  return DXF_OKU[c.type]?.(c, blok, derin, say) ?? dxfTemel(c, blok, derin, say);
}
// AutoCAD özel karakter kodları: %%c Ø, %%d °, %%p ±, %%% %, %%nnn; %%u %%o (alt/üst çizgi) atılır
const dxfSembol = (s) =>
  s.replace(/%%(\d{3}|[cdpuok%])/gi, (m, k) =>
    /^\d/.test(k) ? String.fromCharCode(+k) : ({ c: 'Ø', d: '°', p: '±', '%': '%' })[k.toLowerCase()] || '');
// blok içindeki öznitelik tanımı {AD} yer tutucusuna dönüşür
const dxfEtiket = (s) => unesc(s || '').replace(/[{}\n]/g, '').trim();

// HATCH: sınırlar kapalı alan olur, içteki sınırlar delik; dolgu/desen tarama olarak taşınır
function dxfTaramaAlanlari(c, n) {
  const g = c.g,
    z = +c.o[30] || 0,
    halka = dxfTarama(g)
      .map((p) => {
        const q = p
          .map((v) => [v[0], v[1], z])
          .filter((v, i, l) => !i || dist(v, l[i - 1]) > 1e-6);
        if (q.length > 2 && dist(q[0], q.at(-1)) <= 1e-6) q.pop();
        return q;
      })
      .filter((p) => p.length > 2);
  const bul = (k) => g.filter((x) => x[0] == k).map((x) => +x[1]),
    aci = bul(53),
    dx = bul(45),
    dy = bul(46),
    ara = Math.hypot(dx[0] || 0, dy[0] || 0),
    dolu = +c.o[70] == 1,
    capraz = aci.some((a) => Math.abs((((a - aci[0]) % 180) + 180) % 180 - 90) < 0.5),
    tarama = dolu
      ? { desen: 'dolu', ara: 1, aci: 0 }
      : { desen: capraz ? 'çapraz' : 'çizgi', ara: ara > 1e-6 ? ara : 1, aci: aci[0] ?? (+c.o[52] || 0) };
  // kaç halkanın içinde: çift sayı dış sınır, tek sayı delik
  const kapsayan = halka.map((p, i) => halka.map((q, j) => j).filter((j) => j != i && p.every((v, k) => k > 2 || halkaIcinde(v, halka[j]))));
  return halka.flatMap((p, i) => {
    if (kapsayan[i].length % 2) return [];
    const delik = halka.filter((_, j) => kapsayan[j].length == kapsayan[i].length + 1 && kapsayan[j].includes(i));
    const e = { layer: n + '_TARAMA', t: 'L', p, closed: true, tarama: { ...tarama }, ...(delik.length && { delik }) };
    if (+c.o[62] > 0 && +c.o[62] < 256) e.renk = ACI[+c.o[62] - 1];
    return [e];
  });
}

// POLYLINE ağı: her yüz için köşe listesi
function dxfAg(c) {
  const bay = +c.o[70],
    nokta = (k) => [+k.o[10] || 0, +k.o[20] || 0, +k.o[30] || 0];
  let yuzler = [];
  if (bay & 64) {
    // çok yüzlü ağ: 192 köşe, 128 yüz kaydı (eksi sıra = görünmez kenar)
    const kose = c.kids.filter((k) => +k.o[70] & 64).map(nokta);
    yuzler = c.kids
      .filter((k) => (+k.o[70] & 192) == 128)
      .map((k) => [71, 72, 73, 74].map((a) => Math.abs(+k.o[a] || 0)).filter(Boolean).map((i) => kose[i - 1]));
  } else {
    // dikdörtgen ağ: M × N köşe; 1 ve 32 bayrakları M ve N yönünde kapalı
    const m = +c.o[71],
      n = +c.o[72],
      kose = c.kids.filter((k) => !(+k.o[70] & 16)).map(nokta),
      p = (i, j) => kose[(i % m) * n + (j % n)];
    for (let i = 0; i < (bay & 1 ? m : m - 1); i++)
      for (let j = 0; j < (bay & 32 ? n : n - 1); j++)
        yuzler.push([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]);
  }
  return yuzler.filter((y) => y.length > 2 && y.every(Boolean)).map((y) => y.map((p) => [...p]));
}

function dxfTemel(c, blok, derin, say) {
  const o = c.o,
    n = unesc(o[8] || '0'),
    num = (k, d = 0) => (k in o ? +o[k] : d),
    nk = (k = 10) => [num(k), num(k + 10), num(k + 20)],
    rad = (d) => (d * Math.PI) / 180;
  const cizgi = (p, closed = false) => (p.length > 1 ? [{ layer: n, t: 'L', p, closed }] : []);
  let s = [];
  switch (c.type) {
    case 'LINE':
      s = cizgi([nk(10), nk(11)]);
      break;
    case 'XLINE':
    case 'RAY': {
      // sonsuz doğru yerine her yöne 1 km yardımcı çizgi, ayrı tabakada
      const a = nk(10),
        d = nk(11),
        u = Math.hypot(...d);
      if (!u) return [];
      const git = (m) => a.map((v, i) => v + (d[i] / u) * m);
      s = cizgi([c.type == 'RAY' ? a : git(-1000), git(1000)]);
      s.forEach((x) => (x.layer = n + '_YARDIMCI'));
      break;
    }
    case 'MLINE': {
      // her çizgi = köşe + gönye yönü × o elemanın ilk parametresi
      const koseler = [];
      let k = null,
        el = null;
      for (const [kod, v] of c.g) {
        if (kod == 11) koseler.push((k = { p: [+v, 0, 0], m: [0, 0, 0], o: [] }));
        else if (!k) continue;
        else if (kod == 21 || kod == 31) k.p[kod == 21 ? 1 : 2] = +v;
        else if (kod == 13 || kod == 23 || kod == 33) k.m[(kod - 13) / 10] = +v;
        else if (kod == 74) k.o.push((el = { d: null }));
        else if (kod == 41 && el) el.d ??= +v;
      }
      const kp = !!(num(71) & 2);
      s = (koseler[0]?.o || []).flatMap((_, j) =>
        cizgi(
          koseler.map((q) => q.p.map((v, i) => v + q.m[i] * (q.o[j]?.d || 0))),
          kp,
        ),
      );
      break;
    }
    case 'POINT':
      s = [{ layer: n, t: 'P', p: [nk()] }];
      break;
    case 'CIRCLE':
      s = [{ layer: n, t: 'C', p: [nk()], r: num(40) }];
      break;
    case 'ARC':
      s = [{ layer: n, t: 'A', p: [nk()], r: num(40), a0: rad(num(50)), a1: rad(num(51)) }];
      break;
    case 'TEXT':
    case 'ATTRIB':
    case 'ATTDEF':
      // model alanındaki ve gizli öznitelik tanımları alınmaz
      if (c.type == 'ATTDEF' && (num(70) & 1 || (!(num(70) & 2) && !derin))) return [];
      if (c.type == 'ATTRIB' && num(70) & 1) return [];
      s = [
        {
          layer: n,
          t: 'T',
          // ortalı ve sağa dayalı yazının yeri ikinci noktadır
          p: [nk((o[72] == 1 || o[72] == 2) && 11 in o ? 11 : 10)],
          text: c.type == 'ATTDEF' && !(num(70) & 2) ? `{${dxfEtiket(o[2])}}` : dxfSembol(unesc(o[1] || '')),
          h: num(40),
          rot: num(50) / 0.9,
        },
      ];
      break;
    case 'LWPOLYLINE': {
      const p = [];
      for (const [k, v] of c.g) {
        if (k == 10) p.push([+v, 0, num(38)]);
        else if (p.length && k == 20) p.at(-1)[1] = +v;
        else if (p.length && k == 42) p.at(-1).b = +v;
      }
      const kp = !!(num(70) & 1);
      s = cizgi(yaylar(p, kp), kp);
      break;
    }
    case 'POLYLINE': {
      if (num(70) & 80) {
        s = dxfAg(c).flatMap((y) => cizgi(y, true));
        break;
      }
      const p = c.kids.map((k) =>
          Object.assign([+k.o[10], +k.o[20], +k.o[30] || 0], { b: +k.o[42] || 0 }),
        ),
        kp = !!(num(70) & 1);
      s = cizgi(yaylar(p, kp), kp);
      break;
    }
    case 'MTEXT': {
      const ham = c.g
        .filter(([k]) => k == 3 || k == 1)
        .sort((a, b) => (a[0] == 1) - (b[0] == 1))
        .map((x) => x[1])
        .join('');
      const satir = dxfSembol(unesc(ham))
        .replace(/\\\\/g, '\x01')
        .replace(/\\P/g, '\n')
        .replace(/\\S([^;]*?)[\^#\/]([^;]*);/g, '$1/$2')
        .replace(/\\[ACcFfHQTWp][^;]*;/g, '')
        .replace(/\\[LlOoKk]/g, '')
        .replace(/\\~/g, ' ')
        .replace(/\\([{}])|[{}]/g, (m, a) => a || '')
        .replace(/\x01/g, '\\')
        .split('\n');
      const h = num(40, 1),
        a = 11 in o ? Math.atan2(num(21), num(11)) : rad(num(50)),
        p = nk(),
        bag = num(71, 1),
        boy = h * (1 + 1.67 * (satir.length - 1));
      const ilk = bag < 4 ? -h : bag < 7 ? boy / 2 - h : boy - h;
      s = satir
        .map((text, i) => {
          const dy = ilk - i * h * 1.67,
            gen = text.length * h * 0.55,
            dx = (-gen * ((bag - 1) % 3)) / 2;
          return {
            layer: n,
            t: 'T',
            h,
            text,
            rot: (a * 200) / Math.PI,
            p: [
              [
                p[0] + dx * Math.cos(a) - dy * Math.sin(a),
                p[1] + dx * Math.sin(a) + dy * Math.cos(a),
                p[2],
              ],
            ],
          };
        })
        .filter((x) => x.text);
      break;
    }
    case 'ELLIPSE': {
      const m = nk(),
        x = num(11),
        y = num(21),
        q = num(40),
        a = num(41),
        b = num(42, TAU),
        tam = Math.abs(b - a - TAU) < 1e-6 || Math.abs(b - a) < 1e-6,
        yon = num(230, 1) < 0 ? -1 : 1;
      const p = dxfElips(m, x, y, q, a, tam ? a + TAU : a + norm(b - a), yon);
      if (tam) p.pop();
      s = cizgi(p, tam);
      break;
    }
    case 'SPLINE': {
      const k = c.g.filter((x) => x[0] == 40).map((x) => +x[1]),
        w = c.g.filter((x) => x[0] == 41).map((x) => +x[1]),
        al = (kod) => {
          const p = [];
          for (const [g, v] of c.g) {
            if (g == kod) p.push([+v, 0, 0]);
            else if (p.length && g == kod + 10) p.at(-1)[1] = +v;
            else if (p.length && g == kod + 20) p.at(-1)[2] = +v;
          }
          return p;
        };
      const p = dxfSpline(num(71, 3), k, al(10), w) || al(11);
      s = cizgi(p, false);
      break;
    }
    case '3DFACE': {
      const p = [10, 11, 12, 13].filter((k) => k in o).map((k) => nk(k)).filter((v, i, l) => !l.slice(0, i).some((w) => w.join() == v.join()));
      s = cizgi(p, p.length > 2);
      break;
    }
    case 'LEADER': {
      const p = [];
      for (const [k, v] of c.g) {
        if (k == 10) p.push([+v, 0, 0]);
        else if (p.length && (k == 20 || k == 30)) p.at(-1)[k / 10 - 1] = +v;
      }
      s = cizgi(p, false);
      // ok boyu DXF'te tutulmaz: ilk kenara göre
      if (s.length && num(71, 1)) s[0].lider = { yazi: '', boy: Math.min(2.5, dist(p[0], p[1]) / 4) || 1 };
      break;
    }
    case 'MULTILEADER': {
      // bölümler: CONTEXT_DATA{ … LEADER{ … LEADER_LINE{ … } } }
      const yigin = [],
        kollar = [],
        m = {};
      let kol = null;
      for (const [k, v] of c.g) {
        if ((k == 300 || k == 302 || k == 304) && v.endsWith('{')) {
          yigin.push(k);
          if (k == 302) kollar.push((kol = { son: [0, 0, 0], yon: [0, 0, 0], boy: 0, cizgi: [] }));
          if (k == 304) kol?.cizgi.push([]);
          continue;
        }
        if (((k == 301 || k == 303 || k == 305) && v == '}')) {
          yigin.pop();
          continue;
        }
        const ic = yigin.at(-1);
        if (ic == 304) {
          const l = kol.cizgi.at(-1);
          if (k == 10) l.push([+v, 0, 0]);
          else if (l.length && (k == 20 || k == 30)) l.at(-1)[k / 10 - 1] = +v;
        } else if (ic == 302) {
          if (k == 10 || k == 20 || k == 30) kol.son[k / 10 - 1] = +v;
          else if (k == 11 || k == 21 || k == 31) kol.yon[(k - 11) / 10] = +v;
          else if (k == 40) kol.boy = +v;
        } else if (ic == 300) m[k] ??= v;
      }
      const h = +m[41] || 1,
        ok = +m[140] || h;
      for (const q of kollar)
        for (const l of q.cizgi) {
          const p = [...l, q.son];
          if (q.boy > 0) p.push(q.son.map((v, i) => v + q.yon[i] * q.boy));
          const [x] = cizgi(p.filter((v, i) => !i || dist(v, p[i - 1]) > 1e-6));
          if (x) s.push({ ...x, lider: { yazi: '', boy: ok } });
        }
      if (m[304])
        s.push(
          ...dxfTemel(
            {
              type: 'MTEXT',
              g: [[1, m[304]]],
              o: {
                8: o[8] || '0',
                10: m[12],
                20: m[22],
                30: m[32] || 0,
                40: h,
                71: m[171] || 1,
                11: m[13] ?? 1,
                21: m[23] ?? 0,
              },
            },
            blok,
            derin,
            say,
          ),
        );
      else if (+m[296]) say('MULTILEADER blok içeriği');
      break;
    }
    case 'MESH': {
      const kose = [],
        liste = [];
      let bolge = 0;
      for (const [k, v] of c.g) {
        if (k == 92) bolge = 92;
        else if (k == 93) bolge = 93;
        else if (k == 94) break;
        else if (bolge == 92 && k == 10) kose.push([+v, 0, 0]);
        else if (bolge == 92 && (k == 20 || k == 30)) kose.at(-1)[k / 10 - 1] = +v;
        else if (bolge == 93 && k == 90) liste.push(+v);
      }
      // yüz listesi: köşe sayısı, sonra köşe sıraları
      for (let i = 0; i < liste.length; i += liste[i] + 1) {
        const y = liste.slice(i + 1, i + 1 + liste[i]).map((j) => kose[j]);
        if (y.length > 2 && y.every(Boolean)) s.push(...cizgi(y.map((p) => [...p]), true));
      }
      break;
    }
    case 'HATCH':
      s = dxfTaramaAlanlari(c, n);
      if (!s.length) say(c.type);
      return s;
    case 'DIMENSION':
    case 'INSERT': {
      const b = blok[unesc(o[2] || '')];
      if (!b || derin > 8) {
        say(c.type);
        return [];
      }
      const ic = b.ic
        .flatMap((e) => dxfObje(e, blok, derin + 1, say))
        .map((x) => (x.layer == '0' ? { ...x, layer: n } : x));
      if (c.type == 'DIMENSION') return ic;
      const ins = nk(),
        sx = num(41, 1),
        sy = num(42, 1),
        a = rad(num(50)),
        ca = Math.cos(a),
        sa = Math.sin(a),
        sutun = num(70, 1) || 1,
        sira = num(71, 1) || 1;
      if (sutun * sira > 1000) {
        say('çok büyük blok dizisi');
        return [];
      }
      for (let i = 0; i < sutun; i++)
        for (let j = 0; j < sira; j++) {
          const f = (p) => {
            const x = (p[0] - b.taban[0]) * sx + i * num(44),
              y = (p[1] - b.taban[1]) * sy + j * num(45);
            return [
              ins[0] + x * ca - y * sa,
              ins[1] + x * sa + y * ca,
              (p[2] || 0) - b.taban[2] + ins[2],
            ];
          };
          for (const x of ic) s.push(dxfDonustur(x, f));
        }
      break;
    }
    default:
      say(c.type);
      return [];
  }
  // obje rengi, çizgi tipi ve yazı biçimi
  if (c.type != 'INSERT' && c.type != 'DIMENSION') {
    const k = +o[62],
      tip = o[6]?.toUpperCase();
    for (const x of s) {
      if (k > 0 && k < 256) x.renk = ACI[k - 1];
      if (tip == 'CONTINUOUS') x.tip = 'düz';
      for (const [ad, [dxf]] of Object.entries(DXF_TIP)) if (dxf == tip) x.tip = ad;
      if (c.type == 'TEXT') {
        if (41 in o) x.gen = +o[41];
        if (o[72] == 1 || o[72] == 2) x.hiza = o[72] == 1 ? 'orta' : 'sağ';
      }
    }
  }
  // Ters normal (OCS): X ekseni aynalanır
  if (
    num(230, 1) < 0 &&
    ['CIRCLE', 'ARC', 'TEXT', 'LWPOLYLINE', 'POLYLINE', 'INSERT'].includes(c.type)
  )
    s = s.map((x) => dxfDonustur(x, (p) => [-p[0], p[1], p[2]]));
  if (c.type == 'INSERT') for (const k of c.kids) s.push(...dxfObje(k, blok, derin + 1, say));
  // delikli alan halkası (EMVALIS XDATA)
  const i = c.g.findIndex(([k, v]) => k == 1001 && v == 'EMVALIS'),
    m = i >= 0 && c.g[i + 1]?.[0] == 1000 && /^HALKA:(\d+):(\d+)$/.exec(c.g[i + 1][1]);
  if (m && s.length == 1 && s[0].t == 'L' && s[0].closed) s[0].halka = [m[1], +m[2]];
  return s;
}

function dxfElips(m, x, y, q, a, b, yon = 1) {
  const N = Math.max(8, Math.ceil((Math.abs(b - a) * 36) / Math.PI));
  return Array.from({ length: N + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / N,
      u = Math.cos(t),
      v = Math.sin(t) * q * yon;
    return [m[0] + x * u - y * v, m[1] + y * u + x * v, m[2] || 0];
  });
}

function dxfSpline(d, k, P, w) {
  const n = P.length;
  if (n <= d || k.length != n + d + 1) return null;
  const N = Math.min(2000, n * 12),
    out = [];
  for (let s = 0; s <= N; s++) {
    const u = k[d] + ((k[n] - k[d]) * s) / N;
    let i = d;
    while (i < n - 1 && u >= k[i + 1]) i++;
    const q = [];
    for (let j = 0; j <= d; j++) {
      const m = i - d + j,
        g = w[m] ?? 1;
      q.push([P[m][0] * g, P[m][1] * g, P[m][2] * g, g]);
    }
    for (let l = 1; l <= d; l++)
      for (let j = d; j >= l; j--) {
        const a = k[i - d + j],
          b = k[i + j - l + 1],
          t = b > a ? (u - a) / (b - a) : 0;
        q[j] = q[j].map((v, z) => q[j - 1][z] * (1 - t) + v * t);
      }
    out.push([0, 1, 2].map((z) => q[d][z] / q[d][3]));
  }
  return out;
}

function dxfTarama(g) {
  const out = [],
    rad = (d) => (d * Math.PI) / 180;
  let i = g.findIndex((x) => x[0] == 91);
  if (i < 0) return out;
  const yolSay = +g[i++][1];
  const al = (kod) => {
      while (i < g.length && g[i][0] != kod) i++;
      return i < g.length ? +g[i++][1] : 0;
    },
    varsa = (kod) => (g[i]?.[0] == kod ? +g[i++][1] : null),
    xy = (kod) => [al(kod), al(kod + 10), 0];
  for (let y = 0; y < yolSay && i < g.length; y++) {
    const bayrak = al(92);
    let p = [];
    if (bayrak & 2) {
      const yayli = al(72),
        kp = al(73),
        n = al(93);
      for (let j = 0; j < n; j++) {
        const q = xy(10);
        if (yayli) q.b = varsa(42) || 0;
        p.push(q);
      }
      p = yaylar(p, !!kp);
      if (kp && p.length) p.push([...p[0]]);
    } else {
      const n = al(93);
      for (let j = 0; j < n; j++) {
        const tur = al(72);
        let s = [];
        if (tur == 1) s = [xy(10), xy(11)];
        else if (tur == 2 || tur == 3) {
          const m = xy(10),
            eks = tur == 3 ? xy(11) : null,
            r = al(40),
            a = rad(al(50)),
            b = rad(al(51)),
            ccw = al(73),
            x = eks ? eks[0] : r,
            yy = eks ? eks[1] : 0;
          s = dxfElips(m, x, yy, eks ? r : 1, a, a + (norm(b - a) || TAU), ccw ? 1 : -1);
        } else if (tur == 4) {
          const d = al(94),
            rasyonel = al(73);
          al(74);
          const nk = al(95),
            nc = al(96),
            k = [],
            P = [],
            w = [];
          for (let z = 0; z < nk; z++) k.push(al(40));
          for (let z = 0; z < nc; z++) {
            P.push(xy(10));
            if (rasyonel) w.push(al(42));
          }
          const fit = g[i]?.[0] == 97 && g[i + 1]?.[0] == 11 ? al(97) : 0;
          for (let z = 0; z < fit; z++) xy(11);
          while (g[i]?.[0] == 12 || g[i]?.[0] == 22 || g[i]?.[0] == 13 || g[i]?.[0] == 23) i++;
          s = dxfSpline(d, k, P, w) || P;
        }
        p.push(...(p.length ? s.slice(1) : s));
      }
    }
    const kaynak = al(97);
    for (let j = 0; j < kaynak; j++) al(330);
    if (p.length > 1) out.push(p);
  }
  return out;
}

// Benzerlik dönüşümünde daire/yay korunur, aksi halde çoklu çizgiye çevrilir
function dxfDonustur(e, f) {
  const o = f([0, 0, 0]),
    x = f([1, 0, 0]),
    y = f([0, 1, 0]),
    ux = x[0] - o[0],
    uy = x[1] - o[1],
    vx = y[0] - o[0],
    vy = y[1] - o[1],
    kx = Math.hypot(ux, uy),
    ky = Math.hypot(vx, vy),
    ayna = ux * vy - uy * vx < 0,
    don = Math.atan2(uy, ux);
  if (e.r && (Math.abs(kx - ky) > 1e-6 * kx || Math.abs(ux * vx + uy * vy) > 1e-6 * kx * ky)) {
    const p = dxfElips(
      e.p[0],
      e.r,
      0,
      1,
      e.t == 'C' ? 0 : e.a0,
      e.t == 'C' ? TAU : e.a0 + norm(e.a1 - e.a0),
    ).map(f);
    if (e.t == 'C') p.pop();
    return { layer: e.layer, t: 'L', p, closed: e.t == 'C' };
  }
  const n = { ...e, p: e.p.map(f) };
  if (e.r) n.r = e.r * kx;
  if (e.t == 'A') {
    const a = (t) => norm(don + (ayna ? -t : t));
    n.a0 = a(ayna ? e.a1 : e.a0);
    n.a1 = a(ayna ? e.a0 : e.a1);
  }
  if (e.t == 'T') {
    n.h = e.h * ky;
    n.rot = (e.rot || 0) + (don * 200) / Math.PI;
  }
  return n;
}
// SOLID: dolu taralı kapalı alan olarak alınır (köşe sırası 1, 2, 4, 3; üçgende son iki köşe aynıdır)
dxfOkuKaydet('SOLID', (c) => {
  const num = (k) => +(c.o[k] || 0),
    p = [0, 1, 3, 2]
      .map((i) => [num(10 + i), num(20 + i), num(30 + i)])
      .filter((q, i, l) => q.join() != l[(i + l.length - 1) % l.length].join());
  if (p.length < 3) return null;
  return [{ layer: unesc(c.o[8] || '0'), t: 'L', closed: true, p, tarama: { desen: 'dolu', ara: 1, aci: 0 } }];
});
dxfOkuKaydet('TRACE', DXF_OKU.SOLID);
