// The shop: buying, undo, trying on, unlock rules, career mode staying secret, and every size fitting. Run: node --test tests/shop.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = http.createServer((q, r) => {
  const f = {'/': 'index.html', '/career.js': 'career.js'}[q.url];
  if (!f) { r.writeHead(404).end(); return; }
  r.writeHead(200, {'content-type': (f.endsWith('js') ? 'text/javascript' : 'text/html') + ';charset=utf-8'}).end(fs.readFileSync(path.join(root, f)));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const browser = await pw.chromium.launch();
test.after(async () => { await browser.close(); server.close(); server.closeAllConnections(); });

// First steps badge: Ocean blue (£60) can be bought; Royal purple is still locked
const STORE = {ct_noask: 1, ct_intro: 1, ct_pnask: 1, ct_shmig: 1, ct_w: 500, ct_bdg: ['First steps'], ct_set: {anim: 'off'}};
async function open(store = {}, size = [393, 737]) {
  const ctx = await browser.newContext({viewport: {width: size[0], height: size[1]}, hasTouch: true, reducedMotion: 'reduce'});
  const p = await ctx.newPage(), errs = [];
  p.setDefaultTimeout(5000);
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(s => {
    if (localStorage.getItem('seeded')) { localStorage.setItem('ct_noask', '1'); return; }
    localStorage.setItem('seeded', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v));
  }, {...STORE, ...store});
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  if (store.ct_career) await p.waitForFunction(() => window.Career);
  await p.waitForTimeout(900);
  const go = k => p.evaluate(k => shOpen(k), k);
  const pick = k => p.locator(`#shbody [data-v="${k}"]`).first().click();
  const btn = () => p.locator('#shinf button').innerText();
  const done = async () => { assert.deepEqual(errs, []); await ctx.close(); };
  return {p, go, pick, btn, done};
}
const state = p => p.evaluate(() => ({pot: WALLET, on: SHOP.eq.felt, own: !!SHOP.own['felt.blue'], saved: JSON.parse(localStorage.getItem('ct_shop'))}));

