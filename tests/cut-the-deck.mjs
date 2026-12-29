// Cut the Deck: what flies up, what a swipe cuts, and what it scores.
// Run: node --test tests/cut-the-deck.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {bestAct, covers, Engine, HOUSE_RULES, UPS} from '../packages/rules/rules.js';
import {ARCADE, play as enter, start as launch} from './app.mjs';
import * as C from '../apps/arcade/cut-the-deck/cut.ts';

/* the same numbers every time */
const dice = (seed = 7) => n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const start = (g, o = {}) => C.cutStart({g, w: 393, h: 480, still: false, rules: HOUSE_RULES, rnd: dice(), card: v => ({r: v === 1 ? 'A' : String(v), s: '♠'}), ...o});
/* plays right until `stop`, cutting each one near the top */
const play = (run, stop) => {
  const all = [];
  for (let t = 0; t < 60000 && !stop(run); t++) {
    all.push(...C.cutStep(run, 1 / 60));
    for (const f of run.air.filter(x => x.slice && x.wait <= 0 && x.vy > 0)) { C.cutSwipe(run); all.push(...C.cutThrough(run, {x: f.x - 9, y: f.y}, {x: f.x + 9, y: f.y})); }
  }
  return all;
};

test('only hands to hit or stand on fly up, against every dealer card and every set of rules', () => {
  for (const rules of [HOUSE_RULES, {...HOUSE_RULES, peek: true, h17: true, decks: 6}, {...HOUSE_RULES, dbl: '1011', das: false}]) for (const up of UPS) {
    const all = C.cutHands(up, rules);
    assert.ok(all.some(x => x.slice) && all.some(x => !x.slice && !x.easy), `both kinds against ${up}`);
    for (const x of all) assert.equal(bestAct(Engine(up, rules, rules.peek, x.values).options(x.values)), x.slice ? 'H' : 'S');
  }
});

for (const g of ['bj', 'rl']) test(`${g}: a run played right never loses a life, asks both kinds and speeds up`, () => {
  const run = start(g), all = play(run, r => r.asked > 12);
  assert.equal(run.lives, 3); assert.ok(all.length > 40 && all.every(a => a.ok));
  assert.ok(all.some(a => a.cut) && all.some(a => !a.cut)); assert.equal(C.cutSpeed(run), 1.6);
  if (g === 'rl') for (const a of all) assert.equal(a.flyer.slice, covers(a.ask.bet, a.flyer.n));
});

test('all of them come into view, stay on the page and fall back', () => {
  for (const [w, h] of [[393, 480], [852, 260], [320, 380]]) {
    const run = start('bj', {w, h}), top = {};
    for (let t = 0; t < 40000 && run.asked < 9; t++) {
      C.cutStep(run, 1 / 60); run.lives = 3;
      for (const f of run.air) { top[f.id] = Math.min(top[f.id] ?? 1e9, f.y); assert.ok(f.x >= 40 && f.x <= w - 40, `${f.x} of ${w}`); }
    }
    const tops = Object.values(top).slice(0, -3);
    assert.ok(tops.length > 20 && tops.every(y => y >= 30 && y < h * .5), `${w}x${h}: ${Math.min(...tops)} to ${Math.max(...tops)}`);
  }
});

test('three wrong end it, and nothing counts after that', () => {
  const run = start('rl');
  let wrong = 0;
  for (let t = 0; t < 60000 && !C.cutOver(run); t++) wrong += C.cutStep(run, 1 / 60).filter(a => !a.ok).length;
  assert.equal(wrong, 3); assert.equal(run.lives, 0);
  assert.deepEqual([C.cutStep(run, 1), C.cutThrough(run, {x: 0, y: 0}, {x: 393, y: 480})], [[], []]);
});

