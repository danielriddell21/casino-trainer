// The pot in the header goes up as each flying chip or coin lands, and ends on the exact pot.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {offSeason} from './season.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const page = new URL('../index.html', import.meta.url).href;

test('the pot counter follows the chips and coins', async () => {
  const browser = await pw.chromium.launch();
  try {
    const p = await browser.newPage({viewport: {width: 393, height: 737}}), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await offSeason(p);
    await p.addInitScript(() => { localStorage.setItem('ct_noask', '1'); localStorage.setItem('ct_v2', '1'); localStorage.setItem('ct_intro', '1'); });
    await p.goto(page);
    await p.waitForTimeout(1000);
    // every painted change of the counter, with how many pieces were still flying
    await p.evaluate(() => {
      window.num = () => Number($('walv').textContent.replace(/[£,]/g, ''));
      window.watch = async go => {
        const from = num(), out = []; let last = from, most = 0;
        go();
        for (let i = 0, calm = 0; calm < 30 && i < 900; i++) {
          await new Promise(requestAnimationFrame);
          const up = document.querySelectorAll('.flyc,.flyk').length, v = num();
          most = Math.max(most, up);
          if (v !== last) { out.push([v, up]); last = v; }
          calm = most && !up ? calm + 1 : 0;
        }
        return {from, out, most, end: num(), pot: WALLET, fly: FLY};
      };
    });
    const check = (name, r) => {
      assert.ok(r.most > 0, `${name}: nothing flew`);
      assert.ok(r.out.length > 0, `${name}: the counter never moved`);
      assert.ok(r.out.every(([v, up], i) => v > (i ? r.out[i - 1][0] : r.from) && up < r.most), `${name}: moved before a landing ${JSON.stringify(r)}`);
      assert.equal(r.end, r.pot, `${name}: ends on the pot`);
      assert.equal(r.fly, 0, `${name}: nothing left in the air`);
    };
    const mine = got => p.evaluate(g => watch(() => { WALLET += g; saveW(); winSnd(g / 2, $('wal').parentNode.parentNode, g); }), got);
    const reset = () => p.evaluate(() => { WALLET = 200; saveW(); });
    for (const g of [2, 25, 37.5, 720]) { await reset(); check('chips £' + g, await mine(g)); }
    for (const a of [.25, 1.75, 5, 88.75, 430]) { await reset(); check('coins £' + a, await p.evaluate(a => watch(() => reward(a, '', document.querySelector('.nav'))), a)); }
    // coins land worth what they show
    await reset();
    const c = await p.evaluate(() => watch(() => reward(7.5, '', document.querySelector('.nav'))));
    assert.ok(c.out.every(([v]) => [5, 7, 7.5].includes(v - c.from)), JSON.stringify(c));
    // a real spin and a real hand: the bet's stake and winnings come up with the chips
    await p.evaluate(() => { fmCheck = shCheck = nudge = evPlay = tipAsk = () => {}; $('xmod').hidden = true; XQ = []; SET.level = 'clean'; SET.nbots = 0; SET.anim = 'fast'; applyAnim(); });
    const spin = await p.evaluate(() => { NAV.g = 'rl'; NAV.v = 'play'; show(); WALLET = 205; saveW(); const old = rnd; rnd = () => 17; RB = {n17: 5}; spinR(); const r = watch(() => {}); return r.then(x => { rnd = old; return x; }); });
    check('spin', spin); assert.equal(spin.from, 200); assert.equal(spin.pot, 380);
    const hand = await p.evaluate(() => { NAV.g = 'bj'; show(); WALLET = 220; saveW(); previewSeats(); G.bet = 20; const c = ['K', '9', 'K']; draw = () => ({r: c.shift() || 'K', s: '♠'}); userDecide = async () => 'S'; round(); return watch(() => {}); });
    check('hand', hand); assert.equal(hand.from, 200); assert.equal(hand.pot, 240);
    // a side bet pays its own chips as it wins, a pair of kings here
    const side = await p.evaluate(() => { WALLET = 225; saveW(); G.phase = 'bet'; previewSeats(); G.bet = 20; SIDE.pp = 5; const c = ['K', '9', 'K']; draw = () => ({r: c.shift() || 'K', s: '♠'}); round(); return watch(() => {}); });
    check('side bet', side); assert.equal(side.from, 200);
    await p.waitForTimeout(6000);
    assert.deepEqual(await p.evaluate(() => [num() - WALLET, FLY]), [0, 0]);
    await p.evaluate(() => { SIDE.pp = 0; WALLET = 375; saveW(); });
    // betting while chips fly, two wins at once, and animations off
    const mix = await p.evaluate(() => watch(() => { reward(10, '', document.querySelector('.nav')); WALLET += 40; saveW(); winSnd(20, document.querySelector('.nav'), 40); WALLET -= 25; saveW(); }));
    assert.equal(mix.end, 400); assert.equal(mix.pot, 400); assert.equal(mix.fly, 0);
    const off = await p.evaluate(() => { SET.anim = 'off'; reward(5, '', document.querySelector('.nav')); const a = num() - WALLET; WALLET += 20; saveW(); winSnd(10, document.querySelector('.nav'), 20); return [a, num() - WALLET, FLY]; });
    assert.deepEqual(off, [0, 0, 0]);
    assert.deepEqual(errs, []);
  } finally { await browser.close(); }
});
