// Practice hub: every way into a run and out again, in both games; sets that survive a reload; the old saved set.
// Run: node --test tests/practice.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {now, offSeason} from './season.mjs';
import pw from './pw.mjs';
import {page} from './serve.mjs';

// Opens the app with today's warm-up and wheel done, so nothing pops up over Practice.
async function app(fn, seed = {}) {
  const browser = await pw.chromium.launch();
  try {
    const ctx = await browser.newContext({viewport: {width: 393, height: 737}, hasTouch: true, isMobile: true});
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await offSeason(p);
    await p.addInitScript(seed => {
      localStorage.setItem('ct_noask', '1');
      if (localStorage.getItem('ct_set')) return;
      const d = new Date(), t = Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5), S = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      S('ct_intro', 1); S('ct_srmig', 1); S('ct_set', {anim: 'off'}); S('ct_nav', {g: 'bj', v: 'prac'});
      S('ct_day', {last: t, streak: 1, best: 1, goal: 20, cnt: 0, cd: t, wu: t, ask: t, dw: t, dbl: 0, ms: {}, hist: [t]});
      for (const k in seed) S(k, seed[k]);
    }, seed);
    const load = async () => { await p.waitForTimeout(300); await p.goto(page); await p.evaluate(() => { fmCheck = shCheck = nudge = evCheck = () => {}; }); await p.waitForTimeout(900); await p.evaluate(() => { $('xmod').hidden = true; XQ = []; }); };
    await load();
    const ev = (f, a) => p.evaluate(f, a), tap = s => p.locator(s + ':visible').first().click({timeout: 3000});
    const onHub = () => ev(() => $(NAV.g === 'bj' ? 's_bd' : 's_rq').classList.contains('ishub'));
    const game = g => ev(g => { NAV.g = g; NAV.v = 'prac'; show(); }, g);
    const answer = ok => ev(ok => {
      if (NAV.g === 'bj') drAnswer(ok ? DR.best : Object.keys(DR.o).sort((a, b) => DR.o[a] - DR.o[b])[0]);
      else qAnswer(ok ? Q.ans : 'wrong', null);
    }, ok);
    const next = () => tap(':is(#drnx, #qnx)');
    const set = async (n, ok = true) => { for (let i = 0; i < n; i++) { await answer(ok); if (i < n - 1) await next(); } };
    await fn({p, ev, tap, onHub, game, answer, next, set, load});
    assert.deepEqual(errs, []);
  } finally { await browser.close(); }
}

test('a set of 10 starts from the hub, survives a reload and comes back to the hub', {timeout: 90000}, () => app(async ({p, ev, tap, onHub, game, set, next, load}) => {
  for (const [g, m] of [['bj', 'hard'], ['rl', 'odds']]) {
    await game(g);
    assert.ok(await onHub());
    await tap(`[data-k=prgo][data-v=${m}]`);
    assert.ok(!await onHub());
    assert.ok(!await ev(() => PTW), 'the tap on the hub starts the clock');
    await set(4); await next();
    await load();
    assert.deepEqual(await ev(g => [NAV.g, SETS[g].m, SETS[g].n, SETS[g].p.length], g), [g, m, 4, 4]);
    assert.match(await p.locator('.ptgo:visible').textContent(), /Resume/);
    await tap('.ptgo'); await set(6);
    await tap('[data-k=setagain]');
    assert.equal(await ev(g => SETS[g].n, g), 0);
    await set(10);
    await tap('[data-k=setdone]');
    assert.ok(await onHub());
    assert.equal(await ev(g => SETS[g], g), null);
  }
}));

test('every drill opens, and stops with the cross', {timeout: 60000}, () => app(async ({ev, tap, onHub, game}) => {
  for (const g of ['bj', 'rl']) {
    await game(g);
    for (const m of await ev(g => DRILLS[g].map(d => d[0]).filter(m => m !== 'weak'), g)) {
      await tap(`[data-k=prgo][data-v=${m}]`);
      if (m === 'lock') await tap('[data-k=lockset][data-v="6"]');
      assert.equal(await ev(g => SETS[g].m, g), m);
      if (m === 'lock') assert.equal(await ev(() => rv(DR.d.r)), 6);
      await tap('[data-k=prstop]');
      assert.ok(await onHub(), m);
    }
  }
}));

