// HS: yatay ağ dengelemesi (dolaylı ölçüler, en küçük kareler). Doğrultu (grad) ve yatay kenar (m);
// durak başına bir yöneltme bilinmeyeni. Sabit noktalar değişmez (dayalı ağ)
const AG_RHO = 200 / Math.PI;
const agFark = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

function agOku(metin) {
  const nokta = {},
    olcu = [];
  for (const satir of metin.split('\n')) {
    const s = satir.trim().replace(/,/g, '.').split(/[\s;]+/);
    if (!s[0]) continue;
    const tur = s[0].toUpperCase(),
      a = Number(s[tur == 'S' || tur == 'Y' ? 2 : 3]),
      b = Number(s[3]);
    if ((tur == 'S' || tur == 'Y') && s.length == 4 && isFinite(a) && isFinite(b)) {
      if (nokta[s[1]]) throw 'Nokta iki kez yazılmış: ' + s[1];
      nokta[s[1]] = { y: a, x: b, sabit: tur == 'S' };
    } else if ((tur == 'D' || tur == 'K') && s.length == 4 && isFinite(a) && (tur == 'D' || a > 0))
      olcu.push({ tur, dn: s[1], bn: s[2], l: tur == 'D' ? a / AG_RHO : a });
    else throw 'Anlaşılmayan satır: ' + satir;
  }
  for (const o of olcu) if (!nokta[o.dn] || !nokta[o.bn] || o.dn == o.bn) throw `Ölçüdeki nokta hatalı: ${o.dn} → ${o.bn}`;
  return { nokta, olcu };
}

// Gauss-Jordan ile ters matris; tekil ise ağ belirlenemiyor demektir
function agTers(N) {
  const n = N.length,
    M = N.map((r, i) => [...r, ...r.map((_, j) => +(i == j))]),
    olcek = N.map((r, i) => r[i]);
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (!(Math.abs(M[p][k]) > 1e-10 * (olcek[p] || 1))) throw 'Ağ çözülemiyor: ölçü eksik ya da datum belirsiz';
    [M[k], M[p]] = [M[p], M[k]];
    const d = M[k][k];
    M[k] = M[k].map((v) => v / d);
    for (let i = 0; i < n; i++)
      if (i != k) {
        const c = M[i][k];
        if (c) M[i] = M[i].map((v, j) => v - c * M[k][j]);
      }
  }
  return M.map((r) => r.slice(n));
}

