// Christmas: the season's dates, what it gives and what is earned, snow that never covers a word, and nothing left running outside it.
// Run: node --test tests/christmas.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {shift} from './season.mjs';
import pw from './pw.mjs';
import {chunk} from './serve.mjs';
import {phone} from './app.mjs';

const browser = await pw.chromium.launch();
test.after(() => browser.close());

const PAST = {ct_v2: 1, ct_intro: 1, ct_noask: 1, ct_pnask: 1, ct_set: {explain: 'off'}};
async function open(date, store = {}, size = undefined) {
  const asked = [];
  const {p, ev, done} = await phone(browser, {
    size, timeout: 6000, store: {...PAST, ...store}, season: p => shift(p, Date.now() - new Date(date + 'T12:00:00').getTime()),
    ready: async p => {
      p.on('request', q => asked.push(new URL(q.url()).pathname));
      await p.addInitScript(() => { delete DeviceMotionEvent.requestPermission; }); // no permission to ask for, unless a test puts it back
      await p.addInitScript(() => { if (localStorage.getItem('ct_v2')) localStorage.setItem('ct_noask', '1'); });
    },
  });
  await p.waitForTimeout(1500); // the season comes a moment after the table (start.ts)
  const title = async t => { await p.waitForFunction(t => !$('xmod').hidden && $('xmod').querySelector('.xh')?.textContent.includes(t), t); };
  const tapx = x => p.click(`#xmod [data-x=${x}]`);
  return {p, ev, title, tapx, asked, done};
}
const GOT = {ct_xday: 2026};
// snow on every page, given time to fill up
const fill = () => { const S = xPage(); S.sync(); S.grow(3); xBars().forEach(B => { B.sync(); B.grow(3); }); };
// how much of the map is covered, and how much of that lies on words
const cover = () => { const S = xPage(), z = S.warm(), W = S.W; let on = 0, n = 0;
  S.d.forEach(v => { if (v > 0.42) n++; });
  z.forEach(q => { const b = S.box(q[0]); for (let y = Math.max(0, Math.ceil(b[1])); y < Math.min(S.H, Math.floor(b[3])); y++) for (let x = Math.max(0, Math.ceil(b[0])); x < Math.min(W, Math.floor(b[2])); x++) if (S.d[y * W + x] > 0.42) on++; });
  return {on, share: n / S.d.length}; };

