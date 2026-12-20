const CACHE_NAME = 'quan-ly-chi-tieu-v3';
const urlsToCache = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json'
];

// Cài đặt Service Worker và cache các file
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

// Network-first keeps hashed Vite assets fresh while allowing previously loaded pages offline.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) {
    return;
  }

  const networkResponse = fetch(event.request);
  event.respondWith(
    networkResponse
      .catch(async () => {
        const cachedResponse = await caches.match(event.request)
          || (event.request.mode === 'navigate' ? await caches.match('./index.html') : undefined);
        if (!cachedResponse) {
          throw new Error(`No cached response is available for ${event.request.url}`);
        }
        return cachedResponse;
      })
  );
  event.waitUntil(
    networkResponse.then(
      response => response.ok
        ? caches.open(CACHE_NAME).then(cache => cache.put(event.request, response.clone()))
        : undefined,
      () => undefined
    ).catch(error => {
      console.error('Unable to update the offline cache.', error);
    })
  );
});

// Cập nhật Service Worker
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