// sd: doğrultu ortalama hatası (cc), sk: kenar ortalama hatası (mm)
function agDengele(metin, sd = 10, sk = 5) {
  const { nokta, olcu } = agOku(metin),
    yeni = Object.keys(nokta).filter((a) => !nokta[a].sabit),
    durak = [...new Set(olcu.filter((o) => o.tur == 'D').map((o) => o.dn))],
    u = 2 * yeni.length + durak.length,
    f = olcu.length - u;
  if (!yeni.length) throw 'Yeni (Y) nokta yok';
  if (f < 0) throw `Ölçü yetersiz: ${olcu.length} ölçü, ${u} bilinmeyen`;
  const semtAc = (o) => Math.atan2(nokta[o.bn].y - nokta[o.dn].y, nokta[o.bn].x - nokta[o.dn].x),
    z = Object.fromEntries(durak.map((d) => [d, ((o) => semtAc(o) - o.l)(olcu.find((o) => o.tur == 'D' && o.dn == d))]));
  const kur = () =>
    olcu.map((o) => {
      const dy = nokta[o.bn].y - nokta[o.dn].y,
        dx = nokta[o.bn].x - nokta[o.dn].x,
        s = Math.hypot(dy, dx);
      if (!s) throw `Üst üste nokta: ${o.dn}, ${o.bn}`;
      const a = Array(u).fill(0),
        [cy, cx] = o.tur == 'D' ? [dx / s / s, -dy / s / s] : [dy / s, dx / s],
        i = yeni.indexOf(o.dn),
        j = yeni.indexOf(o.bn);
      if (j >= 0) [a[2 * j], a[2 * j + 1]] = [cy, cx];
      if (i >= 0) [a[2 * i], a[2 * i + 1]] = [-cy, -cx];
      if (o.tur == 'D') a[2 * yeni.length + durak.indexOf(o.dn)] = -1;
      const l = o.tur == 'D' ? agFark(o.l - (semtAc(o) - z[o.dn])) : o.l - s,
        hata = o.tur == 'D' ? sd / 10000 / AG_RHO : sk / 1000;
      return { o, a, l, P: 1 / (hata * hata) };
    });
  let Q;
  for (let tekrar = 0; ; tekrar++) {
    const A = kur(),
      N = Array.from({ length: u }, (_, i) => Array.from({ length: u }, (_, j) => A.reduce((t, r) => t + r.P * r.a[i] * r.a[j], 0))),
      n = Array.from({ length: u }, (_, i) => A.reduce((t, r) => t + r.P * r.a[i] * r.l, 0));
    Q = agTers(N);
    const d = Q.map((r) => r.reduce((t, v, j) => t + v * n[j], 0));
    yeni.forEach((ad, i) => {
      nokta[ad].y += d[2 * i];
      nokta[ad].x += d[2 * i + 1];
    });
    durak.forEach((ad, i) => (z[ad] += d[2 * yeni.length + i]));
    if (d.every((v) => Math.abs(v) < 1e-6)) break;
    if (tekrar > 20) throw 'Hesap yakınsamadı; yaklaşık koordinatları ve ölçüleri kontrol edin';
  }
  const son = kur(),
    m0 = f ? Math.sqrt(son.reduce((t, r) => t + r.P * r.l * r.l, 0) / f) : 0;
  return {
    m0,
    f,
    noktalar: yeni.map((ad, i) => ({ ad, ...nokta[ad], my: (m0 || 1) * Math.sqrt(Q[2 * i][2 * i]), mx: (m0 || 1) * Math.sqrt(Q[2 * i + 1][2 * i + 1]) })),
    // düzeltme = dengeli − ölçülen
    duzeltme: son.map((r) => ({ ...r.o, v: r.o.tur == 'D' ? -r.l * AG_RHO * 10000 : -r.l * 1000 })),
  };
}

async function agDengeleForm() {
  const v = await form('Ağ dengelemesi (nirengi / poligon)', [
    { ad: 'Satırlar: S ad Y X | Y ad Y X (yaklaşık) | D durak bakılan açı | K durak bakılan kenar', cok: true },
    { ad: 'Doğrultu hatası (cc)', deger: 10 },
    { ad: 'Kenar hatası (mm)', deger: 5 },
  ]);
  if (!v) return;
  const sd = num_(v[1]),
    sk = num_(v[2]);
  if (!(sd > 0 && sk > 0)) throw 'Hata değerleri sıfırdan büyük olmalı';
  const r = agDengele(v[0], sd, sk),
    ozet = r.noktalar.map((n) => `${n.ad}: Y=${n.y.toFixed(3)} X=${n.x.toFixed(3)} (±${(n.my * 1000).toFixed(1)} / ${(n.mx * 1000).toFixed(1)} mm)`),
    rapor_ = [`Serbestlik derecesi: ${r.f}`, `m0: ${r.f ? r.m0.toFixed(2) : 'denetimsiz'}`, '', ...ozet, '', 'Düzeltmeler (D: cc, K: mm)', ...r.duzeltme.map((d) => `${d.tur} ${d.dn} ${d.bn} ${d.v.toFixed(1)}`)].join('\n');
  down('ag-dengeleme.txt', rapor_);
  if (!(await onay(`m0 = ${r.f ? r.m0.toFixed(2) : 'denetimsiz'}\n${ozet.join('\n')}\nNoktalar çizime eklensin mi?`))) return;
  if (layer(cur).kilit) throw `“${cur}” tabakası kilitli; nokta eklenmedi (sonuçlar raporda)`;
  const varOlan = r.noktalar.filter((n) => D.e.some((e) => e.t == 'P' && String(e.name) == n.ad)).map((n) => n.ad);
  if (varOlan.length) throw `Çizimde bu adlı nokta var: ${varOlan.join(', ')}; nokta eklenmedi (sonuçlar raporda)`;
  mark();
  for (const n of r.noktalar) D.e.push({ t: 'P', layer: cur, name: n.ad, p: [[n.y, n.x, 0]] });
  refresh();
}
komutEkle('Hesap', 'Ağ dengelemesi', agDengeleForm, 'Hesap', 'Alım');
