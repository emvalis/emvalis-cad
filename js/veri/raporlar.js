// Koordinat çizelgesi, alan hesap cetveli, alan krokisi
const noktaAdi = (p, i) =>
  D.e.find((e) => e.t == 'P' && e.name && dist(e.p[0], p) < 0.01)?.name || 'K' + (i + 1);
const parseller = () => {
  const s = [...sel].filter((e) => e.t == 'L' && e.closed);
  return s.length ? s : D.e.filter((e) => e.t == 'L' && e.closed && layer(e.layer).v);
};
const tablo = (bas_, satir) =>
  `<table><tr>${bas_.map((x) => `<th>${x}`).join('')}</tr>${satir.map((s) => `<tr>${s.map((x) => `<td>${xml(x)}`).join('')}</tr>`).join('')}</table>`;
const noktalar = () => {
  const s = [...sel].filter((e) => e.t == 'P');
  return (s.length ? s : D.e.filter((e) => e.t == 'P' && layer(e.layer).v)).map((e, i) => [
    e.name || i + 1,
    f3(e.p[0][0]),
    f3(e.p[0][1]),
    f3(e.p[0][2] || 0),
  ]);
};
// dış sınır ve iç halkaların köşeleri; adsız köşelere halkalar boyunca süren K numarası verilir
function halkaKoseleri(e) {
  let n = 0;
  return halkalar(e).map((h) => h.map((p) => ({ p, ad: noktaAdi(p, n++) })));
}
const cetvel = (e) =>
  halkaKoseleri(e).flatMap((h, k) => {
    const satir = h.map(({ p, ad }, i) => {
      const q = h[(i + 1) % h.length].p;
      return [ad, f3(p[0]), f3(p[1]), dist(p, q).toFixed(2), semt(p, q).toFixed(4)];
    });
    if (!e.delik?.length) return satir;
    const baslik = k ? `İç sınır ${k} (çıkarılan ${area(e.delik[k - 1]).toFixed(2)} m²)` : `Dış sınır (${area(e.p).toFixed(2)} m²)`;
    return [[baslik, '', '', '', ''], ...satir];
  });
// alan yazısı deliğe veya dışarıya düşmesin: ağırlık merkezi değil, kenarlara en uzak iç nokta
function alanYazisiYeri(e) {
  const h = halkalar(e),
    ys = e.p.map((p) => p[0]),
    xs = e.p.map((p) => p[1]),
    y0 = Math.min(...ys),
    x0 = Math.min(...xs),
    dy = Math.max(...ys) - y0,
    dx = Math.max(...xs) - x0;
  let en = { d: -1, p: [y0 + dy / 2, x0 + dx / 2] };
  for (let i = 1; i < 40; i++)
    for (let j = 1; j < 40; j++) {
      const q = [y0 + (dy * i) / 40, x0 + (dx * j) / 40];
      if (!halkaIcinde(q, e.p) || (e.delik || []).some((d) => halkaIcinde(q, d))) continue;
      const d = Math.min(...h.map((r) => near([...r, r[0]], q).d));
      if (d > en.d) en = { d, p: q };
    }
  return en.p;
}
const BAS = ['Nokta', 'Y (Sağa)', 'X (Yukarı)', 'Z'],
  BAS2 = ['Köşe', 'Y', 'X', 'Kenar (m)', 'Semt (g)'];
function kroki(e) {
  const ys = e.p.map((p) => p[0]),
    xs = e.p.map((p) => p[1]),
    y0 = Math.min(...ys),
    x1 = Math.max(...xs),
    k = 150 / Math.max(Math.max(...ys) - y0, x1 - Math.min(...xs), 1e-6),
    m = (p) => [15 + (p[0] - y0) * k, 15 + (x1 - p[1]) * k],
    w = 30 + (Math.max(...ys) - y0) * k,
    h = 30 + (x1 - Math.min(...xs)) * k;
  const yazi = (p, t) => `<text x="${p[0]}" y="${p[1]}" text-anchor="middle">${xml(t)}</text>`;
  const kose = halkaKoseleri(e);
  return `<svg class="kroki" viewBox="0 0 ${w} ${h}">${kose
    .map(
      (r) =>
        `<polygon points="${r.map(({ p }) => m(p).join()).join(' ')}"/>` +
        r
          .map(({ p, ad }, i) => {
            const [a, b] = m(p),
              q = r[(i + 1) % r.length].p;
            return `<circle cx="${a}" cy="${b}" r="1"/>` + yazi([a, b - 2.5], ad) + yazi(m(lerp(p, q, 0.5)), dist(p, q).toFixed(2));
          })
          .join(''),
    )
    .join('')}${yazi(e.delik?.length ? m(alanYazisiYeri(e)) : [w / 2, h / 2], netAlan(e).toFixed(2) + ' m²')}</svg>`;
}
const rapor_ = (el_) => document.createElement(el_),
  rp = rapor_('dialog');
