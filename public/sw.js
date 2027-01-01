const CACHE_NAME = 'nmiti-offline-v0.9.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './app.js',
  './index.js',
  './modules/profile-diff.js',
  './modules/verification-lab.js',
  './modules/tithi-planner.js',
  './modules/eclipse-map.js',
  './modules/saait-card.js',
  './modules/custom-days.js',
  './modules/bhittepatro-print.js',
  './manifest.webmanifest',
  './icon.svg',
  './pwa-192x192.png',
  './pwa-512x512.png',
  './pwa-maskable-512x512.png',
  './apple-touch-icon.png',
];

function resolveScopedUrl(relPath) {
  const base = self.registration && self.registration.scope ? self.registration.scope : self.location.origin + '/';
  return new URL(relPath, base).href;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          CORE_ASSETS.map((asset) => {
            const url = resolveScopedUrl(asset);
            return fetch(url, { cache: 'reload' }).then((res) => {
              if (res && res.ok) {
                return cache.put(url, res);
              }
              return undefined;
            });
          })
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([CACHE_NAME]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never serve stale cached TypeScript/HMR modules during Vite dev server runs
  if (
    url.pathname.includes('/src/') ||
    url.pathname.includes('/@vite/') ||
    url.pathname.includes('/@fs/') ||
    url.pathname.includes('/node_modules/') ||
    url.pathname.endsWith('.ts')
  ) {
    return;
  }

  const isNavigation =
    req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');

  // Network-first for HTML navigations so online users get fresh shells immediately
  if (isNavigation) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req)
            .then((cached) => cached || caches.match(resolveScopedUrl('./index.html')))
        )
    );
    return;
  }

  // Stale-while-revalidate for JS, icons, manifest, and static assets.
  // Never fall back to index.html for non-HTML requests to avoid MIME errors.
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached || new Response('Offline', { status: 503, statusText: 'Offline' }));

      return cached || networkFetch;
    })
  );
});
