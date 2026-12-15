const cacheName = 'tracker-v1';
const files = ['/', '/index.html', '/styles.css', '/app.js', '/db.js', '/sync.js'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(cacheName)
      .then(cache => cache.addAll(files))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || !files.includes(url.pathname)) return;

  event.respondWith(
    caches.open(cacheName).then(async cache => {
      return await cache.match(url.pathname) || fetch(event.request);
    })
  );
});