rp.id = 'rapor';
document.body.append(rp);
function raporAc(tur) {
  const P = parseller();
  if (tur != 'k' && !P.length) return bildir('Önce kapalı bir alan çizin veya seçin');
  if (tur == 'k' && !noktalar().length) return bildir('Çizimde nokta yok');
  const ad = { k: 'Koordinat çizelgesi', a: 'Alan hesap cetveli', r: 'Alan krokisi' }[tur];
  const govde =
    tur == 'k'
      ? tablo(BAS, noktalar())
      : P.map(
          (e, i) =>
            `<h4>Alan ${i + 1} (${xml(e.layer)}): ${netAlan(e).toFixed(2)} m²</h4>` +
            (tur == 'r' ? kroki(e) : '') +
            tablo(BAS2, cetvel(e)),
        ).join('') +
        (P.length > 1
          ? `<p><b>Toplam: ${P.reduce((s, e) => s + netAlan(e), 0).toFixed(2)} m²</b></p>`
          : '');
  rp.innerHTML = `<h3>${ad}</h3><div class="yaprak">${govde}</div><div><button id="ryaz">Yazdır / PDF</button><button id="rcsv">Excel (CSV) indir</button>${tur == 'k' ? '<button id="rciz">Çizime yerleştir</button>' : ''}<button id="rkapat">Kapat</button></div>`;
  rp.querySelector('#rkapat').onclick = () => rp.close();
  rp.querySelector('#rcsv').onclick = () => {
    const s =
      tur == 'k'
        ? [BAS, ...noktalar()]
        : P.flatMap((e, i) => [[`Alan ${i + 1}`, netAlan(e).toFixed(2)], BAS2, ...cetvel(e)]);
    down(
      ad + '.csv',
      '\ufeff' +
        s
          .map((x) =>
            x
              .map((v) => {
                let t = String(v);
                if (/^[=+@]/.test(t)) t = "'" + t;
                return `"${t.replace(/"/g, '""')}"`;
              })
              .join(';'),
          )
          .join('\r\n'),
    );
  };
  rp.querySelector('#ryaz').onclick = () => {
    $('#pafta')?.remove();
    const d = rapor_('div');
    d.id = 'pafta';
    d.className = 'rapor';
    d.innerHTML = `<h2>${ad}</h2><p>${new Date().toLocaleDateString('tr')}</p>${govde}`;
    document.body.append(d);
    rp.close();
    print();
  };
  const c = rp.querySelector('#rciz');
  if (c)
    c.onclick = async () => {
      const h = num_((await sor('Yazı yüksekliği (m)', 1)) || '0');
      if (!(h > 0)) return;
      const l = noktalar(),
        y = Math.max(...D.e.flatMap((e) => e.p.map((p) => p[0]))) + h * 5,
        x = Math.max(...D.e.flatMap((e) => e.p.map((p) => p[1]))),
        W_ = [0, 7, 18, 29, 36].map((v) => y + v * h),
        satir = [BAS, ...l];
      mark();
      ensure('CIZELGE');
      const ek = (o) => D.e.push({ layer: 'CIZELGE', ...o });
      satir.forEach((s, i) =>
        s.forEach((v, j) =>
          ek({
            t: 'T',
            h,
            text: String(v),
            p: [[W_[j] + h * 0.5, x - (i + 1) * h * 1.8 + h * 0.4, 0]],
          }),
        ),
      );
      for (let i = 0; i <= satir.length; i++)
        ek({
          t: 'L',
          p: [
            [W_[0], x - i * h * 1.8, 0],
            [W_[4], x - i * h * 1.8, 0],
          ],
        });
      for (const v of W_)
        ek({
          t: 'L',
          p: [
            [v, x, 0],
            [v, x - satir.length * h * 1.8, 0],
          ],
        });
      rp.close();
      refresh();
      fit();
    };
  rp.showModal();
}
{
  const k = [...cubuk.querySelectorAll('details')].find(
    (d) => d.firstChild.textContent == 'Parsel',
  ).lastChild;
  for (const [n, t] of [
    ['Koordinat çizelgesi', 'k'],
    ['Alan hesap cetveli', 'a'],
    ['Alan krokisi', 'r'],
  ]) {
    const b = rapor_('button');
    b.textContent = n;
    b.onclick = () => raporAc(t);
    k.append(b);
  }
}
