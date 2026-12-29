const CACHE_VERSION = 'siyer-takvim-v5';
const PUSH_CACHE = 'siyer-push';
const APP_SHELL = ['/', '/offline.html', '/siyer-takvim-icon-192.png', '/siyer-takvim-icon-512.png', '/siyer-takvim-logo.svg', '/intro-loader.webm'];

self.addEventListener('install', event => {
  event.waitUntil(Promise.all([
    caches.open(CACHE_VERSION).then(cache => Promise.allSettled(APP_SHELL.map(url => cache.add(url)))),
    self.skipWaiting(),
  ]));
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_VERSION && key !== PUSH_CACHE).map(key => caches.delete(key)))),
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
      // Yalnızca ana sayfa saklanır; yoksa /gizlilik çevrimdışıyken uygulamanın yerine açılır.
      if (response.ok && url.pathname === '/') caches.open(CACHE_VERSION).then(cache => cache.put('/', response.clone()));
      return response;
    }).catch(async () => (await caches.match('/')) || caches.match('/offline.html')));
    return;
  }
  const cacheable = url.pathname.startsWith('/_next/static/') ||
    /\.(?:css|js|png|jpg|jpeg|svg|webp|webm|woff2?)$/i.test(url.pathname);
  if (!cacheable) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) caches.open(CACHE_VERSION).then(cache => cache.put(request, response.clone()));
    return response;
  })));
});

// Sayıları uygulama yazar (lib/app-badge.ts). Uygulama o gün hiç açılmadıysa da simge güncellenir.
async function updateBadge() {
  if (!('setAppBadge' in navigator)) return;
  try {
    const counts = await (await (await caches.open(PUSH_CACHE)).match('/__badge'))?.json();
    if (!counts) return;
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
    await navigator.setAppBadge(counts[today] ?? 0);
  } catch { /* Bildirim yine de gösterilir. */ }
}

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data?.json() ?? {}; } catch { /* Use the default notification. */ }
  event.waitUntil(updateBadge());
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

// Tarayıcı push adresini arka planda yenileyebilir. Sunucuya yeni adres
// bildirilmezse uygulama tekrar açılana kadar hatırlatma gelmez.
self.addEventListener('pushsubscriptionchange', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(PUSH_CACHE);
    const saved = await (await cache.match('/__push'))?.json();
    if (!saved) return;
    const key = Uint8Array.from(atob(saved.publicKey.replace(/-/g, '+').replace(/_/g, '/')), character => character.charCodeAt(0));
    const subscription = await self.registration.pushManager.getSubscription() ??
      await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const response = await fetch('/api/push-subscription/renew', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldEndpoint: saved.endpoint, subscription: subscription.toJSON() }),
    });
    if (response.ok) await cache.put('/__push', Response.json({ endpoint: subscription.endpoint, publicKey: saved.publicKey }));
  })());
});
