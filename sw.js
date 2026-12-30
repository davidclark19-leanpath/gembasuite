// Gemba Suite service worker. Bump RELEASE on every deployment.
const RELEASE = '2026-12-30-1';
const CACHE = 'gemba-' + RELEASE;
const PAGES = ['/', '/vsm/', '/a3/', '/rca/', '/spc/', '/standardwork/'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(PAGES.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('gemba-') && k !== CACHE)
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.mode !== 'navigate' || url.origin !== location.origin) return;
  const page = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
  if (!PAGES.includes(page)) return;
  e.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(page);
    const live = fetch(e.request);
    if (!saved) return live;
    live.catch(() => {});
    const slow = new Promise(r => setTimeout(() => r(saved), 3000));
    return Promise.race([live.then(r => r.status >= 500 ? saved : r), slow]).catch(() => saved);
  })());
});
