// Opening without a connection, and never running files from two versions, through the real sw.js. Run: node --test tests/offline.mjs
import test, {after, before} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import pw from './pw.mjs';
import {chunk, page as app} from './serve.mjs';
import {offSeason} from './season.mjs';

// The app as a server that can lose its connection (`down`), or change or break one file (`other`, by path), or be `slow` with the page (ms)
let down = false, slow = 0, other = {}, asked = [];
const server = http.createServer(async (q, r) => {
  if (down) { q.socket.destroy(); return; }
  const {pathname} = new URL(q.url, 'https://x');
  asked.push(pathname);
  if (slow && pathname === '/') await new Promise(ok => { setTimeout(ok, slow); });
  const real = await fetch(new URL('.' + q.url, app)), body = other[pathname];
  let status = body ? 200 : real.status;
  if (body === null) status = 404;
  r.writeHead(status, {'content-type': pathname.endsWith('.css') ? 'text/css' : real.headers.get('content-type')}).end(body ?? Buffer.from(await real.arrayBuffer()));
});
let b, p, home;
before(async () => {
  await new Promise(ok => { server.listen(0, '127.0.0.1', ok); });
  home = `http://127.0.0.1:${server.address().port}/`;
  b = await pw.chromium.launch();
  p = await (await b.newContext({viewport: {width: 393, height: 737}})).newPage();
  await offSeason(p);
  await p.goto(home);
  await p.evaluate(async () => { await caches.open('casino-trainer-v16'); await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
  await p.waitForFunction(() => navigator.serviceWorker.controller);
});
after(async () => { await b.close(); server.close(); server.closeAllConnections(); });

const files = () => p.evaluate(async () => (await (await caches.open('casino-trainer')).keys()).map(r => r.url.replace(location.origin, '')));
const works = () => p.evaluate(() => typeof show === 'function' && getComputedStyle(document.querySelector('.nav')).position);
// asks the page until it says yes: waitForFunction doesn't wait for an answer that comes later
const until = async (ask, arg) => { for (let i = 0; i < 100; i++) { if (await p.evaluate(ask, arg)) return;
  await p.waitForTimeout(50); } assert.fail(`never: ${ask}`); };
const newer = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--newer'));
const text = async f => (await fetch(app + f)).text();

test('opens without a connection, with the files that load later', async () => {
  down = true;
  await p.reload();
  assert.equal(await works(), 'fixed');
  await p.goto(home + '?n=shop');
  assert.equal(await works(), 'fixed', 'from a notification too');
  for (const f of ['career', 'music', 'christmas', 'friends']) {
    assert.equal(await p.evaluate(async f => (await fetch(f)).ok, chunk(f)), true, f);
  }
  down = false;
  assert.deepEqual(await p.evaluate(() => caches.keys()), ['casino-trainer'], 'what older versions kept is gone');
});

test('a file the phone has is not fetched again', async () => {
  asked = [];
  await p.reload();
  assert.deepEqual(asked.filter(f => /\.(js|css)$/.test(f) && f !== '/sw.js'), []);
});

test('it opens without waiting for the network', async () => {
  slow = 4000;
  const from = Date.now();
  await p.reload({waitUntil: 'commit'});
  await p.waitForFunction(() => document.querySelector('.nav'));
  const took = Date.now() - from;
  slow = 0;
  assert.ok(took < 3000, `${took} ms`);
});

test('a new version opens the next time, and only when all of it has arrived', async () => {
  const page = await text(''), main = /assets\/base-style-[\w-]+\.css/.exec(page)[0], next = main.replace('style-', 'style-New'), was = await files(), career = chunk('career');
  const index = page.replaceAll(main, next).replaceAll(career, 'assets/career-missing.js');
  other = {'/': index, ['/' + next]: await text(main) + ':root{--newer:1}', '/assets/career-missing.js': null};
  await p.reload();
  await p.waitForTimeout(500);
  const kept = new Set(await files());
  assert.deepEqual(was.filter(f => !kept.has(f)), [], 'career mode is missing, so nothing old has gone');
  await p.reload();
  assert.equal(await newer(), '', 'and it is still the whole old version');
  assert.equal(await works(), 'fixed');
  other['/'] = index.replaceAll('assets/career-missing.js', career);
  await p.reload();
  assert.equal(await newer(), '', 'the one on the phone opens first');
  await until(async f => (await (await (await caches.open('casino-trainer')).match('./')).text()).includes(f), next);
  assert.ok((await files()).includes('/' + main), 'the open page keeps its own files');
  down = true;
  await p.reload();
  assert.equal(await newer(), '1');
  down = false;
  await p.reload();
  await until(async f => !(await (await caches.open('casino-trainer')).keys()).some(r => r.url.endsWith(f)), main);
});

test('a kept page with a file gone is not opened: the network gives a whole one, and that is kept', async () => {
  other = {};
  const main = /assets\/base-style-[\w-]+\.css/.exec(await text(''))[0];
  await p.evaluate(async () => { const c = await caches.open('casino-trainer'); for (const r of await c.keys()) if (r.url.includes('style-New')) await c.delete(r); });
  await p.reload();
  assert.equal(await newer(), '');
  assert.equal(await works(), 'fixed');
  await until(async f => !!await (await caches.open('casino-trainer')).match(f), main);
});

test('a page that is not the app is never kept', async () => {
  other = {'/': '<h1>Sign in to the wifi</h1>'};
  await p.reload();
  await p.waitForTimeout(500);
  await p.reload();
  assert.equal(await works(), 'fixed');
  other = {};
});

test('a file that is missing for a moment is not kept', async () => {
  other = {'/': (await text('')).replaceAll(chunk('music'), 'assets/music-missing.js'), '/assets/music-missing.js': null};
  await p.reload();
  assert.equal(await works(), 'fixed', 'it still runs');
  await p.waitForTimeout(300);
  assert.ok(!(await files()).includes('/assets/music-missing.js'));
});

test('an open app hears of a new version once all of it is here, and keeps its own files until it is opened again', async () => {
  other = {};
  await p.reload();
  await until(async f => (await (await caches.open('casino-trainer')).keys()).some(r => r.url.endsWith(f)), chunk('music'));
  const page = await text(''), old = /assets\/base-style-[\w-]+\.css/.exec(page)[0], next = old.replace('style-', 'style-Newer');
  // as the app asks, and as an app from before v2.4.7 build 9 does
  const ask = () => p.evaluate(() => { globalThis.updateAsked = 0; globalThis.updateAnswered = 0; void updateAsk(0); });
  const askOld = () => p.evaluate(() => { window.told = null; navigator.serviceWorker.addEventListener('message', e => { window.told = e.data.files; }, {once: true}); navigator.serviceWorker.controller.postMessage({newest: true}); });
  other = {'/': page.replaceAll(old, next), ['/' + next]: null};
  await ask();
  await askOld();
  await p.waitForTimeout(500);
  assert.deepEqual(await p.evaluate(() => [window.told, updateAnswered, update.ready]), [null, 0, false], 'a file is missing, so it says nothing');
  other['/' + next] = await text(old);
  await ask();
  await p.waitForFunction(() => update.ready);
  await askOld();
  await p.waitForFunction(f => window.told?.includes(f), next);
  const kept = await files();
  assert.ok(kept.includes('/' + next) && kept.includes('/' + old), 'both are here while the old version is open');
  await p.reload();
  await until(async f => !(await (await caches.open('casino-trainer')).keys()).some(r => r.url.endsWith(f)), old);
  assert.equal(await p.evaluate(() => update.ready), false);
});

test('an app that asks while the connection is away asks again, and hears of the new version once it is back', async () => {
  const page = await text(''), old = /assets\/base-style-[\w-]+\.css/.exec(page)[0], next = old.replace('style-', 'style-Later');
  other = {'/': page.replaceAll(old, next), ['/' + next]: await text(old)};
  down = true;
  await p.evaluate(() => { globalThis.updateAsked = 0; globalThis.updateAnswered = 0; document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => update.ready), false);
  down = false;
  await p.evaluate(() => { globalThis.updateAsked -= ASK_AGAIN; updateAsk(ASK_REST); });
  await p.waitForFunction(() => update.ready);
  other = {};
});

test('the debug screen says what the worker, the phone and the site each have', async () => {
  other = {};
  await p.reload();
  await until(async f => (await (await (await caches.open('casino-trainer')).match('./')).text()).includes(f), /assets\/base-style-[\w-]+\.css/.exec(await text(''))[0]);
  await p.reload();
  await p.waitForFunction(() => navigator.serviceWorker.controller && typeof probeRun === 'function');
  await p.route('**/*.workers.dev/**', r => r.abort()); // our own servers aren't asked from a test
  await p.evaluate(() => { if (window.Friends) Friends.report = async () => [['Server', 'answers']]; });
  const report = () => p.evaluate(async () => { await probeRun(); return probeText(); });
  const same = await report();
  assert.match(same, /Updater \(active \/ waiting \/ installing\): activated \/ - \/ -/);
  assert.match(same, /Updater in charge: activated/);
  assert.match(same, /Updates: On the newest version/);
  assert.match(same, /Newest, from the updater: \d+ files, 0 new/);
  assert.match(same, /Page kept on the phone: \d+ files, 0 new/);
  const page = await text(''), old = /assets\/base-style-[\w-]+\.css/.exec(page)[0], next = old.replace('style-', 'style-Checked');
  other = {'/': page.replaceAll(old, next), ['/' + next]: await text(old)};
  assert.match(await report(), /Newest, from the updater: \d+ files, 1 new/);
  await p.evaluate(() => { update.ready = true; NAV.v = 'play'; });
  assert.match(await report(), /Updates: A new version is ready\n[^]*New version noticed: yes\n  Update message: /);
  other = {};
});

test('takes over from the worker of before v2.3, which kept the new files in a cache of its own', async () => {
  other = {};
  const phone = await (await b.newContext()).newPage();
  await offSeason(phone);
  await phone.goto(home);
  const took = await phone.evaluate(async () => {
    const old = await caches.open('casino-trainer-v16');
    await old.addAll([...new Set(document.head.innerHTML.match(/assets\/[\w.-]+\.(?:js|css)/g))]);
    await navigator.serviceWorker.register('sw.js');
    await Promise.race([navigator.serviceWorker.ready, new Promise(ok => { setTimeout(ok, 5000); })]);
    return [navigator.serviceWorker.controller?.state ?? (await navigator.serviceWorker.getRegistration())?.active?.state, !!await (await caches.open('casino-trainer')).match('./')];
  });
  assert.match(String(took[0]), /^activat/);
  assert.equal(took[1], true);
  await phone.context().close();
});
