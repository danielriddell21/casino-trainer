// Opening without a connection, and never running files from two versions, through the real sw.js. Run: node --test tests/offline.mjs
import test, {after, before} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import pw from './pw.mjs';
import {chunk, page as app} from './serve.mjs';
import {offSeason} from './season.mjs';

// The app as a server that can lose its connection (`down`), or change or break one file (`other`, by path)
let down = false, other = {}, asked = [];
const server = http.createServer(async (q, r) => {
  if (down) { q.socket.destroy(); return; }
  const {pathname} = new URL(q.url, 'https://x');
  asked.push(pathname);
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

test('a new version is used at once, and kept only when all of it has arrived', async () => {
  const page = await text(''), main = /assets\/base-style-[\w-]+\.css/.exec(page)[0], next = main.replace('style-', 'style-New'), was = await files(), career = chunk('career');
  const index = page.replaceAll(main, next).replaceAll(career, 'assets/career-missing.js');
  other = {'/': index, ['/' + next]: await text(main) + ':root{--newer:1}', '/assets/career-missing.js': null};
  await p.reload();
  assert.equal(await newer(), '1');
  await p.waitForTimeout(500);
  const kept = new Set(await files());
  assert.deepEqual(was.filter(f => !kept.has(f)), [], 'career mode is missing, so nothing old has gone');
  down = true;
  await p.reload();
  assert.equal(await newer(), '', 'without a connection it is still the whole old version');
  assert.equal(await works(), 'fixed');
  down = false;
  other['/'] = index.replaceAll('assets/career-missing.js', career);
  await p.reload();
  await p.waitForFunction(async () => (await (await caches.open('casino-trainer')).keys()).filter(r => r.url.includes('/index-') && r.url.endsWith('.css')).length === 1);
  down = true;
  await p.reload();
  assert.equal(await newer(), '1');
  down = false;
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
  await p.waitForFunction(async f => (await (await caches.open('casino-trainer')).keys()).some(r => r.url.endsWith(f)), chunk('music'));
  const page = await text(''), old = page.match(/assets\/base-style-[\w-]+\.css/)[0], next = old.replace('style-', 'style-Newer');
  const ask = () => p.evaluate(() => { window.told = null; navigator.serviceWorker.addEventListener('message', e => { window.told = e.data.files; }, {once: true}); navigator.serviceWorker.controller.postMessage({newest: true}); });
  other = {'/': page.replaceAll(old, next), ['/' + next]: null};
  await ask();
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => window.told), null, 'a file is missing, so it says nothing');
  assert.equal(await p.evaluate(() => update.ready), false);
  other['/' + next] = await text(old);
  await ask();
  await p.waitForFunction(() => window.told);
  assert.equal(await p.evaluate(() => update.ready), true);
  const kept = await files();
  assert.ok(kept.includes('/' + next) && kept.includes('/' + old), 'both are here while the old version is open');
  await p.reload();
  await p.waitForFunction(async f => !(await (await caches.open('casino-trainer')).keys()).some(r => r.url.endsWith(f)), old);
  assert.equal(await p.evaluate(() => update.ready), false);
});