test.describe('christmas', {concurrency: 3}, () => {
test('it runs from 1 December to 5 January, and outside it nothing is loaded', async () => {
  for (const [d, on] of [['2026-11-30', false], ['2026-12-01', true], ['2027-01-05', true], ['2027-01-06', false]]) {
    const {p, ev, title, asked, done} = await open(d);
    assert.equal(asked.includes('/' + chunk('christmas')), on, d);
    assert.equal(await p.locator('.xsnow').count() > 0, on, d);
    assert.equal(await ev(() => fmHat(FMD.a, true) !== FMHAT[FMD.a[5]](FMD.a[6])), on, 'the hat, ' + d);
    if (on) { await title('Merry Christmas'); } else { await p.waitForTimeout(1600); assert.equal(await ev(() => $('xmod').hidden), true, d); assert.equal(await ev(() => ls('ct_xday')), null); }
    await done();
  }
});

test('a chip makes a gap its own size, more on the pile leave it be, and the header is under the same snow', async () => {
  const {p, ev, done} = await open('2026-12-25', {...GOT, ct_bdg: ['Merry Christmas']});
  await ev(fill);
  assert.ok(await ev(() => { const S = xPage(), n = Math.floor(document.querySelector('.top').getBoundingClientRect().bottom / S.X) * S.W; return S.c.getBoundingClientRect().top === 0 && S.d.slice(0, n).filter(v => v > 0.42).length / n; }) > 0.08, 'snow in the header');
  // the corners of the bet spot, well clear of the chip, keep what they had
  const corners = () => { const S = xPage(), q = S.box(document.querySelector('#mine .spot.mn').getBoundingClientRect()), n = 9, o = []; for (const x of [q[0] + 1, q[2] - n - 1]) for (const y of [q[1] + 1, q[3] - n - 1]) { let a = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a += S.d[Math.trunc(y + j) * S.W + Math.trunc(x + i)];
    o.push(a); }
    return o; };
  await ev(() => { const S = xPage(); S.cap.fill(1); S.d.fill(1); S.zones = () => {}; });
  const was = await ev(corners);
  await p.tap('#mine .spot.mn'); await p.waitForTimeout(500);
  const now = await ev(corners);
  now.forEach((v, i) => assert.ok(v > was[i] * 0.8, 'corner ' + i + ': ' + v + ' of ' + was[i]));
  await ev(() => { const S = xPage(); window.DUG = 0; const d = S.dig, j = S.jolt; S.dig = function (...a) { globalThis.DUG++; return d.apply(S, a); }; S.jolt = function (...a) { DUG++; return j.apply(S, a); }; });
  await p.tap('#mine .spot.mn'); await p.waitForTimeout(500);
  assert.equal(await ev(() => DUG), 0, 'the pile is already dug in');
  await done();
});

test('opening the app gives the snowman, coins, win effect and badge once, and they stay all year', async () => {
  let c = await open('2026-12-25');
  await c.title('Merry Christmas'); await c.tapx('dwear');
  const kept = await c.ev(() => ({ct_xday: ls('ct_xday'), ct_shop: ls('ct_shop'), ct_fmu: ls('ct_fmu'), ct_bdg: ls('ct_bdg'), ct_shu: ls('ct_shu')}));
  assert.equal(kept.ct_shop.eq.fm, 'm'); assert.equal(kept.ct_shop.eq.coin, 'snow'); assert.equal(kept.ct_shop.eq.cel, 'snow'); assert.ok(kept.ct_bdg.includes('Merry Christmas'));
  await c.p.reload(); await c.p.waitForTimeout(2600); assert.equal(await c.ev(() => $('xmod').hidden), true, 'only once');
  await c.done();
  c = await open('2027-06-10', kept);
  assert.ok(await c.ev(() => owned('fm', 'm') && owned('coin', 'snow') && owned('cel', 'snow')), 'still yours in June');
  assert.equal(await c.ev(() => fmEq()), 'm');
  await c.done();
});

test('a new player meets the welcome first', async () => {
  const {p, ev, done} = await open('2026-12-25', {ct_v2: null, ct_intro: null, ct_noask: null});
  await p.waitForTimeout(2400);
  assert.ok(await ev(() => !!WEL), 'the invitation is up'); assert.ok(!await ev(() => $('xmod').textContent.includes('Merry Christmas')), 'the presents wait');
  await done();
});

test('three crackers win the wrapping paper; a cracker pays up to £1', async () => {
  const {p, ev, title, tapx, done} = await open('2026-12-10', GOT);
  for (let i = 0; i < 3; i++) {
    const was = await ev(() => WALLET);
    await ev(() => { if (!window.heard) { const real = sfx; window.heard = []; globalThis.sfx = (k, f) => { window.heard.push(k); real(k, f); }; } window.heard.length = 0; });
    await ev(() => crackShow()); await title('Pull a cracker'); await tapx('pull');
    assert.deepEqual(await ev(() => window.heard.filter(k => k === 'snap' || k === 'fireworks')), ['snap'], 'a cracker is one snap');
    await title('The hat suits me'); await tapx('joke'); assert.ok(await ev(() => $('xans').textContent.length > 3)); await tapx('crack');
    const won = await ev(() => WALLET) - was; assert.ok([0.25, 0.5, 1].includes(won), 'paid ' + won);
    await p.waitForTimeout(700);
  }
  await title('Wrapping paper'); await tapx('wear'); assert.equal(await ev(() => SHOP.eq.cb), 'wrap');
  await done();
});

test('five days played win the gingerbread felt, across New Year, and last year does not count', async () => {
  let c = await open('2027-01-02', {...GOT, ct_xrw: {y: 2026, day: [1220, 1224, 1231, 101]}});
  await c.p.click('#mine .spot.mn'); await c.p.click('[data-k=deal]');
  await c.p.waitForFunction(() => (ls('ct_xrw').got || []).includes('day')); await c.done();
  c = await open('2027-12-02', {...GOT, ct_xrw: {y: 2026, day: [1220, 1224, 1231, 101]}});
  assert.equal(await c.ev(() => prizeCount('day')), 0); await c.done();
});

test('Seasonal effects off stops everything, earns Bah humbug, and on brings it back', async () => {
  const {p, ev, done} = await open('2026-12-10', GOT);
  const set = v => ev(v => { $('s_xmas').value = v; $('s_xmas').dispatchEvent(new Event('change', {bubbles: true})); }, v);
  await set('off'); await p.waitForTimeout(400);
  assert.equal(await ev(() => SET.xmas), 'off'); assert.equal(await ev(() => XRUN), false, 'nothing runs');
  assert.equal(await ev(() => [...document.querySelectorAll('.xsnow,.xair')].every(e => e.style.display === 'none')), true);
  assert.ok(await ev(() => ls('ct_bdg').includes('Bah humbug')));
  await set('on'); await p.waitForTimeout(400); assert.equal(await ev(() => XRUN), true);
  await done();
});

test('snow covers every page but never a word, a number or an icon', async () => {
  for (const size of [[375, 667], [393, 737], [852, 393]]) {
    const {p, ev, done} = await open('2026-12-10', GOT, size);
    for (const [g, v] of [['bj', 'play'], ['bj', 'prac'], ['bj', 'hist'], ['rl', 'play'], ['rl', 'prac']]) {
      await ev(([g, v]) => { NAV.g = g; NAV.v = v; show(); }, [g, v]);
      // the words still move while a page settles, longer on a slow computer. The snow follows them, so it has to be right once they stand still
      let c; for (let i = 0; i < 6; i++) { await p.waitForTimeout(450); await ev(fill); c = await ev(cover); if (c.on < 25) { break; } }
      assert.ok(c.share > 0.15 && c.share < 0.8, `${size} ${g} ${v}: ${c.share}`); assert.ok(c.on < 25, `${size} ${g} ${v}: ${c.on} squares on words`);
    }
    await done();
  }
});

test('as the app opens the snow builds up on a bare table, and with animations off it is already lying there', async () => {
  const {p, ev, done} = await open('2026-12-10', GOT);
  await p.addInitScript(() => { window.PAINTS = 0; const d = WebGL2RenderingContext.prototype.drawArrays; WebGL2RenderingContext.prototype.drawArrays = function (...a) { if (a[2] === 3) { window.PAINTS++; } return d.apply(this, a); }; });
  const reload = async () => { await p.reload(); await p.waitForFunction(() => window.XRUN && $('xclip')?.classList.contains('on'), null, {timeout: 15000}); };
  await reload();
  const first = await ev(deep); await p.waitForTimeout(2500); const later = await ev(deep); await p.waitForTimeout(3500); const last = await ev(deep);
  assert.ok(first < 0.05 && first < later && later <= last + 0.01 && last > 0.1, `${first} ${later} ${last}`);
  await ev(() => { SET.anim = 'off'; saveSet(); });
  await reload(); await p.waitForTimeout(2500);
  assert.ok(await ev(deep) > 0.1);
  // the page and the bar, and once more each if the table settles into place
  const n = await ev(() => PAINTS); assert.ok(n > 0 && n <= 6, n + ' paints');
  await done();
});

test('a finger, a swipe and a pulled card move the snow; Undo only touches its own chip', async () => {
  const {p, ev, done} = await open('2026-12-10', GOT), cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
  const sum = () => ev(() => xPage().d.reduce((a, v) => a + v, 0));
  const drag = async (x, y, dx, dy) => { await touch('touchStart', x, y); for (let i = 1; i <= 12; i++) { await touch('touchMove', x + dx * i / 12, y + dy * i / 12); await p.waitForTimeout(14); } await touch('touchEnd'); };
  const pull = async () => { const b = await p.locator('#wal').boundingBox(); await drag(b.x + b.width / 2, b.y + b.height - 14, 0, 420); };
  await p.click('#mine .spot.mn'); await p.waitForTimeout(500); await ev(fill); let a = await sum();
  await ev(() => document.querySelector('[data-k=bundo]').click()); await p.waitForTimeout(150); let b = await sum();
  assert.ok(b > a * 0.95, `undo: ${a} to ${b}`);
  await ev(() => { window.heard = []; window.felt = []; const sound = sfx, buzz = haptic; window.sfx = k => { heard.push(k); sound(k); }; window.haptic = k => { felt.push(k); buzz(k); }; });
  await ev(fill); a = await sum(); await drag(120, 250, 0, 160); b = await sum(); assert.ok(b < a, 'a finger leaves a trail');
  assert.deepEqual(await ev(() => [heard, felt.includes('brush')]), [[], true], 'clearing snow is felt, never heard');
  await ev(fill); a = await sum(); await pull(); await p.waitForFunction(() => PSC.y < 0.01); // the card is open
  b = await sum(); assert.ok(b < a * 0.7, 'the card pushed it away');
  await ev(() => PSC.to(1)); await p.waitForTimeout(900); assert.ok(!await ev(() => (xPage().rg || []).length), 'no ridge is left behind');
  await done();
});

// a hard shake: pushes back and forth, 90 ms apart
const shakes = (n, f = 24) => new Promise(ok => { let i = 0; const t = setInterval(() => { if (i >= n) { clearInterval(t); ok(); return; } const x = i++ % 2 ? f : -f; dispatchEvent(new DeviceMotionEvent('devicemotion', {acceleration: {x, y: 2, z: 1}})); }, 90); });
const deep = () => { const S = xPage(); return S.d.reduce((a, v) => a + (v > 0.42 ? 1 : 0), 0) / S.d.length; };

test('shaking the phone clears the snow on every page and wins Avalanche; a nudge does nothing', async () => {
  const {p, ev, done} = await open('2026-12-10', GOT);
  // the slide takes about a second, longer on a slow computer. It has to be over, because a shake during it does nothing
  const gone = async left => { for (let i = 1; i <= 100; i++) { await p.waitForTimeout(200); if (await ev(() => !XAV)) { if (await left() < 0.01) { return true; } if (i % 20 === 0) { await ev(shakes, 6); } } } return false; };
  await ev(fill); await ev(shakes, 2); await p.waitForTimeout(1200); assert.ok(await ev(deep) > 0.15, 'two pushes are not a shake');
  await p.waitForTimeout(700); await ev(() => { window.S0 = shakeOn(); }); assert.equal(await ev(() => S0), true, 'on where no permission is needed');
  await ev(f => { for (let i = 0; i < 9; i++) dispatchEvent(new DeviceMotionEvent('devicemotion', {acceleration: {x: i % 2 ? f : -f, y: 0, z: 0}})); }, 8); await p.waitForTimeout(300); assert.ok(await ev(deep) > 0.15, 'nor is walking');
  for (const [g, v] of [['bj', 'play'], ['rl', 'play'], ['bj', 'prac'], ['bj', 'hist']]) {
    await ev(([g, v]) => { NAV.g = g; NAV.v = v; show(); }, [g, v]); await p.waitForTimeout(450); await ev(fill); assert.ok(await ev(deep) > 0.1);
    await ev(shakes, 6); assert.ok(await gone(() => ev(deep)), `${g} ${v} is clear`);
  }
  assert.ok(await ev(() => ls('ct_bdg').includes('Avalanche'))); assert.ok(!await ev(() => ls('ct_bdg').includes('Snow angel')), 'that one is for fingers');
  await ev(() => { globalThis.XHOLD = 0; }); await ev(fill); assert.ok(await ev(deep) > 0.1, 'it comes back');
  await ev(() => { SET.anim = 'off'; }); await ev(shakes, 6); assert.ok(await ev(deep) < 0.01, 'at once with animations off');
  await ev(() => { SET.anim = 'on'; XHOLD = 0; PSC.to(0); }); await p.waitForTimeout(900);
  const onCard = () => ev(() => PSC.xs.d.reduce((a, v) => a + (v > 0.42 ? 1 : 0), 0) / PSC.xs.d.length);
  await ev(() => PSC.xs.grow(3)); assert.ok(await onCard() > 0.05); await ev(shakes, 6); assert.ok(await gone(onCard), 'an open card is cleared too');
  await ev(() => PSC.to(1)); await p.waitForTimeout(700);
  await ev(() => { XHOLD = 0; }); await ev(fill); await ev(() => setSel('s_xshk', 'off')); await ev(shakes, 6); await p.waitForTimeout(300); assert.ok(await ev(deep) > 0.1, 'the setting turns it off');
  await done();
});

test('a finger that clears the table makes a snow angel, a tab and a dragged tab wipe their own snow, and a prize waits for the hand', async () => {
  const {p, ev, title, done} = await open('2026-12-25', {...GOT, ct_bdg: ['Merry Christmas']});
  await p.waitForTimeout(700); await ev(fill);
  const over = q => ev(q => { const S = xPage(), b = S.box(document.querySelector(q).getBoundingClientRect()); let n = 0; for (let y = Math.max(0, Math.ceil(b[1])); y < b[3]; y++) for (let x = Math.ceil(b[0]); x < b[2]; x++) n += S.d[y * S.W + x];
    return n; }, q);
  // a tap on a tab, then a finger along it
  await ev(() => { const S = xPage(); S.cap.fill(1); S.d.fill(1); S.zones = () => {}; }); const deep = await over('.seg');
  await p.click('#g_bj'); await p.waitForTimeout(200); const tapped = await over('.seg'); assert.ok(tapped < deep, `tapped: ${tapped} of ${deep}`);
  const r = await p.locator('.seg').first().boundingBox();
  await p.mouse.move(r.x + 12, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width / 3, r.y + r.height / 2, {steps: 4}); const slid = await over('.seg'); await p.mouse.move(r.x + 12, r.y + r.height / 2, {steps: 4}); await p.mouse.up();
  assert.ok(slid < tapped, `slid: ${slid} of ${tapped}`);
  // nearly all the snow is gone, and one more stroke clears it
  await ev(() => { NAV.g = 'bj'; NAV.v = 'play'; show(); xPage().d.fill(0); xPage().at0 = 0; });
  assert.ok(!await ev(() => ls('ct_bdg').includes('Snow angel')));
  const t = await p.locator('#tbl').boundingBox();
  await p.mouse.move(t.x + 60, t.y + 40); await p.mouse.down(); await p.mouse.move(t.x + 160, t.y + 60, {steps: 5}); await p.mouse.up();
  await p.waitForFunction(() => ls('ct_bdg').includes('Snow angel'));
  await p.waitForTimeout(300); await ev(() => { XQ.length = 0; $('xmod').hidden = true; });
  // a prize won in the middle of a hand is given after it
  await ev(() => { G.phase = 'act'; xWin('felt.ginger', 'Play 5 days at Christmas'); }); await p.waitForTimeout(400); assert.equal(await ev(() => $('xmod').hidden), true);
  await ev(() => { G.phase = 'bet'; }); await title('');
  await done();
});

test('iPhone is asked for motion only from the popup or the switch, never when the app opens', async () => {
  const ios = say => { window.ASKS = 0; DeviceMotionEvent.requestPermission = () => { globalThis.ASKS++; return Promise.resolve(say); }; };
  for (const [say, tap, on, asks] of [['granted', 'shkyes', true, 1], ['denied', 'shkyes', false, 1], ['granted', 'shkno', false, 0]]) {
    const {p, ev, title, tapx, done} = await open('2026-12-10', GOT); await p.addInitScript(ios, say); await p.reload();
    await title('Snowed in?'); assert.equal(await ev(() => shakeOn()), false); assert.equal(await p.locator('#xmod [data-x] > .hpl').count(), 2, 'both buttons can buzz'); await tapx(tap); await p.waitForTimeout(200);
    assert.deepEqual(await ev(() => [shakeOn(), ASKS]), [on, asks], say + ' ' + tap);
    await p.reload(); await p.waitForTimeout(2700); assert.equal(await ev(() => $('xmod').hidden), true, 'the popup comes once');
    await p.click('#mine .spot.mn'); await p.click('#mine .spot.mn');
    assert.deepEqual(await ev(() => [ASKS, shakeOn(), $('s_xshk').value]), [0, false, 'off'], 'opening the app and tapping about never asks');
    await ev(() => setSel('s_xshk', 'on')); await p.waitForTimeout(100);
    assert.deepEqual(await ev(() => [ASKS, shakeOn(), $('s_xshk').value]), [1, say === 'granted', say === 'granted' ? 'on' : 'off'], 'the switch asks, and shows the answer');
    await done();
  }
});

test('snow goes with the page: a swipe, a swipe let go of, a list and a cleared table', async () => {
  const {p, ev, done} = await open('2026-12-10', {...GOT, ct_w: 500, ct_hist: Array.from({length: 40}, (_, i) => ['r', Math.floor(new Date('2026-12-10T11:00:00') / 1000) - i * 12000, 10, i % 37, {red: 10}, 1, 0.27])});
  const finger = await p.context().newCDPSession(p);
  const swipe = async (x, y, dx, dy = 0) => { const t = (type, i) => finger.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: x + dx * i, y: y + dy * i}]}); await t('touchStart', 0); for (let i = 1; i <= 8; i++) { await t('touchMove', i / 8); await p.waitForTimeout(16); } await t('touchEnd', 1); };
  const settled = v => p.waitForFunction(v => NAV.v === v && !xPage().mv && !new DOMMatrix(getComputedStyle(xPage().c).transform).m41, v);
  await ev(fill); await swipe(250, 160, -30); await settled('play'); // let go early: back where it was
  await swipe(300, 160, -200); await settled('prac'); // the next page brings its own snow
  await ev(() => { NAV.g = 'rl'; NAV.v = 'hist'; show(); }); await p.waitForTimeout(500); await ev(fill);
  await ev(() => { window.moved = 0; const S = xPage(), f = S.shift; S.shift = (r, d) => { globalThis.moved += d; return f.call(S, r, d); }; const b = $('histbody'); b.scrollTop = 60; }); await p.waitForTimeout(200);
  assert.ok(await ev(() => moved > 0), 'a list takes its snow along');
  await ev(() => { NAV.g = 'bj'; NAV.v = 'play'; show(); }); await p.waitForTimeout(500); await ev(fill);
  const [was, now] = await ev(async () => { const S = xPage(), sum = () => S.d.reduce((a, v) => a + v, 0), was = sum(); fire('swept', u => [60 + 250 * u, 300], .3, 20); await new Promise(r => { setTimeout(r, 700); }); return [was, sum()]; });
  assert.ok(now < was, 'cards on their way off plough through it');
  await done();
});