test('two in one swipe score extra, a new swipe starts again, and a wrong cut costs a life', () => {
  const run = start('rl'), at = (slice, x) => ({...run.ask.left[0], id: x, slice, x, y: 100, wait: 0, vy: 0});
  run.air = [at(true, 100), at(true, 200), at(true, 300), at(false, 390)];
  const two = C.cutThrough(run, {x: 60, y: 100}, {x: 210, y: 100});
  assert.deepEqual(two.map(a => [a.points, a.many]), [[100, 1], [200, 2]]);
  C.cutSwipe(run);
  assert.deepEqual(C.cutThrough(run, {x: 290, y: 100}, {x: 310, y: 100}).map(a => a.points), [100]);
  assert.deepEqual(C.cutThrough(run, {x: 380, y: 130}, {x: 392, y: 130}), [], 'brushing past one that should fall');
  assert.deepEqual(C.cutThrough(run, {x: 380, y: 100}, {x: 392, y: 100}).map(a => [a.ok, a.points]), [[false, 0]]);
  assert.deepEqual([run.lives, run.row, run.score], [2, 0, 400]);
});

test('with Animations off one lies still at a time, and the buttons answer it', () => {
  for (const g of ['bj', 'rl']) {
    const run = start(g, {still: true});
    for (let i = 0; i < 40; i++) {
      assert.equal(run.air.length, 1); const f = run.air[0], {x, y} = f;
      assert.deepEqual(C.cutStep(run, 5), []); assert.deepEqual([f.x, f.y], [x, y]);
      assert.ok(C.cutSay(run, f.slice)[0].ok);
    }
    C.cutSwipe(run); const f = run.air[0]; assert.equal(C.cutThrough(run, {x: 0, y: f.y}, {x: 393, y: f.y})[0].ok, f.slice);
    C.cutSize(run, 600, 300); assert.deepEqual([run.air[0].x, run.air[0].y], [300, 150], 'turned, it lies in the middle again');
  }
});

test('the words under a bet agree with what it covers, and a mistake goes to a question Practice has', () => {
  for (const bet of ['d1', 'd2', 'd3', 'low', 'high']) {
    const [from, to] = C.cutCovers(bet).match(/\d+/g).map(Number);
    for (let n = 0; n <= 36; n++) assert.equal(covers(bet, n), n >= from && n <= to, `${bet} ${n}`);
  }
  for (const bet of ['c1', 'c2', 'c3']) assert.ok(C.cutCovers(bet).match(/\d+/g).every(n => covers(bet, +n)), bet);
  assert.equal(C.cutCovers('red'), '');
  assert.deepEqual(['d1', 'c2', 'red', 'black', 'odd', 'even', 'low', 'high'].map(C.cutKey), ['A dozen chance', 'A column chance', 'Red chance', 'Black payout', 'Odd chance', 'Odd chance', '19-36 chance', '19-36 chance']);
});

/* ---------- on the page */
const {open, stop} = await launch();
test.after(stop);
const machine = async (g, set = {}, more = {}) => {
  const t = await open({...ARCADE, ct_set: {level: 'score', snd: 'off', ...set}}, more);
  await enter(t, 'cut-the-deck', {g});
  return t;
};
const BET = {'the 1st 12': 'd1', 'the 2nd 12': 'd2', 'the 3rd 12': 'd3', 'column 1': 'c1', 'column 2': 'c2', 'column 3': 'c3', '1-18': 'low', '19-36': 'high'};
/* what is in the air: where, and whether it is for slicing */
const air = async (p, g) => {
  const seen = await p.evaluate(() => {
    const cards = q => [...q.querySelectorAll('.arcs b')].map(b => b.textContent);
    return {
      ask: cards(document.querySelector('.cd-ask'))[0] || /^Slice what (.*) covers$/.exec(document.querySelector('.cd-t').textContent)[1],
      air: [...document.querySelectorAll('.cd-fly[data-id]>*')].map(e => { const b = e.getBoundingClientRect(); return {x: b.x + b.width / 2, y: b.y + b.height / 2, cards: cards(e), n: +e.textContent}; }),
    };
  });
  const v = r => (r === 'A' ? 1 : +r || 10);
  return seen.air.map(f => {
    if (g === 'rl') return {...f, slice: covers(BET[seen.ask] || seen.ask, f.n)};
    const hand = f.cards.map(v), up = v(seen.ask);
    return {...f, slice: bestAct(Engine(up, HOUSE_RULES, false, hand).options(hand)) === 'H'};
  });
};
const status = t => t.ev(() => { const r = app.Arcade.room.run; return {right: r.right, coins: r.coins, score: r.score, ended: r.ended, lives: document.querySelectorAll('.cd-lives .chip:not(.cd-gone)').length, owed: parts.practice.ARC.owed}; });
const slash = async (p, f) => { await p.mouse.move(f.x - 60, f.y + 20); await p.mouse.down(); await p.mouse.move(f.x + 60, f.y - 20, {steps: 4}); await p.mouse.up(); };

