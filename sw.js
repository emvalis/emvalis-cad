// PF: çevrimdışı çalışma (yalnız http / https’te). Önce ağdan alınır, ağ yoksa saklanan kopya kullanılır;
// böylece yeni sürüm hemen gelir. Harita karoları ve başka sitelerin dosyaları saklanmaz
const DEPO = 'emvalis-1';
self.addEventListener('install', (v) =>
  v.waitUntil(
    (async () => {
      const depo = await caches.open(DEPO),
        sayfa = await (await fetch('index.html', { cache: 'reload' })).text(),
        dosyalar = [...sayfa.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="(?!https?:|data:)([^"]+)"/g)].map((e) => e[1]);
      await depo.addAll(['./', 'index.html', ...new Set(dosyalar)]);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (v) => v.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (v) => {
  const i = v.request;
  if (i.method != 'GET' || new URL(i.url).origin != location.origin || i.headers.has('range')) return;
  v.respondWith(
    (async () => {
      const depo = await caches.open(DEPO);
      try {
        const y = await fetch(i);
        if (y.status == 200) v.waitUntil(depo.put(i, y.clone()));
        return y;
      } catch (hata) {
        const eski = await depo.match(i, { ignoreSearch: i.mode == 'navigate' });
        if (eski) return eski;
        throw hata;
      }
    })(),
  );
});
