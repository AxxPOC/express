/* Axx Express service worker: network-first, cache fallback so the app shell opens offline. */
var CACHE = 'axx-express-v1';
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })).then(function () { return self.clients.claim(); });
  }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(function (r) {
      if (r && r.ok && (e.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/')) {
        var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); });
      }
      return r;
    }).catch(function () {
      return caches.match(e.request).then(function (hit) { return hit || caches.match('/'); });
    })
  );
});
