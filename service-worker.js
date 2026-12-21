// Offline support. CACHE and ASSETS are rewritten by build.py: the cache name changes whenever any file
// changes, so installed copies drop the old cache.
const CACHE = 'espanol-fcca33c63432';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './data/content.js',
  './js/core.js',
  './js/main.js',
  './js/pages/grammar.js',
  './js/pages/preps.js',
  './js/pages/saved.js',
  './js/pages/sentences.js',
  './js/pages/verbs.js',
  './js/pages/vocab.js',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Network first, cache as fallback: online users always get the latest version, offline still works.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.ok && new URL(event.request.url).origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