test('a wrong answer becomes a mistake to fix, and fixing it clears it', {timeout: 60000}, () => app(async ({p, ev, tap, onHub, game, set, answer, next}) => {
  for (const [g, m] of [['bj', 'hard'], ['rl', 'call']]) {
    await game(g);
    assert.equal(await ev(g => mistakes(g).length, g), 0);
    await tap(`[data-k=prgo][data-v=${m}]`);
    await answer(false); await tap('[data-k=prstop]');
    assert.ok(await onHub());
    assert.match(await p.locator('.phero:visible').textContent(), /Fix 1 mistake/);
    const k = await ev(g => mistakes(g)[0], g);
    await tap('.phero');
    if (g === 'bj') assert.equal(await ev(() => cellKey(DR.p.map(c => rv(c.r)), rv(DR.d.r))) === k || await ev(k => RECENT.includes(k), k), true);
    else assert.equal(await ev(() => Q.key), k);
    for (let i = 0; i < 40 && (await ev(g => mistakes(g).length, g)); i++) {
      await answer(true);
      if (await p.locator('[data-k=setagain]').isVisible()) await tap('[data-k=setagain]'); else await next();
      if (await p.locator('[data-k=setagain]').isVisible()) await tap('[data-k=setagain]');
    }
    assert.equal(await ev(g => mistakes(g).length, g), 0, g);
    await ev(() => { xclose(); XQ = []; runStop(); });
  }
}));

test('Fix mistakes at roulette always opens on a missed question', {timeout: 60000}, () => app(async ({ev, game}) => {
  await game('rl');
  const [keys, bad] = await ev(() => {
    const all = new Set(), bad = new Set();
    for (const m of ['pay', 'odds', 'croup', 'call']) for (let i = 0; i < 1000; i++) { qMake(m); all.add(Q.key); }
    begin('rl', 'weak');
    for (const k of all) { RQW = {[k]: [1, 1, 0]}; for (let i = 0; i < 20; i++) { Q = null; newQ(); if (Q.key !== k) bad.add(k); } }
    return [all.size, [...bad]];
  });
  assert.ok(keys > 20); assert.deepEqual(bad, []);
}));

test('units pass at 9 out of 10 in both games, and placement still works', {timeout: 60000}, () => app(async ({p, ev, tap, onHub, game, set, next}) => {
  for (const g of ['bj', 'rl']) {
    await game(g);
    await tap('.lrn .prw'); await tap('[data-k=ubegin]');
    assert.ok(!await ev(() => PTW));
    await set(1, false); await next(); await set(9); await next();
    assert.match(await p.locator('#xmod').textContent(), /9\/10 right/);
    await tap('#xmod [data-k=xclose]');
    assert.ok(await onHub());
    assert.deepEqual(await ev(g => pathOf(g).P.done, g), [0]);
    await tap('.lrn .prw'); await tap('[data-k=ubegin]');
    await set(2, false); await next(); await set(8); await next();
    assert.match(await p.locator('#xmod').textContent(), /Almost there/);
    await tap('#xmod [data-k=xclose]');
    assert.deepEqual(await ev(g => pathOf(g).P.done, g), [0]);
  }
  assert.deepEqual(await ev(() => ls('ct_rpath').done), [0]);
  await game('bj');
  await tap('.lrn [data-k=path]'); await tap('[data-k=plcgo]');
  await set(15); await next();
  assert.match(await p.locator('#xmod').textContent(), /Placement done/);
  assert.equal(await ev(() => PATH.u), 6);
}));

test('storm and sudden death run in both games and keep their own bests', {timeout: 90000}, () => app(async ({p, ev, tap, onHub, game, answer, next}) => {
  for (const g of ['bj', 'rl']) {
    await game(g);
    await tap('[data-k=prgo][data-v=storm]'); await tap('[data-k=stormgo]');
    for (let i = 0; i < 3; i++) { await answer(true); await p.waitForTimeout(350); }
    assert.equal(await ev(() => STORM.c), 3);
    await ev(() => { NAV.g = NAV.g === 'bj' ? 'rl' : 'bj'; show(); });
    assert.ok(await onHub(), 'the other game is free while a storm waits');
    const left = await ev(() => STORM.end - Date.now());
    await p.waitForTimeout(1100);
    assert.ok(await ev(() => STORM.end - Date.now()) > left - 600, 'the clock waits');
    await game(g);
    await tap('[data-k=prstop]'); await tap('#xmod [data-k=xclose]');
    assert.ok(await onHub());
    await tap('[data-k=prgo][data-v=sudden]'); await tap('[data-k=sudgo]');
    await answer(true); await next();
    for (let i = 0; i < 3; i++) { await answer(false); if (i < 2) await next(); }
    await p.locator('#xmod:has-text("Out of lives")').waitFor({timeout: 3000});
    await tap('#xmod [data-k=xclose]');
    assert.ok(await onHub());
  }
  assert.deepEqual(await ev(() => ls('ct_pb')), {storm: 3, sudden: 1, rstorm: 3, rsudden: 1});
}));

