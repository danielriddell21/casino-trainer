// Network first so updates arrive straight away; cache is the offline fallback.
const CACHE = 'casino-trainer-v5';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request)
    .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

// Notifications sent from the push service. n says which screen a tap opens.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch { d = {}; }
  e.waitUntil(self.registration.showNotification(d.title || 'Casino Trainer', {
    body: d.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag: d.tag || 'casino-trainer',
    data: { n: typeof d.n === 'string' ? d.n : '' },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const n = e.notification.data?.n || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => 'focus' in x);
    if (!c) return self.clients.openWindow(n ? './?n=' + encodeURIComponent(n) : './');
    if (n) c.postMessage({ n });
    return c.focus();
  }));
});
