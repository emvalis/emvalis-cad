// KG-06..08: çeyrek ve ağırlık merkezi yakalama, çizim kotu
for (const [k, ad] of [['ceyrek', 'Çeyrek (daire ve yay)'], ['agirlik', 'Alan ağırlık merkezi']]) {
  YAK[k] ??= false;
  const l = el('label'),
    i = el('input', { type: 'checkbox', checked: YAK[k] });
  i.dataset.y = k;
  l.style.display = 'block';
  i.style.width = 'auto';
  i.onchange = () => {
    YAK[k] = i.checked;
    try {
      localStorage.setItem('yakalama', JSON.stringify(YAK));
    } catch {}
  };
  l.append(i, ' ' + ad);
  document.querySelector('input[data-y]').closest('dialog').querySelector('form').before(l);
}

function alanMerkezi(q) {
  let a = 0,
    y = 0,
    x = 0;
  // büyük koordinatlarda hassasiyet için ilk köşeye göre hesaplanır
  const [y0, x0] = q[0];
  for (let i = 0; i < q.length; i++) {
    const p = q[i],
      n = q[(i + 1) % q.length],
      c = (p[0] - y0) * (n[1] - x0) - (n[0] - y0) * (p[1] - x0);
    a += c;
    y += (p[0] - y0 + n[0] - y0) * c;
    x += (p[1] - x0 + n[1] - x0) * c;
  }
  const z = q.reduce((t, p) => t + (p[2] || 0), 0) / q.length;
  return a ? [y0 + y / (3 * a), x0 + x / (3 * a), z] : null;
}

YAKALAMA_EK.push((a, b) => {
  if (YAK.ceyrek || YAK.agirlik) {
    const aday = [];
    for (const e of yakinObjeler(a, b).flatMap(halkaObjeleri)) {
      if (YAK.ceyrek && e.r && (e.t == 'C' || e.t == 'A'))
        for (let i = 0; i < 4; i++) if (yayIcinde(e, (i * Math.PI) / 2)) aday.push(daireNok(e, (i * Math.PI) / 2));
      if (YAK.agirlik && e.t == 'L' && e.closed) {
        const m = alanMerkezi(verts(e));
        if (m) aday.push(m);
      }
    }
    const p = enIyi(aday, a, b);
    if (p) return p;
  }
  return null;
});

// yakalama yokken tıklanan noktanın kotu (boş: eskisi gibi)
let cizimKotu = null;
NOKTA_SON.push((q) => {
  if (cizimKotu !== null && !q.s) q[2] = cizimKotu;
  return q;
});
async function cizimKotuSor() {
  const v = await form('Çizim kotu', [{ ad: 'Tıklanan noktaların kotu (boş: kapalı)', deger: cizimKotu ?? '' }]);
  if (!v) return;
  cizimKotu = v[0].trim() ? num_(v[0]) : null;
}
komutEkle('Objeler', 'Çizim kotu', cizimKotuSor, 'Düzenle', 'Nesne');