test('a spinning wheel flings its snow off', async () => {
  const {p, ev, done} = await open('2026-12-10', {...GOT, ct_w: 500});
  await ev(() => { NAV.g = 'rl'; show(); globalThis.RB = {}; renderR(); spinR(); }); await p.waitForFunction(() => XWH && XWH.P.length > 0);
  const n = await ev(() => XWH.P.length); await p.waitForFunction(n => !XWH || XWH.P.length < n, n); await p.waitForFunction(() => !RSPIN, null, {timeout: 20000}); await p.waitForFunction(() => !XWH);
  await done();
});

test('crackers come with a blackjack or your number, and pull apart by hand', async () => {
  const {p, ev, title, done} = await open('2026-12-10', {...GOT, ct_w: 500, ct_set: {explain: 'off', anim: 'off', level: 'score', bots: ['', '', '', '']}});
  await ev(() => { const c = [['A', '♠'], ['9', '♦'], ['K', '♠']], more = draw; globalThis.draw = () => { const x = c.shift(); return x ? {r: x[0], s: x[1]} : more(); }; G.bet = 10; render(); document.querySelector('#ctl [data-k=deal]').click(); });
  await title('Pull a cracker');
  const box = await p.locator('#xck').boundingBox(), x = box.x + 60, y = box.y + box.height / 2;
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 15, y); assert.match(await ev(() => document.querySelector('#xck .l').style.transform), /translateX\(-/);
  await p.mouse.up(); assert.equal(await ev(() => document.querySelector('#xck .l').style.transform), '', 'let go early: it closes again');
  await p.mouse.down(); await p.mouse.move(x - 40, y, {steps: 4}); await p.mouse.up(); await title('The hat suits me');
  await ev(() => { xclose(); NAV.g = 'rl'; show(); RB = {n7: 2}; rSweep(7); }); await title('Pull a cracker');
  await done();
});