test.describe('on the page', {concurrency: 4}, () => {
for (const [g, size] of [['bj', [393, 737]], ['rl', [393, 737]], ['bj', [852, 393]]]) test(`${g} at ${size}: swiping through the right ones scores and pays, and the rest fall`, async () => {
  const t = await machine(g, {}, {size});
  for (let i = 0; i < 400 && (await status(t)).right < 5; i++) {
    const f = (await air(t.p, g)).find(x => x.slice && x.y < size[1] * .75);
    if (f) await slash(t.p, f); else await t.p.waitForTimeout(40);
  }
  const s = await status(t);
  assert.ok(s.right >= 5 && s.score >= 500 && s.coins > 0); assert.equal(s.owed, s.coins);
  assert.ok(await t.ev(() => { const c = document.querySelector('.cd'); c.scrollTop = 99; return c.scrollTop === 0 && document.documentElement.scrollHeight <= innerHeight; }), 'nothing scrolls');
  await t.done();
});

test('three wrong cuts end it: the coach says why, and the mistakes are kept for Practice', async () => {
  const t = await machine('rl', {anim: 'fast'}); let said = '';
  for (let i = 0; i < 600 && !(await status(t)).ended; i++) {
    const f = (await air(t.p, 'rl')).find(x => !x.slice && x.y < 600);
    if (f) { await slash(t.p, f); if ((await status(t)).lives < 3) said ||= await t.text('.cd-said'); } else await t.p.waitForTimeout(40);
  }
  assert.match(said, /^✗ .* (covers|doesn’t cover) \d+$/);
  await t.p.locator('#xmod [data-k=arcagain]').waitFor(); assert.match(await t.popup(), /Worth another look/);
  assert.ok(Object.values(await t.saved('ct_rqw')).some(q => q[1] > 0));
  await t.done();
});

test('paused, nothing moves and nothing can be cut. Turned, everything stays on the page', async () => {
  const t = await machine('bj');
  await t.p.waitForFunction(() => document.querySelector('.cd-fly[data-id]')); await t.p.waitForTimeout(1500);
  await t.tap('arcx'); const was = await air(t.p, 'bj'); await t.p.waitForTimeout(400); assert.deepEqual(await air(t.p, 'bj'), was);
  await t.p.setViewportSize({width: 852, height: 393}); await t.p.waitForTimeout(300);
  for (const f of await air(t.p, 'bj')) assert.ok(f.x > 250 && f.x < 852 && f.y < 460, `${f.x} ${f.y}`);
  await t.p.locator('#xmod [data-k=xclose]').click(); assert.equal((await status(t)).lives, 3);
  await t.done();
});

for (const g of ['bj', 'rl']) test(`${g} with Animations off: nothing moves, and two buttons or a swipe answer`, async () => {
  const t = await machine(g, {anim: 'off'});
  for (let i = 0; i < 12; i++) {
    const [f] = await air(t.p, g); await t.p.getByRole('button', {name: f.slice ? 'Slice' : 'Let it fall', exact: true}).click();
    assert.match(await t.text('.cd-said'), /^✓/);
  }
  const [f] = await air(t.p, g); await t.p.waitForTimeout(200); assert.deepEqual((await air(t.p, g))[0], f, 'it lies still');
  await slash(t.p, f); const s = await status(t); assert.deepEqual([s.right, s.lives], f.slice ? [13, 3] : [12, 2]);
  await t.done();
});
});

test('the cabinet plays by itself, in both games, and rests with Animations off', async () => {
  const t = await open({...ARCADE, ct_set: {level: 'score', snd: 'off', anim: 'off'}});
  await t.ev(() => arcadeOpen('cut-the-deck'));
  assert.equal(await t.p.locator('.arfront .cd-show.cd-still .cd-hand').count(), 2);
  await t.p.locator('[data-k=arcg][data-v=rl]').click(); assert.equal(await t.p.locator('.arfront .cd-show .cd-ball').count(), 2);
  await t.done();
});
