// Roulette in Play: every kind of bet, what the coach says about it, what each number pays, and dropping the ball yourself.
// Run: node --test tests/roulette.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {start, STORE} from './app.mjs';

const app = await start();
test.after(app.stop);
const QUIET = {...STORE.ct_set, anim: 'off', bots: ['', '', '', '']};
async function table(set = {}, store = {}, o = {}) {
  const a = await app.open({ct_nav: {g: 'rl', v: 'play'}, ct_set: {...QUIET, ...set}, ...store}, o);
  await a.ev(() => { NAV.g = 'rl'; NAV.v = 'play'; show(); globalThis.evPick = () => false; });
  a.bets = () => a.ev(() => ({...RB}));
  a.says = () => a.ev(() => $('rmsg').hidden ? '' : $('rmsg').innerText);
  a.bet = b => a.ev(b => { globalThis.RB = b; globalThis.RSTK = stkKeep([]); renderR(); rCoach(); }, b);
  /* spin, and the ball lands on n */
  a.spin = async n => {
    await a.ev(n => { window.__n ??= rnd; globalThis.rnd = k => k === 37 ? n : window.__n(k); globalThis.RSPT = 0; $('rspin').click(); }, n);
    await a.until(() => !RSPIN);
    await a.ev(() => { rnd = window.__n; });
  };
  return a;
}

