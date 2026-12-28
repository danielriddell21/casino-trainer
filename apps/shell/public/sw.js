// Keeps the app on the phone, so it opens without a connection and never runs with files from two versions.
// The page comes from the network first, so an update arrives straight away. Its styles and scripts have a fingerprint in their name, put there
// by the build, so a file the phone already has is never fetched again, and a changed one has a new name. The page lists all of them, the ones
// it only loads later included (tools/offline.ts).
const CACHE = 'casino-trainer';
const EXTRAS = ['manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const HOME = new URL('./', location.href).href;
const FILES = /assets\/[\w.-]+\.(?:js|css)/g;
const built = href => new URL(href).pathname.includes('/assets/');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(EXTRAS)).then(() => fetch(HOME, { cache: 'no-cache' })).then(keepPage).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.respondWith(openPage(e));
  else if (built(url.href)) e.respondWith(file(url.href));
  else e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.match(e.request)));
});

// ?n= links are the same page. Everything skips the HTTP cache: GitHub Pages lets it hold on to a file for 10 minutes.
async function openPage(e) {
  try {
    const page = await fetch(e.request, { cache: 'no-cache' });
    if (page.ok) e.waitUntil(keepPage(page.clone(), true).catch(() => {}));
    return page;
  } catch {
    return caches.match(HOME);
  }
}

// An open app asks whether there is a newer version (update.svelte.ts). The answer comes once all of it is here, and names its files.
self.addEventListener('message', e => {
  if (e.data?.newest) e.waitUntil(newest(e.source).catch(() => {}));
});

async function newest(app) {
  const page = await fetch(HOME, { cache: 'no-cache' });
  const html = await page.clone().text();
  await keepPage(page);
  app.postMessage({ files: html.match(FILES) });
}

// The kept page is replaced only once every file it asks for is here, career mode and the season included. The files it no longer asks for go when a page
// opens (tidy): until then an open app may still want one of its own, such as career mode.
async function keepPage(page, tidy) {
  if (!page.ok) throw new Error(`page ${page.status}`);
  const c = await caches.open(CACHE);
  const html = await page.clone().text();
  const wanted = new Set((html.match(FILES) || []).map(a => new URL(a, HOME).href));
  await Promise.all([...wanted].map(async href => {
    await file(href);
    if (!await c.match(href)) throw new Error(`missing ${href}`);
  }));
  await c.put(HOME, page);
  if (!tidy) return;
  const old = (await c.keys()).filter(r => (built(r.url) || new URL(r.url).searchParams.has('v')) && !wanted.has(r.url)); // ?v= is how files were kept before there was a build
  await Promise.all(old.map(r => c.delete(r)));
}

// The page and keepPage often want the same file at the same moment: it is fetched once.
const coming = new Map();
async function file(href) {
  const kept = await caches.match(href);
  if (kept) return kept;
  if (!coming.has(href)) coming.set(href, fetchFile(href).finally(() => coming.delete(href)));
  return (await coming.get(href)).clone();
}

async function fetchFile(href) {
  const r = await fetch(href, { cache: 'no-cache' });
  if (r.ok) await (await caches.open(CACHE)).put(href, r.clone());
  return r;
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
