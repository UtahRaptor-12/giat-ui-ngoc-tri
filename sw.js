/* Service Worker - Tiệm giặt ủi Ngọc Trí v9.0.1 (EduToolsVTS Auto-Loader + Dual PWA) */
const CACHE_NAME = 'ngoctri-pwa-v9.0.1';
const CORE_ASSETS = [
  './',
  './index.html',
  './portal.html',
  './manifest.json',
  './manifest-admin.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        CORE_ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'no-store' }))
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept live APIs, Service Worker script, version check, or cloud sync JSON
  if (
    url.hostname.includes('api.github.com') ||
    url.hostname.includes('raw.githubusercontent.com') ||
    url.hostname.includes('accounts.google.com') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('vietqr.io') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('firebasedatabase.app') ||
    url.pathname.endsWith('/sw.js') ||
    url.pathname === '/sw.js' ||
    url.pathname.endsWith('version.json') ||
    url.pathname.endsWith('shop-sync.json')
  ) {
    return;
  }

  // Strict no-store network-first for HTML & same-origin files
  if (req.mode === 'navigate' || url.origin === self.location.origin) {
    event.respondWith(
      fetch(new Request(req.url, { cache: 'no-store' }))
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            const isRootNav = req.mode === 'navigate' && (url.pathname === '/' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/'));
            const cloneRoot = isRootNav ? res.clone() : null;
            const cloneIdx = isRootNav ? res.clone() : null;
            event.waitUntil(
              caches.open(CACHE_NAME).then((c) => {
                const tasks = [c.put(req, clone)];
                if (cloneRoot) tasks.push(c.put('./', cloneRoot));
                if (cloneIdx) tasks.push(c.put('./index.html', cloneIdx));
                return Promise.all(tasks);
              }).catch(() => {})
            );
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true })).then((r) => r || caches.match('./index.html') || caches.match('./')))
    );
    return;
  }

  // Stale-while-revalidate for CDN scripts/fonts with event.waitUntil & offline Response safety
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            event.waitUntil(
              caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {})
            );
          }
          return res;
        })
        .catch(() => cached || new Response('', { status: 503, statusText: 'Offline' }));
      if (cached) {
        event.waitUntil(fetchPromise.catch(() => {}));
        return cached;
      }
      return fetchPromise;
    })
  );
});