test('a phone that only measures weight shakes too, and a lost picture is painted again', async () => {
  const {p, ev, done} = await open('2026-12-10', GOT);
  await ev(fill);
  await ev(() => { for (let i = 0; i < 9; i++) dispatchEvent(new DeviceMotionEvent('devicemotion', {accelerationIncludingGravity: {x: i % 2 ? 40 : -40, y: 9.8, z: 0}})); });
  await p.waitForFunction(() => ls('ct_bdg').includes('Avalanche'));
  await ev(() => { window.painted = 0; const S = xPage(), d = S.draw; S.draw = () => { if (S.dirty) globalThis.painted++;
    d.call(S); }; const x = XGL.g.getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 100); });
  await p.waitForFunction(() => !XGL.g.isContextLost() && painted > 0);
  await p.setViewportSize({width: 430, height: 800}); await p.waitForTimeout(600);
  assert.equal(await p.locator('.xsnow').count() > 0, true);
  await done();
});

test('snow comes back after career mode, even if the phone never returns the painter, and a finger there leaves it be', async () => {
  const {p, ev, done} = await open('2026-12-10', {...GOT, ct_career: {on: true}});
  await p.waitForFunction(() => window.Career && window.XRDY && XGL); await ev(fill);
  const lying = () => ev(() => xPage().d.reduce((a, b) => a + b, 0));
  await ev(() => { document.querySelector('[data-k=prof]').click(); document.querySelector('#psheet .cgc').click(); });
  await p.waitForFunction(() => xCover() && PSC.y >= 1); await p.waitForTimeout(700); // what was under way has settled
  const before = await lying();
  await p.mouse.move(60, 200); await p.mouse.down(); await p.mouse.move(330, 600, {steps: 12}); await p.mouse.up();
  assert.equal(await lying(), before, 'it rests while career mode is open');
  await ev(() => { window.lost = XGL; XGL.g.getExtension('WEBGL_lose_context').loseContext(); document.getElementById('career').shadowRoot.querySelector('[data-a=profile]').click(); });
  await ev(() => PSC.to(1));
  await p.waitForFunction(() => XGL && XGL !== lost && !XGL.g.isContextLost() && !xPage().dirty, null, {timeout: 15000});
  await done();
});

