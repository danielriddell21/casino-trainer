// Welcome: the invitation and hands-on tour shown on the first open of v2, for returning and new players.
// Run: node --test tests/welcome.mjs   (SHOTS=dir saves a picture of every step)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {now, offSeason} from './season.mjs';
import pw from './pw.mjs';

// served over http: Chromium can drop a file:// page's localStorage on a quick reload, and these tests reload to check it stays seen
const html = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../index.html'));
const rules = fs.readFileSync(new URL('../rules.js', import.meta.url));
const server = http.createServer((q, a) => { if (q.url === '/rules.js') { a.setHeader('content-type', 'text/javascript;charset=utf-8'); a.end(rules); return; } if (q.url === '/') { a.setHeader('content-type', 'text/html'); } else { a.statusCode = 404; } a.end(q.url === '/' ? html : ''); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const page = `http://127.0.0.1:${server.address().port}/`;
test.after(() => server.close());
const SHOTS = process.env.SHOTS;

async function app(size, seed, fn) {
  const browser = await pw.chromium.launch();
  try {
    const ctx = await browser.newContext({viewport: {width: size[0], height: size[1]}, hasTouch: true, isMobile: true});
    const p = await ctx.newPage(), errs = [], cdp = await ctx.newCDPSession(p);
    p.on('pageerror', e => errs.push(e.message));
    await offSeason(p);
    await p.addInitScript(seed => {
      if (localStorage.getItem('seeded')) return;
      localStorage.setItem('seeded', '1');
      for (const k in seed) localStorage.setItem(k, JSON.stringify(seed[k]));
    }, seed);
    const load = async () => { await p.goto(page); await p.waitForTimeout(1900); };
    await load();
    const ev = (f, a) => p.evaluate(f, a), tap = s => p.locator(s + ':visible').first().tap({timeout: 3000});
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
    const drag = async (sel, dx, dy) => {
      const b = await p.locator(sel).first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height - 14;
      await touch('touchStart', x, y);
      for (let i = 1; i <= 12; i++) { await touch('touchMove', x + dx * i / 12, y + dy * i / 12); await p.waitForTimeout(12); }
      await p.waitForTimeout(120); await touch('touchEnd'); await p.waitForTimeout(1100);
    };
    const says = () => ev(() => { const e = document.querySelector('#wsay b') || document.querySelector('#xmod:not([hidden]) .xh') || document.querySelector('#xmod:not([hidden]) .sign'); return e ? e.textContent : ''; });
    let n = 0;
    const shot = async () => { if (SHOTS) await p.screenshot({path: `${SHOTS}/${size[0]}-${seed.ct_intro ? 'old' : 'new'}-${++n}.png`}); };
    // every part of the welcome on screen, inside it, and nothing cut off
    const fits = async () => {
      await shot();
      assert.deepEqual(await ev(() => [...document.querySelectorAll('#xmod.inv:not([hidden])>div,#xmod.inv:not([hidden]) .btn,#wsay .fmsay,#wring')].filter(e => { const r = e.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).map(e => e.id || e.className)), []);
      assert.ok(await ev(() => { const w = document.querySelector('#xmod.inv:not([hidden]) .wab'); return !w || w.scrollHeight <= w.clientHeight + 1; }), 'the invitation scrolls');
      assert.ok(await ev(() => { const a = document.querySelector('#wsay .fmb'), b = $('wring'); if (!a || getComputedStyle(b).visibility === 'hidden') return true; const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return r.right <= q.left || r.left >= q.right || r.bottom <= q.top || r.top >= q.bottom; }), 'the words cover what they point at');
    };
    await fn({p, ev, tap, drag, says, fits, load});
    assert.deepEqual(errs, []);
  } finally { await browser.close(); }
}

const DAY = (() => { const d = new Date(now()), t = Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); return {last: t, streak: 1, best: 1, goal: 20, cnt: 0, cd: t, wu: t, ask: t, dw: t, dbl: 0, ms: {}, hist: [t]}; })();
const OLD = {ct_intro: 1, ct_w: 1245, ct_day: DAY};
const SIZES = [[393, 737], [320, 568], [852, 393], [568, 320], [1366, 1024]];

const NAV_BJ = g => g === 'bj' ? /Smart mix is picked for you/ : /Mixed quiz is picked for you/;

async function tour({p, ev, tap, drag, says, fits}, isNew) {
  await fits();
  await tap('[data-k=welgo]'); await p.waitForTimeout(300);
  assert.equal(await says(), 'Drag the chip'); await fits();
  const u = await ev(() => $('cbar').parentNode.getBoundingClientRect().width / 3.5);
  await drag('#cchip', u + 7, 0);
  assert.equal(await says(), isNew ? 'This is Practice' : 'The new Practice page'); await fits();
  assert.match(await ev(() => $('wsay').innerText), NAV_BJ(await ev(() => NAV.g)));
  await tap('[data-k=welgo]'); await p.waitForTimeout(200); assert.equal(await says(), 'Or pick a drill'); await fits();
  const b = await p.locator('.ishub .ptl:visible').first().boundingBox();
  await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(200);
  assert.ok(await ev(() => !SETS[NAV.g] && !!document.querySelector('.ishub')), 'a drill started during the tour');
  await tap('[data-k=welgo]'); await p.waitForTimeout(200);
  assert.equal(await says(), 'Drag it once more'); assert.equal(await ev(() => NAV.v), 'prac'); await fits();
  const saved = await ev(() => JSON.stringify([HS, ls('ct_hist')]));
  await drag('#cchip', u + 7, 0);
  // History, all done by the player: back a week, open a day, tap a hand, over to Over time
  const word = await ev(() => NAV.g === 'bj' ? 'hand' : 'spin');
  assert.equal(await says(), 'Go back a week'); assert.deepEqual(await ev(() => [NAV.v, $('hist').hidden]), ['hist', false]); await fits();
  if (isNew) await tap('#hwkh button'); else { assert.equal(await ev(() => getComputedStyle($('hwks')).overflowX), 'hidden'); await drag(await ev(() => innerHeight < 350) ? '#hwkh' : '#hwks', Math.min(160, await ev(() => innerWidth * .35)), 0); } // the arrow or a swipe on the days, which must not lean on native scrolling
  await p.waitForTimeout(1100); assert.equal(await says(), 'Tap a day'); assert.equal(await ev(() => HW), -1); await fits();
  await tap('#hlist .hst'); await p.waitForTimeout(700); assert.equal(await says(), 'Now tap a ' + word); await fits();
  const row = await ev(() => { const a = $('wring').getBoundingClientRect(); return [a.left + a.width / 2, a.top + a.height / 2]; });
  await p.touchscreen.tap(...row); await p.waitForTimeout(300); assert.ok(await p.locator('#wback').isVisible()); await fits();
  await tap('[data-k=hrx]'); await p.waitForTimeout(700); assert.equal(await says(), 'Slide to Over time'); await fits();
  const over = await ev(() => innerWidth > innerHeight ? [0, $('hsec').getBoundingClientRect().height / 2] : [$('hsec').offsetWidth / 2, 0]); await drag('#hsec button', ...over);
  assert.equal(await says(), 'Money won or lost'); assert.equal(await ev(() => HSEC + NAV.v), 'timehist'); await fits();
  await tap('[data-k=welgo]'); await p.waitForTimeout(300); assert.equal(await says(), word === 'hand' ? 'Right moves' : 'House edge a spin'); await fits();
  await tap('[data-k=welgo]'); await p.waitForTimeout(300);
  for (const [btn, card, h] of [['#scard', '#csheet', 'Pull down the strategy card'], ['#wal', '#psheet', 'Pull down your player card']]) {
    assert.equal(await says(), h); await fits();
    await drag(btn, 0, 170);
    assert.ok(await p.locator('#wback').isVisible(), h);
    if (btn === '#wal') { await tap('#psshop'); assert.ok(await ev(() => $('shop').hidden), 'the shop opened during the tour'); }
    if (btn === '#wal') break;
    const c = await p.locator(card + ' .cpull').boundingBox();
    await drag(card + ' .cpull', 0, -Math.min(200, c.y - 10));
  }
  // over and back again, then into the shop, where nothing is bought or changed
  const shop = () => ev(() => JSON.stringify([WALLET, SHOP])), before = await shop();
  const pill = () => ev(() => $('wback').textContent);
  assert.equal(await pill(), 'Swipe it sideways');
  await drag('#pfront', -120, 0); await p.waitForTimeout(400); assert.ok(await ev(() => PBACK)); assert.equal(await pill(), 'Now swipe it back');
  await tap('#profbody [data-k=setrow]'); assert.equal(await ev(() => SROW), '', 'a setting opened during the tour');
  await drag('#cbhead', 120, 0); await p.waitForTimeout(700); assert.equal(await says(), 'Now tap Shop'); await fits();
  await tap('#psshop'); await p.waitForTimeout(700); assert.equal(await says(), 'Tap something you like'); await fits();
  const it = await ev(() => { const a = $('wring').getBoundingClientRect(); return [a.left + a.width / 2, a.top + a.height / 2]; });
  await p.touchscreen.tap(...it); await p.waitForTimeout(700); assert.equal(await says(), 'See it on your table'); await fits();
  await tap('[data-k=welgo]'); await p.waitForTimeout(300); assert.equal(await says(), 'Locked ones are earned'); await fits();
  await tap('[data-k=welgo]'); await p.waitForTimeout(300); assert.ok(await ev(() => $('shop').hidden)); assert.equal(await shop(), before, 'the tour changed the pot or the shop');
  assert.equal(await says(), isNew ? "That's the tour" : "You've got it");
  assert.equal(await ev(() => NAV.v), 'play');
  await tap('[data-k=welend]'); await p.waitForTimeout(700);
  assert.equal(await ev(() => WEL + document.querySelectorAll('#wdim,#wsay,#wring,#wgho,#wback,#wblk').length), 0);
  assert.deepEqual(await ev(() => [HX, JSON.stringify([HS, ls('ct_hist')])]), [null, saved], 'the examples reached the real history');
}

for (const size of SIZES) test(`returning player, ${size.join('x')}: the whole tour, then never again`, {timeout: 60000}, () => app(size, OLD, async a => {
  assert.match(await a.says(), /Grand reopening/);
  await tour(a, false);
  assert.ok(await a.ev(() => $('xmod').hidden));
  await a.load();
  assert.equal(await a.says(), '');
}));

test('the whole tour at roulette', {timeout: 60000}, () => app([393, 737], {...OLD, ct_nav: {g: 'rl', v: 'play'}}, a => tour(a, false)));

test('new player: the tour leads into the warm-up', {timeout: 60000}, () => app([393, 737], {}, async a => {
  assert.match(await a.says(), /Welcome to/);
  assert.doesNotMatch(await a.p.locator('#xmod').textContent(), /v2|reopening/i);
  await tour(a, true);
  assert.ok(await a.ev(() => !!WARM && NAV.v === 'prac'));
  await a.load();
  assert.doesNotMatch(await a.says(), /Welcome to/);
}));

test('skip works on the invitation and on every step, and it stays skipped', {timeout: 90000}, async () => {
  for (const step of [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) await app([393, 737], OLD, async ({p, ev, tap, says, load}) => {
    if (step >= 0) await ev(i => { if (i) { NAV.v = i < 4 ? 'prac' : 'hist'; if (i === 8 || i === 9) HSEC = 'time'; HX = hDemo(); show(); if (i === 6) document.querySelector('#hlist .hst').click(); } welStep(i); }, step);
    if (step < 0) await tap('[data-k=welskip]');
    else { // Skip asks first, a double tap doesn't leave, and Keep going stays on the step
      const now = await says();
      const at = await ev(() => { const b = document.querySelector('#wsay [data-k=welskip]').getBoundingClientRect(); return [b.x + 12, b.y + b.height / 2]; });
      await p.touchscreen.tap(...at); await p.touchscreen.tap(...at);
      assert.equal(await says(), 'Leave the tour?', 'step ' + step);
      await tap('[data-k=welstay]'); assert.equal(await says(), now);
      await tap('[data-k=welskip]'); await p.waitForTimeout(550); await tap('[data-k=welquit]');
    }
    await p.waitForTimeout(600);
    assert.equal(await ev(() => WEL + document.querySelectorAll('#wdim,#wsay').length), 0);
    await load(); assert.equal(await says(), '');
  });
});

test('starts from any page and either game, and waits for today\'s other popups', {timeout: 60000}, () => app([393, 737], {...OLD, ct_nav: {g: 'rl', v: 'hist'}, ct_day: {...DAY, wu: DAY.wu - 1, ask: 0}}, async ({p, ev, tap, drag, says}) => {
  assert.match(await says(), /Grand reopening/);
  await ev(() => warmAsk()); assert.match(await says(), /Grand reopening/);
  await tap('[data-k=welgo]'); await p.waitForTimeout(400);
  assert.deepEqual(await ev(() => [NAV.g, NAV.v]), ['rl', 'play']);
  await drag('#cchip', await ev(() => $('cbar').parentNode.getBoundingClientRect().width / 3.5) + 7, 0);
  assert.equal(await says(), 'The new Practice page');
  await tap('[data-k=welskip]'); await p.waitForTimeout(550); await tap('[data-k=welquit]'); await p.waitForTimeout(700);
  assert.match(await says(), /[Ww]arm-up/);
}));

test('turning the phone mid-tour keeps the step', {timeout: 60000}, () => app([393, 737], OLD, async ({p, tap, says, fits}) => {
  await tap('[data-k=welgo]'); await p.setViewportSize({width: 852, height: 393}); await p.waitForTimeout(700);
  assert.equal(await says(), 'Drag the chip'); await fits();
}));

test('turning the phone on the Over time step turns the slider and the words with it', {timeout: 60000}, () => app([393, 737], OLD, async ({p, ev, tap, drag, says, fits}) => {
  await tap('[data-k=welgo]'); await ev(() => { const i = WST.findIndex(s => s.h === 'Slide to Over time'); pgGo(2); welStep(i); }); await p.waitForTimeout(700);
  assert.match(await ev(() => $('wsay').textContent), /Drag it across/);
  await p.setViewportSize({width: 852, height: 393}); await p.waitForTimeout(700);
  assert.equal(await says(), 'Slide to Over time'); assert.match(await ev(() => $('wsay').textContent), /Drag it down/); await fits();
  await drag('#hsec [data-v=rounds]', 0, 52); await p.waitForTimeout(900);
  assert.notEqual(await says(), 'Slide to Over time');
}));

test('Next turns up on every step you do yourself, and gets past it', {timeout: 90000}, async () => {
  for (const g of ['bj', 'rl']) await app([393, 737], {...OLD, ct_nav: {g, v: 'play'}}, async ({p, ev, tap, says, fits}) => {
    await ev(() => { WAID = 600; }); const before = await ev(() => JSON.stringify([WALLET, SHOP, HS]));
    await tap('[data-k=welgo]'); const seen = [];
    for (let i = 0; i < 20; i++) {
      await p.waitForTimeout(1100); const now = await says(); if (now === "You've got it") break;
      assert.ok(!seen.includes(now), 'stuck on ' + now); seen.push(now);
      await fits(); await tap('#wsay .go');
    }
    assert.equal(await says(), "You've got it"); assert.ok(seen.includes('Slide to Over time') && seen.includes('Now tap Shop'), seen.join());
    assert.equal(await ev(() => JSON.stringify([WALLET, SHOP, HS])), before);
  });
});
