// A new version while the app is open: the pill between hands, then the dot and the button in Settings, and the bets that stay down.
// How sw.js notices one is in offline.mjs. Run: node --test tests/update.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {start} from './app.mjs';

const app = await start();
test.after(app.stop);

/* what sw.js answers when every file of a newer version is on the phone */
const newer = a => a.ev(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', {data: {files: [...updateFiles(), 'assets/index-new.js']}})));
const pill = a => a.p.locator('.upd').count();
const dot = a => a.p.locator('#wal .updot').count();
const chip = (a, text) => a.p.getByText(text, {exact: true}).locator('visible=true').first().click();
const bets = a => a.ev(() => ({bj: G.bet, side: SIDE, rl: RB, pot: WALLET}));
const loaded = a => a.until(() => typeof G === 'object' && document.readyState === 'complete' && !window.old);
const OFF = {ct_set: {level: 'score', snd: 'off', anim: 'off', explain: 'off', bots: ['', '', '', '']}};
const SIZES = [[393, 737], [852, 393], [667, 375], [1280, 800], [820, 1180]];

test.describe('a new version', {concurrency: 2}, () => {
  test('nothing shows for the version that is running, or for an answer that names no files', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { for (const data of [{files: [...updateFiles()]}, {files: null}, {n: 'shop'}]) navigator.serviceWorker.dispatchEvent(new MessageEvent('message', {data})); });
    assert.deepEqual([await pill(a), await dot(a), await a.ev(() => update.ready)], [0, 0, false]);
    await a.done();
  });

  test('the pill fits, and covers no bet and no button, in both games', async () => {
    for (const size of SIZES) {
      const a = await app.open(OFF, {size});
      await newer(a);
      for (const g of ['bj', 'rl']) {
        await a.ev(g => { NAV.g = g; NAV.v = 'play'; show(); }, g);
        const over = await a.ev(() => {
          const r = document.querySelector('.upd').getBoundingClientRect(), hits = e => { const b = e.getBoundingClientRect(); return b.width && b.left < r.right - 1 && b.right > r.left + 1 && b.top < r.bottom - 1 && b.bottom > r.top + 1; };
          return [r.left >= 0 && r.right <= innerWidth && r.top >= 0, [...document.querySelectorAll('.wrap button,.wrap [data-k],.nav button')].filter(hits).map(e => e.id || e.dataset.k)];
        });
        assert.deepEqual(over, [true, []], `${size} ${g}`);
      }
      await a.done();
    }
  });

  test('the pill waits for the hand to end, and gives way to the dot once a hand is played under it', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { G.bet = 10; render(); void round(); });
    await a.until(() => !seatOpen());
    await newer(a);
    assert.deepEqual([await pill(a), await dot(a)], [0, 1], 'not during a hand');
    await a.ev(() => { G.phase = 'done'; render(); });
    await a.p.locator('.upd').waitFor();
    assert.equal(await dot(a), 0, 'one at a time');
    await a.ev(() => { NAV.v = 'prac'; show(); });
    await a.p.locator('.upd').waitFor({state: 'detached'});
    await a.ev(() => { NAV.v = 'play'; show(); });
    await a.p.locator('.upd').waitFor();
    await a.ev(() => { fire('dealing'); });
    assert.deepEqual([await pill(a), await dot(a)], [0, 1]);
    await a.p.waitForTimeout(900);
    assert.equal(await pill(a), 0, 'it does not come back');
    assert.match(await a.p.locator('#wal').getAttribute('aria-label'), /new version ready/);
    await a.done();
  });

  test('a tap on the pill loads the new version, with every bet still down in both games', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { NAV.g = 'rl'; NAV.v = 'play'; globalThis.RCHIP = 10; show(); });
    await chip(a, 'RED');
    await a.ev(() => { NAV.g = 'bj'; show(); });
    await chip(a, 'Bet');
    await chip(a, 'Pairs');
    const was = await bets(a);
    assert.ok(was.bj && was.side.pp && Object.keys(was.rl).length, JSON.stringify(was));
    await newer(a);
    await a.ev(() => { window.old = 1; });
    await a.p.locator('.upd').click();
    await loaded(a);
    await a.p.waitForTimeout(900);
    assert.deepEqual(await bets(a), was);
    assert.equal(await a.ev(() => $('xmod').hidden), true, 'and no popup asks anything');
    await a.tap('bundo');
    assert.equal(await a.ev(() => SIDE.pp), 0, 'Undo still knows the last chip');
    await a.p.reload();
    await loaded(a);
    assert.deepEqual((await bets(a)).rl, {}, 'only that one time');
    await a.done();
  });

  test('Settings has the button too, upright and sideways, and a hand under way carries on', async () => {
    for (const size of SIZES.slice(0, 3)) {
      const a = await app.open(OFF, {size});
      await newer(a);
      await a.ev(() => { G.bet = 10; render(); void round(); });
      await a.until(() => G.phase === 'act' || G.phase === 'done');
      const hand = await a.ev(() => [G.phase, hCards(you().hands[0].cards)]);
      await a.ev(() => { $('wal').click(); });
      await a.p.locator('.gear .updot').waitFor();
      await a.ev(() => { setFlip(true); renderSet(); });
      assert.equal(await a.p.locator('#cbsig').count(), 0);
      await a.ev(() => { window.old = 1; });
      await a.p.locator('#cbupd').click();
      await loaded(a);
      if (hand[0] === 'act') {
        await a.until(() => G.phase === 'act');
        assert.equal(await a.ev(() => hCards(you().hands[0].cards)), hand[1]);
      }
      await a.done();
    }
  });

  test('after a finished hand the bet that rides comes back, and a full or blocked phone changes nothing', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { G.phase = 'done'; G.bet = 20; betsKeep(); G.bet = 0; betsBack(false); });
    assert.deepEqual(await a.ev(() => [G.phase, G.bet]), ['bet', 20]);
    await a.ev(() => { betsKeep(); G.bet = 0; betsBack(true); });
    assert.equal(await a.ev(() => G.bet), 0, 'a saved hand keeps its own bets');
    await a.ev(() => { sessionStorage.setItem('ct_bets', '{'); betsBack(false); Storage.prototype.setItem = () => { throw new Error('full'); }; betsBack(false); });
    await a.done();
  });

  test('at a table with friends the pill stays away, and the bets are left to the server', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { app.Friends = {on: true}; G.bet = 20; betsKeep(); });
    await newer(a);
    assert.deepEqual([await pill(a), await dot(a), await a.ev(() => sessionStorage.getItem('ct_bets'))], [0, 1, null]);
    await a.done();
  });

  test('it asks soon after opening, and when the player comes back after a while, not before', async () => {
    const a = await app.open(OFF, {before: () => { window.sent = []; Object.defineProperty(navigator.serviceWorker, 'controller', {value: {postMessage: m => { window.sent.push(m); }}}); }});
    await a.until(() => window.sent.length);
    await a.ev(() => { document.dispatchEvent(new Event('visibilitychange')); });
    assert.deepEqual(await a.ev(() => window.sent.splice(0)), [{newest: true}]);
    await a.ev(() => { globalThis.updateAsked = 0; document.dispatchEvent(new Event('visibilitychange')); document.dispatchEvent(new Event('visibilitychange')); });
    assert.deepEqual(await a.ev(() => window.sent), [{newest: true}]);
    await a.done();
  });
});
