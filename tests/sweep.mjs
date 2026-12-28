// The table is cleared like a dealer does it: old hands into one stack, lost bets to the tray, losing roulette chips into a pile. node --test tests/sweep.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import pw from './pw.mjs';
import {phone} from './app.mjs';

test('old cards, lost bets and losing chips are gathered up, once, without holding up play', async t => {
  const b = await pw.chromium.launch();
  t.after(() => b.close());
  const phones = [];
  async function open(set) {
    const one = await phone(b, {timeout: 30000, every: {ct_v2: 1, ct_intro: 1, ct_noask: 1, ct_w: 640, ct_set: {level: 'clean', explain: 'off', ...set}}}), p = one.p;
    phones.push(one);
    await p.waitForTimeout(500);
    return p;
  }
  // a finished hand on the table, a lost bet, then the first draw of the next one
  const hand = p => p.evaluate(async () => {
    const C = (r, s) => ({ r, s }), wait = ms => new Promise(r => setTimeout(r, ms)), at = t => OFFL?.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = t * spd(); });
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
    if (OFFL) OFFL.getAnimations({ subtree: true }).forEach(a => a.play());
    return o;
  });
  const spin = (p, track) => p.evaluate(async track => {
    NAV.g = 'rl'; show(); document.getElementById(track ? 'rv_track' : 'rv_grid').click();
    globalThis.RB = {}; for (let i = 1; i <= 36; i++) RB['n' + i] = 2;
    RB.red = 10; RB.black = 10; renderR();
    const go = offSweep; let got; globalThis.offSweep = (L, r, s) => { go(L, r, s); got = { slid: OFFL ? OFFL.children.length : 0, kept: [...document.querySelectorAll('#s_rp .stk,#tchips circle')].filter(e => e.getBoundingClientRect().width).length } };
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
  for (const one of phones) assert.deepEqual(one.errs, []);
});

test('what is cleared away or flies to the pot looks like what was on the table', async t => {
  const b = await pw.chromium.launch();
  t.after(() => b.close());
  await Promise.all([[393, 737], [852, 393]].map(async size => {
    const one = await phone(b, {size, every: {ct_v2: 1, ct_intro: 1, ct_noask: 1, ct_w: 640, ct_set: {level: 'clean', explain: 'off'}}}), p = one.p;
    await p.waitForTimeout(500);
    const bad = await p.evaluate(async () => {
      const C = (r, s) => ({ r, s }), out = [], LOOK = ['width', 'height', 'backgroundImage', 'backgroundColor', 'borderTopWidth', 'borderTopStyle', 'borderTopColor'];
      G.dealer = [C('10', '♠'), C('8', '♥')]; G.seats.forEach(s => { s.hands[0].cards = [C('9', '♦'), C('6', '♥')]; }); you().hands[0].bet = G.bet = 135; G.phase = 'busy'; render(); await new Promise(r => setTimeout(r, 500));
      const near = (a, b) => a === b || (/^[\d.]+px$/.test(a) && Math.abs(Number.parseFloat(a) - Number.parseFloat(b)) < 0.1); // the browser rounds
      const box = document.createElement('div'); box.className = 'offl'; document.body.append(box);
      const real = [...document.querySelectorAll('#tbl .card,#mine .stk')].filter(e => e.getBoundingClientRect().width);
      if (!real.some(e => e.matches('.stk'))) out.push('no bet on the table');
      for (const k of ['chips', 'ce', 'cb', 'cf']) for (const [v] of SHOPI[k].it) {
        const was = SHOP.eq[k]; SHOP.eq[k] = v; shopApply();
        for (const e of real) {
          const c = offCopy(e); box.append(c);
          const A = [e, ...e.querySelectorAll('*')], B = [c, ...c.querySelectorAll('*')];
          A.forEach((x, i) => LOOK.forEach(q => { const a = getComputedStyle(x)[q], z = getComputedStyle(B[i])[q]; if (!near(a, z)) out.push(`${k} ${v} ${x.className} ${q}: ${a} became ${z}`); }));
          c.remove();
        }
        const on = document.createElement('span'), fly = document.createElement('i'); on.className = 'chip c5'; fly.className = 'flyc c5'; document.body.append(on, fly);
        ['backgroundImage', 'backgroundColor', 'borderTopStyle'].forEach(q => { const a = getComputedStyle(on)[q], z = getComputedStyle(fly)[q]; if (a !== z) out.push(`${k} ${v} flying chip ${q}: ${a} became ${z}`); });
        on.remove(); fly.remove(); SHOP.eq[k] = was; shopApply();
      }
      box.remove();
      return [...new Set(out)];
    });
    assert.deepEqual(bad, [], size.join('x'));
    await one.done();
  }));
});
