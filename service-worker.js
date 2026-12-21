const CACHE='espanol-v5-verb-tables';
const ASSETS=['./','./index.html','./styles.css','./data.js','./conjugations.js','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-180.png','./apple-touch-icon.png','./app-home-photo-original.webp'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request))));
