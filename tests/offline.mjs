// Opening without a connection, and never running files from two versions, through the real sw.js. Run: node --test tests/offline.mjs
import test, {after, before} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createHash} from 'node:crypto';
import pw from './pw.mjs';
import {page as app} from './serve.mjs';
import {offSeason} from './season.mjs';

// The app as a server that can lose its connection (`down`), or change or break one file (`other`, by path)
let down = false, other = {}, asked = [];
const server = http.createServer(async (q, r) => {
  if (down) { q.socket.destroy(); return; }
  const {pathname} = new URL(q.url, 'https://x');
  asked.push(pathname);
  const real = await fetch(new URL('.' + q.url, app)), body = other[pathname];
  r.writeHead(body === null ? 404 : real.status, {'content-type': real.headers.get('content-type')}).end(body ?? Buffer.from(await real.arrayBuffer()));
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
const text = async f => (await fetch(app + f)).text();
const stamp = s => createHash('sha256').update(s).digest('hex').slice(0, 10);

test('opens without a connection, with the files that load later', async () => {
  down = true;
  await p.reload();
  assert.equal(await works(), 'fixed');
  await p.goto(home + '?n=shop');
  assert.equal(await works(), 'fixed', 'from a notification too');
  for (const f of ['career', 'music', 'christmas', 'friends']) {
    assert.equal(await p.evaluate(async f => (await fetch(fileAddress(`js/${f}.js`))).ok, f), true, f);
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
  const shop = await text('js/shop.js') + '\nvar NEWER = true;\n', was = await files();
  const index = (await text('')).replace(/js\/shop\.js\?v=\w+/, `js/shop.js?v=${stamp(shop)}`).replace(/js\/career\.js\?v=\w+/, 'js/career.js?v=0123456789');
  other = {'/': index, '/js/shop.js': shop, '/js/career.js': null};
  await p.reload();
  assert.equal(await p.evaluate(() => window.NEWER), true);
  await p.waitForTimeout(500);
  assert.deepEqual(was.filter(f => !f.includes('shop')), (await files()).filter(f => !f.includes('shop')), 'career mode is missing, so nothing old has gone');
  down = true;
  await p.reload();
  assert.equal(await p.evaluate(() => window.NEWER), undefined, 'without a connection it is still the whole old version');
  assert.equal(await works(), 'fixed');
  down = false;
  other = {'/': index.replace(/js\/career\.js\?v=\w+/, was.find(f => f.includes('career')).slice(1)), '/js/shop.js': shop};
  await p.reload();
  await p.waitForFunction(async () => (await (await caches.open('casino-trainer')).keys()).filter(r => r.url.includes('/shop.js')).length === 1);
  down = true;
  await p.reload();
  assert.equal(await p.evaluate(() => window.NEWER), true);
  down = false;
});

test('a server that still hands out the old file is not believed', async () => {
  const shop = await text('js/shop.js'), address = `js/shop.js?v=${stamp(shop + ' ')}`;
  other = {'/': (await text('')).replace(/js\/shop\.js\?v=\w+/, address)};
  await p.reload();
  assert.equal(await works(), 'fixed', 'it still runs');
  await p.waitForTimeout(300);
  assert.ok(!(await files()).includes('/' + address), 'but is not kept');
});
