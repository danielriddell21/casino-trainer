// The shop: buying, undo, trying on, unlock rules, career mode staying secret, and every size fitting. Run: node --test tests/shop.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {now, offSeason} from './season.mjs';
import pw from './pw.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = http.createServer((q, r) => {
  const f = {'/': 'index.html', '/career.js': 'career.js', '/rules.js': 'rules.js'}[q.url];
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
  await offSeason(p);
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
    assert.equal(await p.textContent('#shpot'), '£440', 'the pot in the header follows');
    assert.equal(await p.evaluate(() => { const id = SHOPI.cel.it.find(x => x[2])[0]; SHOP.own['cel.' + id] = 1; let n = 0; const c = celebrate; celebrate = () => { n++; }; shPick('cel.' + id); celebrate = c; return [n, SHOP.eq.cel].join(); }), '1,none', 'a win effect you own is shown, not worn');
    await p.click('#shx');
    assert.ok(await p.evaluate(() => $('shop').hidden && PSC.y >= 1), 'back to the table');
    await done();
  });

  test('its own page: the header and the bar rest under it, and ✕ goes back where you were', async () => {
    const {p, done} = await open();
    for (const [g, v] of [['rl', 'prac'], ['bj', 'hist'], ['rl', 'play']]) {
      await p.evaluate(([g, v]) => { NAV.g = g; NAV.v = v; show(); }, [g, v]);
      await p.click('#wal'); await p.click('#psshop');
      assert.deepEqual(await p.evaluate(() => ['.wrap', '.nav', '#hang'].map(q => document.querySelector(q).inert)), [true, true, true]);
      if (v === 'hist') await p.keyboard.press('Escape'); else await p.click('#shx');
      assert.deepEqual(await p.evaluate(() => [$('shop').hidden, NAV.g, NAV.v, PSC.y >= 1, ...['.wrap', '.nav', '#hang'].map(q => document.querySelector(q).inert)]), [true, g, v, true, false, false, false]);
    }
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
    const {p, go, btn, done} = await open({ct_sale: {c: 'felt', id: 'blue', pct: 50, until: now() + 36e5}});
    await go();
    assert.equal(await btn(), 'Buy · £30');
    assert.ok(await p.locator('#shsale').isVisible());
    // the price shown stands even if the sale runs out before the tap
    await p.evaluate(() => localStorage.removeItem('ct_sale'));
    await p.click('[data-k=shbuy]');
    assert.equal((await state(p)).pot, 470);
    await done();
  });

  test('Clear view is free for everyone; designs and looks are tried on, then worn', async () => {
    const {p, go, pick, btn, done} = await open({ct_w: 1000, ct_bdg: ['First steps'], ct_day: {best: 3}});
    const css = (s, k, q) => p.evaluate(([s, k, q]) => getComputedStyle(document.querySelector(s), q)[k], [s, k, q]);
    const real = q => p.evaluate(q => getComputedStyle(document.querySelector(q)).getPropertyValue('--c'), q); // the look's own colour; the key itself shows it faded, as a square still to learn
    await go('look.clear');
    assert.match(await p.locator('#shinf').innerText(), /Colour-blind friendly/);
    assert.equal(await btn(), 'Use it');
    await p.click('[data-k=shuse]');
    assert.deepEqual(await p.evaluate(() => [WALLET, SHOP.eq.look]), [1000, 'clear']);
    assert.equal(await real('#cskey .aP'), '#1d5fa8');
    await pick('look.vintage');
    assert.equal(await btn(), 'Buy · £250');
    assert.equal(await css('#shstg .lkc .aS', 'backgroundColor'), 'rgb(168, 69, 47)', 'the window wears it');
    assert.equal(await real('#cskey .aS'), '#e57f3c', 'the real card does not');
    await go('art.suits');
    assert.ok(!await p.evaluate(() => document.body.classList.contains('artx')));
    assert.match(await css('#shstg .shm', 'maskImage', '::before'), /svg/);
    await p.click('[data-k=shbuy]');
    assert.match(await css('#psheet', 'maskImage', '::before'), /svg/);
    await p.click('[data-k=shundo]');
    assert.deepEqual(await p.evaluate(() => [WALLET, SHOP.eq.art, document.body.classList.contains('artx')]), [1000, 'plain', false]);
    await done();
  });

  test('a floor manager gets a window of their own, and stays a silhouette until met', async () => {
    for (const size of [[375, 560], [375, 667], [393, 737], [667, 375], [852, 393], [1180, 820]]) {
      const {p, go, done} = await open({ct_career: {on: true, got: [0, 1, 2, 3, 4, 5]}}, size);
      await go('fm.d');
      assert.match(await p.locator('#shstg .fmb').innerText(), /simple one/);
      await go('fm.j');
      assert.equal(await p.locator('#shstg .shdk').count(), 1);
      assert.equal(await p.locator('#shstg .rw').count(), 0);
      assert.match(await p.locator('#shstg .fmb').innerText(), /haven't met/);
      const bad = await p.evaluate(() => {
        const out = [], w = $('shstg').getBoundingClientRect();
        for (const [id] of SHOPI.fm.it) {
          if (!FMD[id][15]) out.push(id + ' has nothing to say');
          SHSEL = ['fm', id]; shWin();
          for (const e of $('shstg').querySelectorAll('.fmb,.rw,.rw span')) { const b = e.getBoundingClientRect(); if (b.top < w.top || b.bottom > w.bottom || b.right > w.right || e.scrollWidth > e.clientWidth + 1) out.push(id + ' spills'); }
        }
        return out;
      });
      assert.deepEqual(bad, [], size.join('x'));
      await done();
    }
  });

  test('coins in the shop are the ones from Practice, tinted by the coin style', async () => {
    const {p, done} = await open({ct_shop: {own: {'coin.silver': 1}, eq: {coin: 'silver'}}});
    const look = sel => p.evaluate(s => [...document.querySelectorAll(s)].map(e => [e.textContent, getComputedStyle(e, '::before').backgroundImage, getComputedStyle(e).filter]), sel);
    await p.evaluate(() => { ls('ct_coins', []); [.25, .5, 1, 2].forEach(a => addCoin(a)); });
    const table = await look('#s_bd .pcoin');
    assert.equal(table.length, 4);
    await p.evaluate(() => shOpen('coin.silver'));
    assert.deepEqual(await look('#shstg .pcoin'), table, 'same coins and tint as the table');
    assert.equal(new Set(table.map(c => c[1])).size, 3, 'bronze, silver and gold stay apart');
    for (const id of ['gold', 'rose', 'ancient', 'blackgold']) {
      await p.evaluate(k => shOpen(k), 'coin.' + id);
      const c = await look('#shstg .pcoin'), tile = await look(`#shbody [data-v="coin.${id}"] .pcoin`);
      assert.deepEqual(c.map(x => x[1]), table.map(x => x[1]), id + ' keeps each coin its colour');
      assert.notEqual(c[0][2], table[0][2], id + ' has its own tint');
      assert.equal(tile[0][2], c[0][2], id + ' tile matches the window');
    }
    assert.deepEqual(await look('#s_bd .pcoin'), table, 'trying on leaves the table alone');
    await done();
  });
  test('every ball shows on every wheel, in any pocket', async () => {
    const {p, done} = await open();
    const bad = await p.evaluate(() => {
      const out = [], rgb = h => { h = h.length < 6 ? h.slice(1, 4).replace(/./g, '$&$&') : h.slice(1, 7); return [0, 2, 4].map(i => Number.parseInt(h.slice(i, i + 2), 16)); };
      const lum = h => rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
      const con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
      for (const [w] of SHOPI.wheel.it) {
        SHOP.eq.wheel = w; shopApply();
        const seen = [...new Set([...$('wheel').querySelectorAll('path')].slice(0, 37).map(e => e.getAttribute('fill')))];
        if (seen.length !== 3) out.push(w + ' pockets');
        for (const [b] of SHOPI.ball.it) for (const c of [...seen, WHL[w][0], WHL[w][1]]) {
          const best = Math.max(con(BLS[b][1], c), con(BLS[b][3], c));
          if (best < 3) out.push(`${b} on ${w} ${c}: ${best.toFixed(1)}`);
        }
      }
      return out;
    });
    assert.deepEqual(bad, []);
    await done();
  });

  test('every strategy card look stays readable', async () => {
    const {p, done} = await open();
    const bad = await p.evaluate(() => {
      const cv = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
      const out = [], rgb = c => { cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; }, lum = c => rgb(c).slice(0, 3).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
      const con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
      for (const [id] of SHOPI.look.it) {
        SHOP.eq.look = id; shopApply(); CSC.open(); csRender(true);
        for (const s of ['#cskey .aH', '#cskey .aS', '#cskey .aD', '#cskey .aP', '#chsec button.on', '#csmode .on']) {
          const e = document.querySelector(s), c = getComputedStyle(e), b = s === '#csmode .on' ? getComputedStyle(e.parentNode, '::before').backgroundColor : c.backgroundColor;
          if (con(c.color, b) < 4.5) out.push(`${id} ${s} ${con(c.color, b).toFixed(1)}`);
        }
      }
      return out;
    });
    assert.deepEqual(bad, []);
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
      const out = [], box = e => e.getBoundingClientRect(), top = box($('shhd')), page = box($('shop')), hit = document.elementFromPoint(w / 2, h - 4);
      if (document.documentElement.scrollWidth > w) out.push('page scrolls sideways');
      if (page.top > 0 || page.left > 0 || page.right < w - 1 || page.bottom < h - 1 || !hit.closest('#shop')) out.push('not a full page');
      Object.keys(SHOPI).forEach(c => SHOPI[c].it.forEach(x => {
        SHSEL = [c, x[0]]; SHF = shGrp(c); shAll();
        const i = box($('shinf')), b = box($('shinf').querySelector('button')), v = box($('shwin'));
        for (const e of $('shinf').querySelectorAll('b,small')) if (box(e).bottom > i.bottom + 1 || box(e).top < i.top - 1 || box(e).right > b.left) out.push(`${c}.${x[0]}: "${e.textContent}" spills`);
        if (b.right > w || b.bottom > h || v.top < top.bottom - 1 || v.bottom > i.top + 1) out.push(`${c}.${x[0]}: window or button out of place`);
      }));
      return out;
    }, size);
    assert.deepEqual(bad, []);
    await done();
  });
});