test('the warm-up runs through both games and lands on the hub', {timeout: 60000}, () => app(async ({ev, p, tap, onHub, answer, next}) => {
  await ev(() => { DAY.wu = 0; warmStart(); });
  assert.equal(await p.locator('[data-k=prstop]:visible').count(), 0);
  for (let i = 0; i < 13; i++) { await answer(true); await next(); }
  await tap('#xmod [data-k=xclose]');
  assert.equal(await ev(() => WARM), null);
  assert.ok(await onHub());
}));

test('a set saved by an older version carries on, and coins left on the table can be collected', {timeout: 30000}, () => app(async ({ev, tap, p}) => {
  assert.deepEqual(await ev(() => [SETS.bj.m, SETS.bj.n, SETS.bj.c, SETS.bj.p]), ['smart', 3, 2, [1, 1, 0]]);
  await tap('[data-k=prstop]');
  const w = await ev(() => WALLET);
  await tap('[data-k=bank]');
  assert.equal(await ev(() => WALLET), w + 12.5);
  assert.equal(await p.locator('[data-k=bank]').count(), 0);
}, {ct_setc: {n: 3, c: 2, coins: 4}, ct_coins: [{id: '1', a: 10, x: 9, y: 20, ts: now()}, {id: '2', a: 2.5, x: 9, y: 60, ts: now()}]}));

test('the smart mix brings back what is due, the least known hands first', () => app(async ({ev}) => {
  const picked = await ev(() => {
    const due = b => ({b, d: today(), n: 3, m: 1});
    SR = {'H16|10': due(3), 'S18|9': due(1), 'P8|10': due(2), 'H12|2': due(4), 'H15|7': due(5)};
    SETS.bj = {m: 'smart', u: 0, n: 0, c: 0, coins: 0, p: []}; RECENT = [];
    rnd = () => 0;
    newDrill();
    return [DR.p.map(c => c.r).sort(), DR.d.r];
  });
  assert.deepEqual(picked, [['7', 'A'], '9']);
}));

test('a close call is right, answers show the maths and the bonus they paid, and the fifth of the day turns the wheel', {timeout: 60000}, () => app(async ({p, ev, tap, game, answer}) => {
  await ev(() => { SET.detail = 'maths'; SET.xcol = 'off'; DAY.dbl = Date.now() + 6e5; });
  await tap('[data-k=prgo][data-v=hard]');
  await ev(() => { DR.p = [{r: '10', s: '♠'}, {r: '6', s: '♥'}]; DR.d = {r: '10', s: '♣'}; DR.o = {S: -.5, H: -.502}; DR.best = 'S'; drShow(); drAnswer('H'); });
  assert.match(await p.locator('#fb').textContent(), /Close call\. Stand is a hair better, Hit is fine\..*\(×2\).*busts about \d+%/s);
  await tap('[data-k=prstop]');
  await game('rl'); await tap('[data-k=prgo][data-v=odds]');
  await ev(() => { delete Q.mx; }); await answer(true);
  assert.match(await p.locator('#qfb').textContent(), /Correct.*\(×2\).*37 pockets/s);
  for (const g of ['rl', 'bj']) { // the wheel comes up a second after the answer
    await tap('[data-k=prstop]').catch(() => {}); await game(g); await tap(`[data-k=prgo][data-v=${g === 'rl' ? 'odds' : 'hard'}]`);
    await ev(() => { DAY.dw = 0; DAY.cd = today(); DAY.cnt = 6; DWQ = false; $('xmod').hidden = true; XQ = []; });
    await answer(true); await p.waitForFunction(() => DWQ, null, {timeout: 4000});
    await p.waitForTimeout(300); await ev(() => { DAY.dw = today(); $('xmod').hidden = true; XQ = []; });
  }
}));