test.describe('shop', {concurrency: 4}, () => {
  test('trying on changes nothing; buy, undo and use do', async () => {
    const {p, pick, btn, done} = await open();
    await p.click('#wal'); await p.click('#psshop');
    await p.click('#shtab [data-v=table]');
    await pick('felt.blue');
    assert.equal(await btn(), 'Buy · £60');
    const felt = s => p.evaluate(s => getComputedStyle(document.querySelector(s)).backgroundImage, s);
    assert.match(await felt('#shstg .tbl'), /rgb\(30, 78, 140\)/, 'the window wears it');
    assert.match(await felt('#tbl'), /rgb\(30, 109, 72\)/, 'the real table does not');
    assert.equal((await state(p)).on, 'green');
    await p.click('[data-k=shbuy]');
    let s = await state(p);
    assert.deepEqual([s.pot, s.on, s.own, s.saved.eq.felt], [440, 'blue', true, 'blue']);
    assert.match(await felt('#shbody [data-v="felt.green"] .tbl'), /rgb\(30, 109, 72\)/, 'other tiles keep their own colour');
    await p.click('[data-k=shundo]');
    s = await state(p);
    assert.deepEqual([s.pot, s.on, s.own, s.saved.eq.felt], [500, 'green', false, 'green']);
    await p.click('[data-k=shbuy]');
    await pick('felt.green');
    assert.equal(await btn(), 'Use it');
    await p.click('[data-k=shuse]');
    s = await state(p);
    assert.deepEqual([s.pot, s.on, s.own], [440, 'green', true]);
    await p.click('#shback');
    assert.ok(await p.evaluate(() => $('shop').hidden && PSC.y >= 1), 'back to the table');
    await done();
  });

  test('locked and unaffordable items cannot be bought', async () => {
    const {p, go, pick, done} = await open({ct_w: 20});
    await go('felt.purple');
    assert.ok(await p.locator('#shinf button').isDisabled());
    await p.evaluate(() => shBuy());
    await pick('felt.blue');
    await p.evaluate(() => shBuy());
    assert.deepEqual(await p.evaluate(() => [WALLET, Object.keys(SHOP.own).length]), [20, 0]);
    await p.click('[data-k=shearn]');
    assert.ok(await p.evaluate(() => $('shop').hidden && NAV.v === 'prac'), 'goes to Practice');
    await done();
  });

  test('the flash sale opens in the window at its price', async () => {
    const {p, go, btn, done} = await open({ct_sale: {c: 'felt', id: 'blue', pct: 50, until: Date.now() + 36e5}});
    await go();
    assert.equal(await btn(), 'Buy · £30');
    assert.ok(await p.locator('#shsale').isVisible());
    // the price shown stands even if the sale runs out before the tap
    await p.evaluate(() => localStorage.removeItem('ct_sale'));
    await p.click('[data-k=shbuy]');
    assert.equal((await state(p)).pot, 470);
    await done();
  });

  test('the bar and the game switch leave the shop', async () => {
    const {p, go, done} = await open();
    for (const f of [() => pgGo(0), () => pgGo(2), () => gameGo('rl')]) {
      await go(); await p.evaluate(f);
      assert.ok(await p.evaluate(() => $('shop').hidden));
    }
    await done();
  });

  test('career mode stays secret until something is won there', async () => {
    const text = p => p.evaluate(() => ['all', ...SHG.map(g => g[0])].map(f => { SHF = f; shAll(); return $('shop').innerText + $('shop').innerHTML; }).join(' '));
    const secret = /career|blackpool|manchester|kit\b|sonny|pier/i;
    let t = await open(); await t.go();
    assert.doesNotMatch(await text(t.p), secret, 'never invited');
    await t.done();
    t = await open({ct_career: {on: true, got: []}}); await t.go();
    assert.doesNotMatch(await text(t.p), secret, 'nothing won yet');
    await t.done();
    t = await open({ct_career: {on: true, got: [0]}}); await t.go();
    const s = await text(t.p);
    assert.match(s, /Won in career mode/); assert.match(s, /From Blackpool/);
    assert.doesNotMatch(s, /manchester|sonny|las vegas/i, 'later places stay hidden');
    await t.go('cb.kit');
    assert.match(await t.p.evaluate(() => getComputedStyle(document.querySelector('#shstg .card.back')).backgroundImage), /gradient/);
    await t.p.click('[data-k=shuse]');
    assert.equal(await t.p.evaluate(() => document.body.dataset.scb), 'kit');
    await t.done();
  });

  for (const size of [[375, 560], [375, 667], [393, 737], [430, 932], [667, 375], [852, 393], [1180, 820], [1920, 1080]]) test(`fits ${size.join('x')}`, async () => {
    const {p, go, done} = await open({}, size);
    await go();
    const bad = await p.evaluate(([w, h]) => {
      const out = [], box = e => e.getBoundingClientRect(), nav = box(document.querySelector('.nav')), top = box(document.querySelector('.top'));
      if (document.documentElement.scrollWidth > w) out.push('page scrolls sideways');
      Object.keys(SHOPI).forEach(c => SHOPI[c].it.forEach(x => {
        SHSEL = [c, x[0]]; SHF = shGrp(c); shAll();
        const i = box($('shinf')), b = box($('shinf').querySelector('button')), v = box($('shwin'));
        for (const e of $('shinf').querySelectorAll('b,small')) if (box(e).bottom > i.bottom + 1 || box(e).top < i.top - 1 || box(e).right > b.left) out.push(`${c}.${x[0]}: "${e.textContent}" spills`);
        if (b.right > w || b.bottom > h || v.top < top.bottom - 1 || v.bottom > i.top + 1) out.push(`${c}.${x[0]}: window or button out of place`);
        if (h > w && box($('shop')).bottom > nav.top + 1) out.push('covers the bar');
      }));
      return out;
    }, size);
    assert.deepEqual(bad, []);
    await done();
  });
});
