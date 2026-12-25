// The table is cleared like a dealer does it: old hands into one stack, lost bets to the tray, losing roulette chips into a pile. node --test tests/sweep.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { offSeason } from './season.mjs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright') } catch { pw = require('/opt/node-tools/node_modules/playwright') }
const URL = new globalThis.URL('../index.html', import.meta.url).href;

test('old cards, lost bets and losing chips are gathered up, once, without holding up play', async t => {
  const b = await pw.chromium.launch({ args: ['--allow-file-access-from-files'] });
  t.after(() => b.close());
  const errs = [];
  async function open(set) {
    const c = await b.newContext({ viewport: { width: 393, height: 737 }, hasTouch: true, isMobile: true }), p = await c.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await offSeason(p);
    await p.addInitScript(s => { for (const [k, v] of Object.entries({ ct_v2: 1, ct_intro: 1, ct_noask: 1, ct_w: 640, ct_set: s })) localStorage.setItem(k, JSON.stringify(v)) }, { level: 'clean', explain: 'off', ...set });
    await p.goto(URL); await p.waitForTimeout(500);
    return p;
  }
  // a finished hand on the table, a lost bet, then the first draw of the next one
  const hand = p => p.evaluate(async () => {
    const C = (r, s) => ({ r, s }), wait = ms => new Promise(r => setTimeout(r, ms)), at = t => OFFL && OFFL.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = t * spd(); });
    const spots = () => OFFL ? [...OFFL.querySelectorAll('.card:not(.back)')].map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }) : [];
    const spread = L => L.length ? Math.max(...L.map(a => Math.max(...L.map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))))) : 0;
    G.dealer = [C('10', '♠'), C('8', '♥')]; G.seats.forEach(s => { s.hands[0].cards = [C('9', '♦'), C('6', '♥')]; }); you().hands[0].bet = G.bet = 10; G.phase = 'busy'; render(); await wait(500);
    const before = document.querySelectorAll('#tbl .card').length, box = document.querySelector('#dcards .card').getBoundingClientRect();
    G.wk = { m: 10 }; G.phase = 'done'; render(); const won = document.querySelectorAll('.offl .stk').length;
    G.phase = 'busy'; render(); G.wk = { m: -10 }; G.bet = 0; you().hands[0].bet = 0; G.phase = 'done'; render(); const lost = document.querySelectorAll('.offl .stk').length;
    G.phase = 'bet'; previewSeats(); render();
    const o = { before, won, lost, onTable: document.querySelectorAll('#tbl .card').length, copies: document.querySelectorAll('.offl .card:not(.back)').length };
    at(0); const s = spots(), last = document.querySelector('.offl .card:nth-last-child(3)')?.getBoundingClientRect(); o.off = last && Math.hypot(last.left - box.left, last.top - box.top); o.start = spread(s);
    at(830); o.stack = spread(spots()); at(1010); const k = OFFL?.querySelector('.back'); o.down = k && getComputedStyle(k).opacity === '1';
    if (OFFL) OFFL.getAnimations({ subtree: true }).forEach(a => a.play()); return o;
  });
  const spin = (p, track) => p.evaluate(async track => {
    NAV.g = 'rl'; show(); document.getElementById(track ? 'rv_track' : 'rv_grid').click();
    RB = {}; for (let i = 1; i <= 36; i++) RB['n' + i] = 2; RB.red = 10; RB.black = 10; renderR();
    const go = offSweep; let got; offSweep = (L, r, s) => { go(L, r, s); got = { slid: OFFL ? OFFL.children.length : 0, kept: [...document.querySelectorAll('#s_rp .stk,#tchips circle')].filter(e => e.getBoundingClientRect().width).length } };
    const s = spinR(), k = setInterval(() => { if (RSP) RSP() }, 30); await s; clearInterval(k); return { ...got, ready: !RSPIN };
  }, track);

  const p = await open({});
  const h = await hand(p);
  assert.equal(h.before, 8); assert.equal(h.onTable, 0, 'the table itself is clear at once');
  assert.equal(h.won, 0, 'a bet that won stays'); assert.equal(h.lost, 1, 'a lost one is pulled in');
  assert.equal(h.copies, 8); assert.ok(h.off < 2, 'each starts where the card was');
  assert.ok(h.start > 100 && h.stack < 15, 'all in one stack: ' + h.start + ' to ' + h.stack); assert.ok(h.down, 'face down on the way out');
  await p.waitForTimeout(900);
  assert.equal(await p.locator('.offl').count(), 0, 'nothing is left behind');
  const s = await spin(p);
  assert.ok(s.slid >= 35 && s.kept <= 3 && s.ready, JSON.stringify(s));
  await p.waitForTimeout(700); // a second spin waits 400ms
  const tr = await spin(p, true);
  assert.ok(tr.slid >= 35 && tr.kept <= 1, 'chips on the racetrack go the same way ' + JSON.stringify(tr));
  await p.evaluate(() => { offSweep([{ k: 'x', x: 90, y: 200, w: 20, c: document.createElement('i'), z: 1 }], document.querySelector('#s_rp .laywrap'), '.none'); show() });
  assert.equal(await p.locator('.offl').count(), 0, 'changing page takes it away');

  const still = await open({ anim: 'off' });
  assert.equal((await hand(still)).copies, 0); assert.equal((await spin(still)).slid, 0);
  const fast = await open({ anim: 'fast' });
  assert.equal((await hand(fast)).copies, 8); await fast.waitForTimeout(700);
  assert.equal(await fast.locator('.offl').count(), 0, 'Fast halves it');
  assert.deepEqual(errs, []);
});
