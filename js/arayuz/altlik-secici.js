// Arayüz ve altlık seçici
// '|' sonrası parça vurgu rengiyle çizilir
const ik = (d) =>
  `<svg viewBox="0 0 24 24">${d
    .split('|')
    .map((p, i) => `<path${i ? ' class="vurgu"' : ''} d="${p}"/>`)
    .join('')}</svg>`;
const IKON = {
  Seç: 'M5 3l14 8-6 1.5L10 19z',
  Kaydır: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  Çizgi: 'M5 19L19 5M4 20h2M18 4h2',
  Alan: 'M4 8l8-5 8 6-3 11H7z',
  Ölç: 'M3 16L16 3l5 5L8 21zM8 11l2 2M11 8l2 2',
  'Geri al': 'M9 7L4 12l5 5M4 12h10a6 6 0 010 8',
  Yinele: 'M15 7l5 5-5 5M20 12H10a6 6 0 000 8',
  'Tümünü göster': 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
};
const rail = document.createElement('div');
rail.id = 'rail';
$('main').prepend(rail);
for (const b of [...$('#tools').children]) {
  const ad = b.textContent;
  if (IKON[ad]) {
    b.title = ad;
    b.insertAdjacentHTML('afterbegin', ik(IKON[ad]));
    rail.append(b);
  } else $('#cmd').append(b);
}
const harita = document.createElement('dialog');
harita.id = 'harita';
document.body.append(harita);
const oku = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  yaz = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  };
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
Object.assign(KAYNAK, {
  topo: [
    ESRI + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    'Esri, HERE, Garmin, © OpenStreetMap katkıcıları',
  ],
  sokak: [ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', 'Esri, HERE, Garmin, USGS'],
  arazi: [
    'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
    '© OpenStreetMap, SRTM | © OpenTopoMap (CC-BY-SA)',
    17,
  ],
});
const ADLAR = {
  uydu: 'Esri Uydu',
  sokak: 'Esri Sokak',
  topo: 'Esri Topoğrafik',
  harita: 'OpenStreetMap',
  arazi: 'OpenTopoMap',
  'g-satellite': 'Google Uydu',
  'g-roadmap': 'Google Yol',
  'g-terrain': 'Google Arazi',
};
async function google(tur) {
  const key = harita.querySelector('#gkey').value.trim();
  if (!key) throw 'Google için kendi Map Tiles API anahtarınızı girin.';
  const r = await fetch(
    'https://tile.googleapis.com/v1/createSession?key=' + encodeURIComponent(key),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mapType: tur,
        language: 'tr-TR',
        region: 'TR',
        ...(tur == 'terrain' ? { layerTypes: ['layerRoadmap'] } : {}),
      }),
    },
  );
  const j = await r.json();
  if (!r.ok || !j.session)
    throw 'Google anahtarı kabul edilmedi: ' + (j.error?.message || r.status);
  yaz('gkey', key);
  const q = `session=${j.session}&key=${encodeURIComponent(key)}`;
  let not = '';
  try {
    const v = await (
      await fetch(
        `https://tile.googleapis.com/tile/v1/viewport?${q}&zoom=10&north=42&south=36&east=45&west=26`,
      )
    ).json();
    not = v.copyright || '';
  } catch {}
  KAYNAK['g-' + tur] = [
    'https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?' + q,
    'Google Maps · ' + not,
  ];
}
async function altlikKur(tur) {
  const d = harita.querySelector('#dat').value,
    m = +harita.querySelector('#dom').value,
    w = +harita.querySelector('#dil').value;
  if (tur.startsWith('g-')) await google(tur.slice(2));
  yaz('sistem', [d, m, w].join('/'));
  alt = { src: tur, dat: d, P: tm(d, m, w) };
  const yerel = view.x < 3e6;
  if (yerel) {
    const p = alt.P.ileri(39, m);
    view = { y: p[0], x: p[1], k: 0.002 };
  }
  harita.close();
  draw();
  if (yerel && D.e.length) bildir('Çiziminiz gerçek koordinatlarda görünmüyor; altlıkla çakışmaz.');
}
function haritaAc() {
  const [d, m, w] = (D.ayar?.sistem || oku('sistem') || 'ITRF/33/3').split('/'),
    sec = (id, l, v) =>
      `<select id="${id}">${l.map((x) => `<option ${x == v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  harita.innerHTML = `<h3>Altlık harita</h3><div>Datum ${sec('dat', ['ITRF', 'ED50'], d)} DOM ${sec('dom', [27, 30, 33, 36, 39, 42, 45], m)} Dilim ${sec('dil', [3, 6], w)}</div><div class="kart">${Object.entries(
    ADLAR,
  )
    .map(([k, a]) => `<button data-h="${k}">${a}</button>`)
    .join(
      '',
    )}</div><p>Google için Map Tiles API anahtarı (yalnızca bu tarayıcıda saklanır, Google ücret alabilir):</p><input id="gkey" type="password" style="width:100%;padding:7px;margin:6px 0"><button id="hkapali">Altlığı kapat</button> <button id="hkapat">Pencereyi kapat</button>`;
  harita.querySelector('#gkey').value = oku('gkey') || '';
  harita.querySelectorAll('[data-h]').forEach(
    (b) =>
      (b.onclick = () =>
        altlikKur(b.dataset.h).catch((x) => {
          harita.close();
          bildir(String(x));
        })),
  );
  harita.querySelector('#hkapali').onclick = () => {
    alt = null;
    raster = null;
    harita.close();
    draw();
  };
  harita.querySelector('#hkapat').onclick = () => harita.close();
  harita.showModal();
}
for (const b of document.querySelectorAll('details button'))
  if (b.textContent == 'Altlık harita') b.onclick = haritaAc;
function konum() {
  if (!alt) return haritaAc();
  navigator.geolocation.getCurrentPosition(
    (q) => {
      const p = alt.P.ileri(...datum(q.coords.latitude, q.coords.longitude, 0, 'ITRF', alt.dat));
      view = { y: p[0], x: p[1], k: 1 };
      draw();
    },
    () => bildir('Konum alınamadı. Tarayıcı iznini kontrol edin.'),
  );
}
const yuzen = document.createElement('div');
yuzen.id = 'yuzen';
const bos = document.createElement('div');
bos.id = 'bos';
bos.innerHTML = '<h2>Emvalis CAD</h2><p>Dosyanı sürükle bırak ya da buradan başla</p>';
$('main').append(yuzen, bos);
const dugme = (kutu, ad, f, d) => {
  const b = document.createElement('button');
  if (d) b.innerHTML = ik(d);
  b.append(ad);
  b.onclick = f;
  kutu.append(b);
};
dugme(yuzen, 'Harita', haritaAc, 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14');
dugme(yuzen, 'Konumum', konum, 'M12 21s7-6 7-11a7 7 0 00-14 0c0 5 7 11 7 11zM12 8v4M10 10h4');
dugme(bos, 'Dosya aç', () => $('#file').click());
dugme(bos, 'Örnek proje', ornek);
dugme(bos, 'Altlık harita', haritaAc);
olay.dinle('cizim-istendi', () => {
  bos.hidden = !!(D.e.length || alt || raster || pts.length || tool != 'sec');
});
draw();
