// RF-04..07 WMS altlığı: karolar GetMap (EPSG:3857) ile istenir, altlik.js çizimi kullanılır
const WM_SINIR = 20037508.342789244;

function wmsSablon(adres, katman) {
  const u = new URL(adres);
  if (!/^https?:$/.test(u.protocol)) throw 'Adres http veya https ile başlamalı';
  // adreste hazır gelen parametreler (anahtar vb.) korunur, GetMap parametreleri yenilenir
  const ayar = { SERVICE: 'WMS', VERSION: '1.1.1', REQUEST: 'GetMap', LAYERS: katman, STYLES: '', SRS: 'EPSG:3857', WIDTH: 256, HEIGHT: 256, FORMAT: 'image/png', TRANSPARENT: 'TRUE' };
  for (const k of [...u.searchParams.keys()]) if (k.toUpperCase() in ayar || k.toUpperCase() == 'BBOX') u.searchParams.delete(k);
  for (const [k, v] of Object.entries(ayar)) u.searchParams.set(k, v);
  return u.toString() + '&BBOX={bbox}';
}

function wmsKutu(x, y, z) {
  const s = (2 * WM_SINIR) / 2 ** z;
  return [-WM_SINIR + x * s, WM_SINIR - (y + 1) * s, -WM_SINIR + (x + 1) * s, WM_SINIR - y * s].join(',');
}

// sunucunun yayımladığı katman adları (GetCapabilities)
async function wmsKatmanlar(adres) {
  const u = new URL(adres);
  if (!/^https?:$/.test(u.protocol)) throw 'Adres http veya https ile başlamalı';
  for (const k of [...u.searchParams.keys()]) if (['SERVICE', 'REQUEST', 'VERSION'].includes(k.toUpperCase())) u.searchParams.delete(k);
  u.searchParams.set('SERVICE', 'WMS');
  u.searchParams.set('REQUEST', 'GetCapabilities');
  let metin;
  try {
    const y = await fetch(u, { signal: AbortSignal.timeout(15000) });
    if (!y.ok) throw new Error(y.status);
    metin = await y.text();
  } catch {
    throw 'Katman listesi alınamadı (sunucu tarayıcı erişimine kapalı olabilir). Katman adını elle yazın.';
  }
  const x = new DOMParser().parseFromString(metin, 'text/xml');
  const adlar = [...x.querySelectorAll('Layer > Name')].map((n) => n.textContent.trim()).filter(Boolean);
  if (!adlar.length) throw 'Sunucu yanıtında katman bulunamadı';
  return [...new Set(adlar)];
}

async function wmsEkle() {
  let son = {};
  try {
    son = JSON.parse(localStorage.getItem('emvalis-wms')) || {};
  } catch {}
  const v = await form('WMS katmanı', [
    { ad: 'Sunucu adresi', deger: son.adres || '' },
    { ad: 'Katman adı (virgülle; boş bırakırsanız sunucudan listelenir)', deger: son.katman || '' },
    sistemAlani('Çizimin sistemi'),
  ]);
  if (!v) return;
  const adres = v[0].trim();
  let katman = v[1].trim();
  if (!katman) {
    const sec = await form('WMS katmanı seçin', [{ ad: 'Katman', secenek: await wmsKatmanlar(adres) }]);
    if (!sec) return;
    katman = sec[0];
  }
  KAYNAK.wms = [wmsSablon(adres, katman), 'WMS: ' + new URL(adres).hostname];
  try {
    localStorage.setItem('emvalis-wms', JSON.stringify({ adres, katman }));
  } catch {}
  const [d, m, w] = sistem(v[2]);
  alt = { src: 'wms', dat: d, P: tm(d, m, w) };
  if (view.x < 3e6) {
    const p = alt.P.ileri(39.93, m);
    view = { y: p[0], x: p[1], k: 0.5 };
  }
  draw();
}
komutEkle('Proje', 'WMS katmanı ekle', () => wmsEkle().catch((e) => bildir(e.message || e)), 'Proje', 'Referans');
