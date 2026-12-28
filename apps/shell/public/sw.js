// Keeps the app on the phone, so it opens without a connection and never runs with files from two versions.
// The page on the phone opens first, so opening never waits for the network. The newest one is fetched behind it, and is the next to open.
// Its styles and scripts have a fingerprint in their name, put there by the build, so a file the phone already has is never fetched again, and a
// changed one has a new name. The page lists all of them, the ones it only loads later included (tools/build.ts).
const CACHE = 'casino-trainer';
const EXTRAS = ['manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const HOME = new URL('./', location.href).href;
const NEWEST = new URL('newest.json', HOME).href;
const FILES = /assets\/[\w.-]+\.(?:js|css)/g;
const built = href => new URL(href).pathname.includes('/assets/');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(EXTRAS)).then(freshPage).then(page => keepPage(page)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.href === NEWEST) e.respondWith(newest().then(files => Response.json({ files })).catch(() => Response.error()));
  else if (e.request.mode === 'navigate') e.respondWith(openPage(e));
  else if (built(url.href)) e.respondWith(file(url.href));
  else e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.match(e.request)));
});

// Everything skips the HTTP cache: GitHub Pages lets it hold on to a file for 10 minutes. The page stays out of it altogether (no-store), or a request
// that hangs would hold up the next ones for the same address.
const freshPage = () => fetch('./', { cache: 'no-store' });
const filesOf = html => (html.match(FILES) || []).map(a => new URL(a, HOME).href);

// ?n= links are the same page
async function openPage(e) {
  const kept = await wholePage();
  if (!kept) return firstPage(e);
  const open = filesOf(await kept.clone().text());
  e.waitUntil(freshPage().then(page => keepPage(page, open)).catch(() => {}));
  return kept;
}

async function firstPage(e) {
  try {
    const page = await fetch(e.request, { cache: 'no-cache' });
    if (page.ok) e.waitUntil(keepPage(page.clone(), []).catch(() => {}));
    return page;
  } catch {
    return caches.match(HOME);
  }
}

// The kept page, if every file it asks for is still here. Otherwise the network has to give one
async function wholePage() {
  const c = await caches.open(CACHE);
  const page = await c.match(HOME);
  if (!page) return undefined;
  const here = new Set((await c.keys()).map(r => r.url));
  return filesOf(await page.clone().text()).every(f => here.has(f)) ? page : undefined;
}

// An app opened before v2.4.7 build 9 asks with a message
self.addEventListener('message', e => {
  if (e.origin === location.origin && e.data?.newest) e.waitUntil(newest().then(files => e.source.postMessage({ files })).catch(() => {}));
});

// An open app asks whether there is a newer version (update.svelte.ts). The answer comes once all of it is here, and names its files.
async function newest() {
  const page = await freshPage();
  const html = await page.clone().text();
  await keepPage(page);
  return html.match(FILES);
}

// The kept page is replaced only once every file it asks for is here, career mode and the season included. The files it no longer asks for go when a page
// opens, all but those of the page that is opening (open): an open app may still want one of its own, such as career mode.
async function keepPage(page, open) {
  if (!page.ok) throw new Error(`page ${page.status}`);
  const c = await caches.open(CACHE);
  const html = await page.clone().text();
  const wanted = new Set(filesOf(html));
  if (!wanted.size) throw new Error('not the app');
  await Promise.all([...wanted].map(async href => {
    await file(href);
    if (!await c.match(href)) throw new Error(`missing ${href}`);
  }));
  await c.put(HOME, page);
  if (!open) return;
  const using = new Set([...wanted, ...open]);
  const old = (await c.keys()).filter(r => (built(r.url) || new URL(r.url).searchParams.has('v')) && !using.has(r.url)); // ?v= is how files were kept before there was a build
  await Promise.all(old.map(r => c.delete(r)));
}

// The page and keepPage often want the same file at the same moment: it is fetched once. Only this cache counts: the worker from before v2.3 kept every file
// it saw in one of its own, and a file found there was never put here, so no newer worker could take over from it.
const coming = new Map();
async function file(href) {
  const kept = await (await caches.open(CACHE)).match(href);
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
