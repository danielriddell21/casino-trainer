// Network first so updates arrive straight away; cache is the offline fallback.
const CACHE = 'casino-trainer-v18';
const CSS = ['base', 'header', 'coins', 'blackjack', 'strategy-card', 'practice', 'popups', 'events', 'history', 'welcome', 'shop', 'looks', 'roulette', 'tables', 'nav', 'sheets', 'player-card', 'settings', 'landscape'].map(n => `css/${n}.css`);
const JS = ['core', 'sound', 'swipes', 'shop', 'floor-managers', 'daily', 'welcome', 'events', 'practice', 'blackjack', 'roulette', 'history', 'player-card', 'settings', 'nav', 'start', 'career', 'music', 'christmas', 'friends'].map(n => `js/${n}.js`);
const FILES = ['./', 'index.html', 'rules.js', ...CSS, ...JS, 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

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
  // Everything skips the HTTP cache (GitHub Pages sends max-age=600), so a Home Screen launch gets a release at once and the page never runs with an older rules.js.
  // ?n= links are one page: cache it once, without the query.
  const nav = e.request.mode === 'navigate';
  const key = nav ? new URL('./', location.href).href : e.request;
  e.respondWith(netFirst(e, key, nav));
});

async function stash(key, r) {
  const c = await caches.open(CACHE);
  await c.put(key, r);
}

async function netFirst(e, key, nav) {
  try {
    const r = await fetch(e.request, { cache: 'no-cache' });
    if (r.ok && r.type === 'basic') e.waitUntil(stash(key, r.clone()));
    return r;
  } catch {
    return (await caches.match(key, { ignoreSearch: nav })) || caches.match('index.html');
  }
}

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
