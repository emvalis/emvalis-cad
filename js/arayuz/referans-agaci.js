// GA-13 Referanslar ağacı: altlık harita / görüntü, resimler, DXF-DWG referansları
const refKutu = el('div', { id: 'referanslar' });
$('#layers').after(refKutu);
const refKapali = new Set(); // ağaçta kapatılmış dallar

// aynı türden iki objenin çizim sırasını değiştirir (yon +1: üste)
function refSirala(liste, i, yon) {
  const a = liste[i],
    b = liste[i + yon];
  if (!a || !b) return;
  mark();
  const x = D.e.indexOf(a),
    y = D.e.indexOf(b);
  [D.e[x], D.e[y]] = [b, a];
  refresh();
}

// satır: aç-kapat, ad, sıra düğmeleri, saydamlık. liste en üstteki çizilen önce gelecek biçimde dizilir
function refSatir({ ad, acik, acKapat, saydam, saydamla, bitir, yukari, asagi, kaldir }) {
  // section: menülerin "details > div" açılır kutu stili satırlara bulaşmasın
  const d = el('section', { className: 'ref' }),
    ust = el('div'),
    c = el('input', { type: 'checkbox', checked: acik, title: 'Aç / kapat' }),
    s = el('input', { type: 'range', min: 10, max: 100, step: 5, value: saydam, title: 'Saydamlık' });
  s.setAttribute('aria-label', ad + ' saydamlık');
  c.onchange = () => acKapat(c.checked);
  s.oninput = () => saydamla(+s.value);
  s.onchange = () => bitir();
  ust.append(c, el('span', { textContent: ad, title: ad }));
  for (const [yazi, baslik, is] of [['▲', 'Üste al', yukari], ['▼', 'Alta al', asagi], ['✕', 'Kaldır', kaldir]])
    if (is !== undefined) {
      const b = el('button', { textContent: yazi, title: baslik, disabled: !is });
      if (is) b.onclick = is;
      ust.append(b);
    }
  d.append(ust, s);
  return d;
}

function altlikSatirlari() {
  const ust = [...altlikSira].reverse().filter((k) => (k == 'harita' ? alt : raster));
  return ust.map((k, i) => {
    const n = k == 'harita' ? alt : raster;
    return refSatir({
      ad: k == 'harita' ? (typeof ADLAR == 'object' && ADLAR[n.src]) || (n.src == 'wms' ? 'WMS katmanı' : n.src) : 'Görüntü altlığı',
      acik: !n.gizli,
      acKapat: (v) => {
        n.gizli = !v;
        draw();
      },
      saydam: n.saydam ?? 100,
      saydamla: (v) => {
        n.saydam = v;
        draw();
      },
      bitir: () => {},
      yukari: i > 0 ? altlikDegistir : null,
      asagi: i < ust.length - 1 ? altlikDegistir : null,
      kaldir: () => {
        k == 'harita' ? (alt = null) : (raster = null);
        draw();
      },
    });
  });
}
function altlikDegistir() {
  altlikSira.reverse();
  refCiz();
  draw();
}

// resim ve referanslarda saydamlık: ilk kıpırtıda geri alma adımı açılır
function refSaydam(yaz) {
  let basladi = false;
  return {
    saydamla: (v) => {
      if (!basladi) mark();
      basladi = true;
      yaz(v);
      draw();
    },
    bitir: () => {
      basladi = false;
      refresh();
    },
  };
}

function resimSatirlari() {
  const l = D.e.filter((e) => e.t == 'R');
  return l
    .map((e, i) =>
      refSatir({
        ad: 'Resim ' + (i + 1),
        acik: !e.gizli,
        acKapat: (v) => {
          mark();
          if (v) delete e.gizli;
          else {
            e.gizli = true;
            sel.delete(e);
          }
          refresh();
        },
        saydam: e.saydam ?? 100,
        ...refSaydam((v) => (e.saydam = v)),
        yukari: i < l.length - 1 ? () => refSirala(l, i, 1) : null,
        asagi: i > 0 ? () => refSirala(l, i, -1) : null,
      }),
    )
    .reverse();
}

function dxfSatirlari() {
  const l = D.e.filter((e) => e.ref);
  return l
    .map((e, i) => {
      const t = layer(e.ref);
      return refSatir({
        ad: e.ref.slice(4),
        acik: t.v,
        acKapat: (v) => {
          mark();
          t.v = v;
          sel.clear();
          refresh();
        },
        saydam: t.saydam ?? 100,
        ...refSaydam((v) => (t.saydam = v)),
        yukari: i < l.length - 1 ? () => refSirala(l, i, 1) : null,
        asagi: i > 0 ? () => refSirala(l, i, -1) : null,
        kaldir: () => refKaldir(e.ref),
      });
    })
    .reverse();
}

const refImza = () =>
  [alt?.src, alt?.gizli, !!raster, raster?.gizli, ...D.e.filter((e) => e.t == 'R' || e.ref).map((e) => e.ref || e.rid + !!e.gizli)].join('|');
let sonImza;
function refCiz() {
  sonImza = refImza();
  const bas = el('div', { className: 'ref-bas' });
  bas.append(
    el('b', { textContent: 'Referanslar' }),
    el('button', { textContent: '+ DXF/DWG', title: 'DXF, DWG ya da EMV çizimini referans olarak bağla', onclick: () => refDosyaSec() }),
    el('button', { textContent: '+ Harita', title: 'Altlık harita aç', onclick: () => haritaAc() }),
  );
  const dallar = [
    ['Altlık', altlikSatirlari()],
    ['Resimler', resimSatirlari()],
    ['DXF / DWG', dxfSatirlari()],
  ]
    .filter(([, s]) => s.length)
    .map(([ad, satirlar]) => {
      const d = el('details', { open: !refKapali.has(ad) });
      d.ontoggle = () => (d.open ? refKapali.delete(ad) : refKapali.add(ad));
      d.append(el('summary', { textContent: `${ad} (${satirlar.length})` }), ...satirlar);
      return d;
    });
  refKutu.replaceChildren(bas, ...dallar);
}
olay.dinle('tabakalar', refCiz);
// altlık aç / kapa yalnız draw() çağırır; içerik değiştiyse ağaç yenilenir
olay.dinle('cizim-istendi', () => refImza() != sonImza && refCiz());
refCiz();
