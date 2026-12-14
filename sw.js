/* Service Worker - Tiệm giặt ủi Ngọc Trí v8.8.10 (iPhone, iPad & Windows PWA — Bulletproof Auto-Update) */
const CACHE_NAME = 'ngoctri-pwa-v8.8.10';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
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

  // Never intercept live APIs, version check, or cloud sync JSON
  if (
    url.hostname.includes('api.github.com') ||
    url.hostname.includes('raw.githubusercontent.com') ||
    url.hostname.includes('accounts.google.com') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('vietqr.io') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('firebasedatabase.app') ||
    url.pathname.endsWith('version.json') ||
    url.pathname.endsWith('shop-sync.json')
  ) {
    return;
  }

  // Strict no-store network-first for HTML & same-origin files so iPhone/iPad Home Screen App ALWAYS gets newest version
  if (req.mode === 'navigate' || url.origin === self.location.origin) {
    event.respondWith(
      fetch(new Request(req.url, { cache: 'no-store' }))
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            const isRootNav = req.mode === 'navigate' && (url.pathname === '/' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/'));
            const cloneRoot = isRootNav ? res.clone() : null;
            const cloneIdx = isRootNav ? res.clone() : null;
            caches.open(CACHE_NAME).then((c) => {
              const tasks = [c.put(req, clone)];
              if (cloneRoot) tasks.push(c.put('./', cloneRoot));
              if (cloneIdx) tasks.push(c.put('./index.html', cloneIdx));
              return Promise.all(tasks);
            }).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true })).then((r) => r || caches.match('./index.html') || caches.match('./')))
    );
    return;
  }

  // Stale-while-revalidate for CDN scripts/fonts
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