test('a phone without the painter gets plain snow', async () => {
  const {p, ev, done} = await open('2026-12-10', GOT); await p.addInitScript(() => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : f.call(this, t, ...a); }; });
  await p.reload(); await p.waitForFunction(() => window.XRDY); await p.waitForTimeout(500); await ev(fill); await p.waitForTimeout(300);
  assert.ok(await ev(() => { const c = xPage().c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return d.some((v, i) => i % 4 === 3 && v > 100); }));
  assert.match(await ev(() => phoneSnow()[0][1]), /^\d+ frames a second over/); // for the debug screen
  await done();
});

test('fresh snow on a page left for a while, and the cards shed theirs when touched', async () => {
  const {p, ev, done} = await open('2026-12-10', {...GOT, ct_w: 500});
  await ev(fill);
  await ev(() => { NAV.v = 'prac'; show(); }); await p.waitForTimeout(300);
  await ev(() => { window.fresh = 0; Object.values(XSN).forEach(S => { if (S.gone) S.gone -= 5000;
    const f = S.fresh; S.fresh = () => { globalThis.fresh++; return f.call(S); }; }); NAV.v = 'play'; show(); });
  await p.waitForFunction(() => fresh > 0);
  await ev(() => PSC.open()); await p.waitForTimeout(900);
  await ev(() => { window.shook = 0; CARDS.forEach(c => { if (c.xs) { const f = c.xs.shake; c.xs.shake = function (...a) { globalThis.shook++; return f.apply(this, a); }; } }); follow($('psheet') || document.body, 40, true); });
  assert.ok(await ev(() => shook) > 0, 'a card that turns shakes its snow');
  await ev(() => { const h = document.querySelector('.hcard'), r = h.getBoundingClientRect(); for (const t of ['pointerdown', 'pointermove', 'pointerup']) h.dispatchEvent(new PointerEvent(t, {bubbles: true, isPrimary: true, clientX: r.left + 40, clientY: r.top + 60})); });
  await ev(() => { shkNo(); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForFunction(() => /No motion access/.test(document.querySelector('.dtoast')?.textContent));
  await p.waitForFunction(() => !document.querySelector('.dtoast'));
  assert.equal(await ev(() => SET.xshk), 'off');
  await done();
});

test('without a connection the season stays away, and is tried again later', async () => {
  const {p, ev, done} = await open('2026-12-10', GOT);
  const ran = []; p.on('request', r => { if (r.resourceType() === 'script' && r.url().includes('/christmas-')) ran.push(r.url()); });
  await p.route('**/christmas-*.js', r => r.abort()); await p.reload(); await p.waitForTimeout(1500);
  assert.deepEqual(await ev(() => [typeof xApply === 'function', !!document.getElementById('season-christmas')]), [false, false]);
  assert.deepEqual(ran, [], 'not imported yet: an iPhone would never ask again');
  await p.unroute('**/christmas-*.js'); await ev(() => seasonApply()); await p.waitForFunction(() => typeof xApply === 'function');
  await done();
});
});

