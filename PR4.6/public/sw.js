const CACHE_VERSION = 'v2';
const STATIC_CACHE = 'static-' + CACHE_VERSION;
const RUNTIME_CACHE = 'runtime-' + CACHE_VERSION;
const APP_SHELL = [
  '/',
  '/index.html',
  '/offline.html',
  '/styles.css',
  '/app.js',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

async function activate() {
  const keys = await caches.keys();
  for (const key of keys) {
    if (/^(static|runtime)-/.test(key) && key !== STATIC_CACHE && key !== RUNTIME_CACHE) {
      await caches.delete(key);
    }
  }
  await self.clients.claim();
}

self.addEventListener('activate', event => {
  event.waitUntil(activate());
});

async function loadAndCache(request, cacheName) {
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
  }
  return response;
}

function offlineData() {
  return Response.json({ offline: true, items: [] }, { status: 503 });
}

async function networkFirst(request) {
  try {
    return await loadAndCache(request, RUNTIME_CACHE);
  } catch {
    return await caches.match(request) || offlineData();
  }
}

async function cacheFirst(request) {
  return await caches.match(request) || loadAndCache(request, STATIC_CACHE);
}

async function navigate(request) {
  try {
    return await fetch(request);
  } catch {
    return await caches.match(request) || caches.match('/offline.html');
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(navigate(request));
  } else if (url.pathname === '/api/news') {
    event.respondWith(networkFirst(request));
  } else if (url.pathname === '/api/tips') {
    const update = loadAndCache(request, RUNTIME_CACHE).catch(offlineData);
    event.waitUntil(update);
    event.respondWith(caches.match(request).then(cached => cached || update));
  } else {
    event.respondWith(cacheFirst(request));
  }
});
