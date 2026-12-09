const CACHE_VERSION = 'siyer-takvim-v4';
const APP_SHELL = ['/', '/offline.html', '/manifest.webmanifest', '/siyer-takvim-icon-192.png', '/siyer-takvim-icon-512.png', '/siyer-takvim-logo.svg', '/intro-loader.webm'];

self.addEventListener('install', event => {
  event.waitUntil(Promise.all([
    caches.open(CACHE_VERSION).then(cache => Promise.allSettled(APP_SHELL.map(url => cache.add(url)))),
    self.skipWaiting(),
  ]));
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_VERSION).map(key => caches.delete(key)))),
    self.clients.claim(),
  ]));
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') || request.headers.has('rsc')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) caches.open(CACHE_VERSION).then(cache => cache.put('/', response.clone()));
      return response;
    }).catch(async () => (await caches.match('/')) || caches.match('/offline.html')));
    return;
  }
  const cacheable = url.pathname.startsWith('/_next/static/') ||
    /\.(?:css|js|png|jpg|jpeg|svg|webp|webm|woff2?)$/i.test(url.pathname) ||
    url.pathname === '/manifest.webmanifest';
  if (!cacheable) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) caches.open(CACHE_VERSION).then(cache => cache.put(request, response.clone()));
    return response;
  })));
});

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data?.json() ?? {}; } catch { /* Use the default notification. */ }
  event.waitUntil(self.registration.showNotification(
    typeof data.title === 'string' ? data.title : 'Siyer Takvim',
    {
      body: typeof data.body === 'string' ? data.body : 'Bugünkü planına göz atabilirsin.',
      icon: '/siyer-takvim-icon-192.png',
      badge: '/siyer-takvim-icon-192.png',
      tag: 'siyer-takvim-reminder',
      data: { url: typeof data.url === 'string' ? data.url : '/' },
      timestamp: Date.now(),
      renotify: true,
    },
  ));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
    const existing = clients.find(client => new URL(client.url).origin === self.location.origin);
    return existing ? existing.focus() : self.clients.openWindow(event.notification.data?.url || '/');
  }));
});
