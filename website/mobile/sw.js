/* global self, caches, fetch */
const cacheName = 'lunlo-mobile-CACHE_ID';
const files = ['./index.html', './app.webmanifest', './icon.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('lunlo-mobile-') && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const scope = self.registration.scope;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const path = request.url === scope ? './index.html' : './' + request.url.slice(scope.length);
  if (!files.includes(path)) return;
  event.respondWith(caches.open(cacheName).then(async cache => await cache.match(path) || fetch(request)));
});