test('another season only needs its line in the list and its file', async () => {
  const {p, ev, asked, done} = await open('2026-07-20', GOT);
  await ev(() => {
    SEASONS.push({id: 'summer', load: async () => { await 0; window.HEARD = []; hook('season', () => HEARD.push(!!seasonNow())); hook('dealing', () => HEARD.push('dealing')); fire('season'); }, on: d => d.getMonth() === 6, year: d => d.getFullYear(), save: 'ct_summer', prizes: {swim: ['Swim twice', 2, 'felt.green']}, hat: () => '<g id="straw"/>', worn: ''});
    seasonApply();
  });
  await p.waitForFunction(() => window.HEARD);
  assert.ok(!asked.includes('/' + chunk('christmas')));
  assert.equal(await ev(() => fmHat(FMD.a, true)), '<g id="straw"/>');
  await ev(() => { round(); });
  assert.deepEqual(await ev(() => HEARD), [true, 'dealing']);
  assert.deepEqual(await ev(() => { seasonSave('summer', 'swim', 1); return [prizeCount('swim'), prizeWon('swim'), JSON.parse(localStorage.getItem('ct_summer')), localStorage.getItem('ct_xrw')]; }), [1, false, {swim: 1}, null]);
  await ev(() => { SET.xmas = 'off'; seasonApply(); });
  assert.deepEqual(await ev(() => HEARD.at(-1)), false);
  await done();
});