test.describe('roulette', {concurrency: 2}, () => {
  test("the iPhone's Reduce Motion turns the movement off, whatever Animations says", async () => {
    for (const [reducedMotion, still] of [['reduce', true], ['no-preference', false]]) {
      const a = await table({anim: 'on'}, {}, {context: {reducedMotion}});
      assert.deepEqual(await a.ev(() => [motionOff(), pace(200)]), [still, still ? 0 : 200]);
      const flying = await a.ev(() => { const before = document.body.children.length; chipFly($('rspin'), 20, 20); return document.body.children.length > before; });
      assert.equal(flying, !still, reducedMotion + ': chips fly to the pot');
      await a.done();
    }
  });
  test('the numbers are 24px tall or more, inside the same frame as blackjack', async () => {
    for (const size of [[393, 737], [393, 771], [390, 844], [430, 932]]) {
      const {p, ev, done} = await table({}, {}, {size});
      const box = s => ev(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom].map(Math.round); }, s);
      assert.ok(await ev(() => Math.min(...[...document.querySelectorAll('#lay .cell')].map(e => e.getBoundingClientRect().height))) >= 24, size.join('x'));
      const frame = await box('#s_rp .laywrap'); await p.click('#g_bj'); await p.waitForTimeout(300); assert.deepEqual(await box('#tbl'), frame);
      await done();
    }
  });

  test('inside bets: every shape, from any number', async () => {
    const a = await table();
    const got = await a.ev(() => {
      const out = {}, put = (t, ...n) => { RB = {}; RSTK = []; globalThis.RBT = t; for (const x of n) document.querySelector(`#lay [data-v="n${x}"]`).click();
        RBT = 'n'; globalThis.SPL = null; return Object.keys(RB)[0] || $('rmsg').innerText.replace(/\s+/g, ' ').trim(); };
      out.street = put('street', 5); out.line = put('line', 5); out.lineEnd = put('line', 36); out.corner = put('corner', 2); out.cornerEnd = put('corner', 36);
      out.split = put('split', 8, 5); out.zero = put('split', 0, 2); out.far = put('split', 1, 36); out.same = put('split', 4, 4); out.none = put('street', 0);
      RBT = 'split'; SPL = 7; renderR(); RB = {}; RBT = 'n'; document.querySelector('#lay [data-v=red]').click(); out.clears = SPL;
      return out;
    });
    assert.deepEqual({...got, far: 0, same: 0, none: /Straight or Split/.test(got.none)}, {street: 'm4-5-6', line: 'm4-5-6-7-8-9', lineEnd: 'm31-32-33-34-35-36', corner: 'm2-3-5-6', cornerEnd: 'm32-33-35-36', split: 'm5-8', zero: 'm0-2', far: 0, same: 0, none: true, clears: null});
    await a.done();
  });

  test('holding a number opens the ring, and each direction is a bet', async () => {
    const a = await table();
    for (const [dx, dy, want] of [[70, 0, /^m16-17-18$/], [0, 70, /^m16-17-19-20$|^m17-18-20-21$/], [-70, 0, /^m16-17-18-19-20-21$/], [0, 0, null]]) {
      await a.ev(() => { RB = {}; RSTK = []; renderR(); });
      const c = await a.p.locator('#lay [data-v=n17]').boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2;
      await a.p.mouse.move(x, y); await a.p.mouse.down();
      await a.p.locator('.rring').waitFor({state: 'attached'});
      await a.p.mouse.move(x + dx, y + dy, {steps: 4}); await a.p.mouse.up();
      const k = Object.keys(await a.bets());
      if (want) assert.match(k[0] ?? '', want); else assert.deepEqual(k, []);
      await a.p.waitForTimeout(300);
    }
    await a.done();
  });

  test('the racetrack: called bets and neighbours, and undo takes a whole one back', async () => {
    const a = await table();
    await a.ev(() => { setRView('track'); globalThis.RCHIP = 2; });
    const press = v => a.ev(v => document.querySelector(`#tsvg [data-v="${v}"]`).dispatchEvent(new MouseEvent('click', {bubbles: true})), v);
    for (const [v, n, tot] of [['cb:zero', 4, 8], ['cb:voisins', 7, 18], ['cb:orph', 5, 10], ['cb:tiers', 6, 12], ['nb:0', 5, 10]]) {
      await a.ev(() => { RB = {}; RSTK = []; globalThis.RCALL = {}; renderR(); });
      await press(v);
      assert.deepEqual([Object.keys(await a.bets()).length, await a.ev(() => rTotal())], [n, tot], v);
      assert.match(await a.says(), new RegExp(`${n} bets, £${tot} total`));
    }
    assert.deepEqual(new Set(Object.keys(await a.bets())), new Set(['n0', 'n26', 'n3', 'n32', 'n15']));
    await a.ev(() => document.querySelector('#s_rp [data-k=rundo]').click());
    assert.deepEqual(await a.bets(), {});
    await a.ev(() => { globalThis.WALLET = 5; });
    await press('cb:voisins');
    assert.match(await a.says(), /Not enough/);
    await a.done();
  });

  test('minimums, chips that fit, and a refused bet say why', async () => {
    const a = await table({level: 'coach'});
    await a.ev(() => { RCHIP = 5; placeR('red'); });
    assert.match(await a.says(), /£10 minimum. Add another £5/);
    await a.ev(() => rOk());
    assert.match(await a.says(), /Top up Red/);
    await a.ev(() => { WALLET = 12; RB = {}; RSTK = []; RCHIP = 100; placeR('red'); });
    assert.deepEqual([await a.ev(() => RCHIP), await a.bets()], [10, {red: 10}]);
    await a.ev(() => { RCHIP = 10; WALLET = 10; placeR('black'); });
    assert.match(await a.says(), /Not enough in the pot for that/);
    await a.ev(() => { WALLET = 5; rOk(); });
    assert.match(await a.says(), /Not enough in the pot/);
    await a.ev(() => { RB = {}; globalThis.RLAST = {red: 50}; document.querySelector('[data-k=rre]')?.click(); WALLET = 1; renderR(); });
    assert.match(await a.text('#rspin'), /Practice/);
    await a.done();
  });

  test('a big bet asks, and Lower it takes chips off the top', async () => {
    const a = await table({level: 'coach'});
    await a.ev(() => { RCHIP = 25; for (let i = 0; i < 4; i++) placeR('red');
      RCHIP = 100; });
    await a.ev(() => $('rspin').click());
    assert.match(await a.text('#tpan'), /over 10% of your pot[\s\S]*Keep bet/);
    await a.p.locator('#tpan [data-k=rlow]').click();
    assert.equal(await a.ev(() => rTotal()), 50);
    assert.match(await a.says(), /Lowered to £50/);
    await a.ev(() => { RB = {}; RSTK = []; RCHIP = 100; placeR('red'); $('rspin').click(); document.querySelector('#tpan [data-k=rlow]').click(); });
    assert.match(await a.says(), /One chip is already over/);
    await a.ev(() => { $('rspin').click(); rnd = () => 1; RSPT = 0; document.querySelector('#tpan [data-k=rbigok]').click(); });
    await a.until(() => !RSPIN && RS.spins === 1);
    await a.done();
  });

  test('the coach warns about every habit that costs money, in every detail', async () => {
    const a = await table({level: 'coach', detail: 'maths'});
    const w = await a.ev(() => {
      const ask = f => { globalThis.RHIST = []; globalThis.RLR = null; globalThis.RSS = 0; f(); return rWarn(RB, rTotal()).join(' '); };
      return [
        ask(() => { RB = {red: 10, black: 10}; }), ask(() => { SET.partage = false; RB = {odd: 10, even: 10}; }),
        ask(() => { RB = {red: 100}; }), ask(() => { RB = {red: 20}; RLR = {net: -10, tot: 10}; }),
        ask(() => { RHIST = [1, 3, 5]; RB = {black: 10}; }), ask(() => { RHIST = [2, 4, 6]; RB = {black: 10}; }),
        ask(() => { RB = {}; for (let i = 1; i < 12; i++) RB['n' + i] = 2; }), ask(() => { RSS = 7; RB = {red: 10}; }),
      ];
    });
    [/half of each/, /loses both/, /over 10%/, /chasing/, /isn't "due"/, /isn't "hot"/, /lots of single numbers/, /7 spins this session/].forEach((re, i) => assert.match(w[i], re));
    await a.bet({red: 10, black: 10});
    assert.match(await a.says(), /Win chance[\s\S]*of 37 pockets win[\s\S]*⚠/);
    await a.ev(() => { SET.detail = 'short'; rCoach(); });
    assert.doesNotMatch(await a.says(), /avg cost/);
    await a.done();
  });

  test('after a spin: the result, the lesson, and half back on zero', async () => {
    const a = await table({level: 'coach', ride: 'clear'});
    for (const [bet, n, re, pot] of [[{red: 10}, 1, /\+£10/, 510], [{red: 10}, 2, /Red -£10/, 500], [{red: 10}, 0, /half back/, 495], [{n5: 2}, 5, /don't raise your stake/, 565]]) {
      await a.bet(bet); await a.spin(n);
      assert.match(await a.says(), re); assert.equal(await a.ev(() => WALLET), pot);
    }
    await a.ev(() => { SET.partage = false; globalThis.RLOSS = 0; });
    await a.bet({red: 10}); await a.spin(0);
    assert.match(await a.says(), /Zero is how the house wins/);
    for (let i = 0; i < 2; i++) { await a.bet({red: 10}); await a.spin(2); }
    assert.match(await a.says(), /3 losses in a row is normal/);
    await a.ev(() => { SET.level = 'score'; });
    await a.bet({red: 10, black: 10}); await a.spin(2);
    assert.match(await a.says(), /Your bet: \d issue/);
    await a.ev(() => { RHIST = []; RSS = 0; RLR = null; });
    await a.bet({c1: 10, d1: 10}); await a.spin(3);
    assert.match(await a.says(), /sensible ✓/);
    await a.bet({c1: 10, d2: 10}); await a.spin(3);
    assert.match(await a.says(), /2 losing bets/);
    await a.done();
  });

  test('Clear takes every bet off', async () => {
    const a = await table();
    await a.bet({red: 10, 'm1-2': 4, n0: 2});
    await a.ev(() => document.querySelector('#s_rp [data-k=rclr]').click());
    assert.deepEqual(await a.bets(), {});
    await a.done();
  });

  test('drop the ball: tap to let it go, tap again to skip', async () => {
    for (const early of [true, false]) {
      const a = await table({anim: 'fast', xdrop: 'on'});
      await a.bet({red: 10});
      await a.ev(() => { rnd = () => 7; $('rspin').click(); });
      await a.until(() => /Tap to drop/.test($('wskip').textContent));
      if (!early) await a.until(() => DROPGO);
      await a.ev(() => $('wov').click());
      await a.until(() => !RSPIN);
      assert.deepEqual(await a.ev(() => [RHIST[0], WALLET]), [7, 510]);
      await a.done();
    }
  });

  test('a spin can be skipped', async () => {
    const a = await table({anim: 'on'});
    await a.bet({red: 10});
    await a.ev(() => { rnd = () => 7; $('rspin').click(); });
    await a.p.waitForTimeout(600);
    const t = Date.now();
    await a.ev(() => $('wov').click()); await a.p.waitForTimeout(100); await a.ev(() => $('wov').click());
    await a.until(() => !RSPIN);
    assert.ok(Date.now() - t < 2500);
    assert.equal(await a.ev(() => RHIST[0]), 7);
    await a.done();
  });

  test('the bet plan: every style and budget is worked out', async () => {
    const a = await table();
    const r = await a.ev(() => {
      const out = []; for (const st of ['red', 'doz', 'num', 'voi']) for (const s of [10, 50]) { Object.assign(PLN, {b: 30, s, st, sp: 6}); renderPlan(); out.push([st, simPlan().mean < 0, /NaN|undefined/.test($('rplan').innerHTML)]); }
      Object.assign(PLN, {b: 30, s: 50, st: 'red', sp: 6}); renderPlan(); out.push($('rplan').textContent.includes('More than your whole budget'));
      document.querySelector('[data-k=pln][data-v="b|100"]').click(); out.push(PLN.b);
      return out;
    });
    assert.deepEqual(r.slice(0, 8).every(x => x[1] && !x[2]) && r.slice(8), [true, 100]);
    await a.done();
  });

  test('a saved spin pays when the app opens again; one it cannot read gives the bet back', async () => {
    let a = await app.open({ct_stake: {g: 'rl', a: 10, n: 1, b: {red: 10}}, ct_w: 490}, {wait: 1700});
    await a.toast(/last spin landed on 1: \+£10/);
    assert.equal(await a.ev(() => WALLET), 510);
    await a.done();
    a = await app.open({ct_stake: {g: 'rl', a: 20, n: 1, b: {red: 10, black: 10}}, ct_w: 480}, {wait: 1700});
    await a.toast(/last spin landed on 1: break even/);
    await a.done();
    a = await app.open({ct_stake: {g: 'bj', a: 10}, ct_w: 490}, {wait: 1700});
    await a.toast(/£10 back: the last hand never finished/);
    await a.done();
    a = await app.open({ct_stake: {g: 'rl', a: 10}, ct_w: 490}, {wait: 1700});
    await a.toast(/£10 back: the last spin never finished/);
    assert.equal(await a.ev(() => WALLET), 500);
    await a.done();
  });

  test('a long press never opens the menu of the phone, and a split half made is dropped by another bet', async () => {
    const a = await app.open();
    await a.ev(() => { NAV.g = 'rl'; NAV.v = 'play'; show(); });
    assert.equal(await a.ev(() => $('lay').dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true}))), false);
    await a.ev(() => { RBT = 'split'; insideTap(17); });
    assert.ok(await a.ev(() => document.querySelectorAll('#lay .cand').length) > 0);
    await a.ev(() => document.querySelector('#lay [data-v=red]').click());
    assert.deepEqual(await a.ev(() => [SPL, document.querySelectorAll('#lay .sel,#lay .cand').length, Object.keys(RB)]), [null, 0, ['red']]);
    await a.done();
  });

  test('a called bet is spun whole, and a second tap on Spin right after does nothing', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'off', anim: 'off'}});
    await a.ev(() => { NAV.g = 'rl'; NAV.v = 'play'; show(); RB = {n1: 5, n2: 5}; RCALL = {'cb:x': 10}; RSTK = [{g: [['n1', 5], ['n2', 5]], cb: 'cb:x', tot: 10}]; });
    assert.equal(await a.ev(async () => { RSPT = Date.now(); await spinR(); return WALLET; }), 500);
    await a.ev(() => { RSPT = 0; window.kept = null; const f = rlLand; globalThis.rlLand = (n, t, w, s) => { globalThis.kept = s; return f(n, t, w, s); }; spinR(); });
    await a.until(() => kept);
    assert.deepEqual(await a.ev(() => kept), [{g: [['n1', 5], ['n2', 5]], cb: 'cb:x', tot: 10}]);
    await a.done();
  });
});
