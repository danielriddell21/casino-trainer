// The four seats at the blackjack table: + adds a player, Remove empties the seat, and Settings shows the same players.
// Run: node --test tests/seats.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {offSeason} from './season.mjs';
import pw from './pw.mjs';

// served over http: on file:// a reload can lose what was just saved
const html = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../index.html'));
const rules = fs.readFileSync(new URL('../rules.js', import.meta.url));
const server = http.createServer((q, r) => { if (q.url === '/rules.js') { r.setHeader('content-type', 'text/javascript;charset=utf-8'); r.end(rules); return; } if (q.url === '/') { r.setHeader('content-type', 'text/html'); r.end(html); } else { r.statusCode = 404; r.end(); } });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const page = `http://127.0.0.1:${server.address().port}/`;

const browser = await pw.chromium.launch();
test.after(async () => { await browser.close(); server.close(); });

async function table(set = {}, [width, height] = [393, 737]) {
  const ctx = await browser.newContext({viewport: {width, height}, hasTouch: true, isMobile: true});
  const p = await ctx.newPage(), errs = [];
  p.setDefaultTimeout(5000);
  p.on('pageerror', e => errs.push(e.message));
  await offSeason(p);
  await p.addInitScript(set => {
    if (localStorage.getItem('seeded')) return;
    for (const [k, v] of Object.entries({seeded: 1, ct_noask: 1, ct_v2: 1, ct_set: {anim: 'off', explain: 'off', level: 'clean', ...set}})) localStorage.setItem(k, JSON.stringify(v));
  }, set);
  await p.goto(page);
  await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => { $('xmod').hidden = true; NAV.g = 'bj'; NAV.v = 'play'; show(); });
  const add = async (at, t) => { await p.tap(`[data-k=seatadd][data-v="${at}"]`); await p.tap(`[data-k=seatset][data-v="${at}|${t}"]`); };
  const names = () => ev(() => [...document.querySelectorAll('#seats > *')].map(e => e.dataset.k === 'seatv' ? e.dataset.v : e.textContent));
  const done = async () => { assert.deepEqual(errs, []); await ctx.close(); };
  return {p, ev, add, names, done};
}

test('+ adds a player and Remove empties the seat; the others keep theirs', async () => {
  const {p, ev, add, names, done} = await table();
  assert.deepEqual(await names(), ['+', 'Priya', 'Tina', '+'], 'the first two sit in the middle');
  await add(3, 'avg'); assert.deepEqual(await names(), ['+', 'Priya', 'Tina', 'Jess']);
  await p.tap('[data-k=seatv][data-v=Priya]'); await p.tap('#seatpop [data-k=seatset]');
  assert.deepEqual(await names(), ['+', '+', 'Tina', 'Jess']);
  assert.deepEqual(await ev(() => ls('ct_set').bots), ['', 'bad', '', 'avg']);
  await p.reload(); await p.waitForTimeout(400); assert.deepEqual(await ev(() => G.seats.map(s => s.name)), ['You', 'Tina', 'Jess'], 'you act first');
  await done();
});

test('an old save keeps its players', async () => {
  for (const [nbots, want] of [[0, ['', '', '', '']], [3, ['bad', 'pro', 'avg', '']]]) {
    const {ev, done} = await table({nbots, bots: ['bad', 'pro', 'avg', 'avg'], seat: 'last'});
    assert.deepEqual(await ev(() => [SET.bots, ls('ct_set').bots, 'nbots' in SET || 'seat' in SET, G.seats[0].you]), [want, want, false, true]); await done();
  }
});

test('Settings and the table always agree', async () => {
  const {p, ev, add, names, done} = await table({bots: ['', 'pro', '', '']});
  await add(3, 'bad');
  await p.click('#wal'); await p.waitForTimeout(100); await p.click('#psheet [data-k=open]'); await p.waitForTimeout(700);
  await p.click('#profbody [data-k=setrow][data-v=bots]');
  assert.equal(await ev(() => document.querySelector('#profbody [data-v=bots] .val').textContent), '2');
  await p.click('#profbody [data-v="s_nb|3"]'); assert.deepEqual(await ev(() => SET.bots), ['pro', 'pro', '', 'bad'], 'fills the first empty seat');
  assert.equal(await p.locator('#profbody .setx select,#profbody [id^=s_b]').count(), 0, 'no names or types in Settings');
  await p.click('#profbody [data-v="s_nb|2"]'); assert.deepEqual(await names(), ['+', 'Priya', 'Marcus', '+'], 'empties the highest number');
  assert.deepEqual(await ev(() => G.seats.map(s => s.name)), ['You', 'Priya', 'Marcus']);
  await done();
});

test('bets behind a player who leaves come back', async () => {
  const {p, ev, done} = await table();
  await p.tap('[data-k=seatv][data-v=Tina]'); await p.tap('[data-k=bhchip][data-v="10"]'); await p.tap('[data-k=bhspot][data-v=main]');
  assert.equal(await ev(() => tbT()), 10); await p.tap('#seatpop [data-k=seatset]');
  assert.deepEqual(await ev(() => [tbT(), WALLET]), [0, 200]);
  await done();
});

test('betting behind from the player sheet: chips, Undo, Clear, the minimum, and a seat that shows it', async () => {
  for (const size of [[393, 737], [375, 667], [430, 932], [852, 393], [667, 375], [1280, 800]]) {
    const {p, ev, done} = await table({bots: ['pro', 'bad', '', '']}, size), on = k => p.tap(`#seatpop [data-k=${k}]`), put = k => p.tap(`#seatpop [data-k=bhspot][data-v=${k}]`);
    await p.tap('#seats [data-v=Priya]'); await p.tap('[data-k=bhchip][data-v="5"]'); await put('main'); await put('pp');
    assert.deepEqual(await ev(() => [BEHIND, BEHSIDE, tbT()]), [{Priya: 5}, {Priya: {pp: 5}}, 10]);
    await on('bhdone'); assert.match(await p.textContent('#seatpop'), /at least £10/); await put('main');
    assert.equal(await ev(() => { const e = document.querySelector('#seatpop .sh'), r = e.getBoundingClientRect(); return e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1; }), true, 'no scrolling at ' + size.join('x'));
    await on('bhundo'); assert.equal(await ev(() => BEHIND.Priya), 5); await on('bhundo'); assert.deepEqual(await ev(() => BEHSIDE), {}); await on('bhundo'); assert.equal(await ev(() => tbT()), 0); assert.ok(await p.isDisabled('#seatpop [data-k=bhundo]'));
    await p.tap('[data-k=bhchip][data-v="25"]'); await put('main'); await put('t3'); await on('bhclr'); assert.equal(await ev(() => tbT()), 0); await put('main'); await on('bhdone');
    assert.ok(await ev(() => $('seatpop').hidden && document.querySelector('#seats [data-v=Priya] .bhs.has .chip') && document.querySelector('#seats [data-v=Tina] .bhs').textContent === 'Behind'));
    await p.tap('[data-k=deal]'); await p.waitForFunction(() => G.phase === 'done'); await ev(() => tipClose()); await p.tap('#seats [data-v=Priya]');
    assert.match(await p.textContent('#seatpop'), /Dealer.*Behind Priya|Dealer.*Behind: /s); await on('bhnew'); assert.equal(await ev(() => G.phase), 'bet'); assert.equal(await p.locator('#seatpop [data-k=bhspot]').count(), 4);
    await done();
  }
});

test('all twelve bots wear a player card that fits, with items and badges that exist', async () => {
  for (const size of [[375, 667], [667, 375]]) {
    const {ev, done} = await table({}, size);
    for (const [t, pins] of [['pro', 3], ['avg', 2], ['bad', 1]]) {
      await ev(t => { $('seatpop').hidden = true; SET.bots = [t, t, t, t]; seatSync(); }, t);
      for (let at = 0; at < 4; at++) {
        const r = await ev(at => { const s = G.seats.find(x => x.at === at), w = botP(s).look; showSeat(s.name); const c = document.querySelector('#seatpop .pcv'), b = c.getBoundingClientRect(), L = [...c.children].filter(e => !e.matches('.fm')).map(e => e.getBoundingClientRect());
          return {pins: c.querySelectorAll('.pin').length, real: ['frame', 'title', 'art'].every(k => shIt(k, w[k])) && (w.art !== 'plain' || !!FMD[w.fm]), fits: L.every((e, i) => e.bottom <= b.bottom && e.right <= b.right && (!i || e.top >= L[i - 1].bottom - 1))}; }, at);
        assert.deepEqual(r, {pins, real: true, fits: true}, t + at);
      }
    }
    await done();
  }
});

test('seats are fixed while a hand is played, and changing one after it clears the table', async () => {
  const {p, ev, add, names, done} = await table();
  await p.tap('#mine .spot.mn'); await p.tap('[data-k=deal]');
  await p.waitForFunction(() => ['act', 'done'].includes(G.phase));
  await ev(() => { if (G.phase === 'act') { document.querySelector('[data-k=in][data-v=S]').click(); } });
  await p.waitForFunction(() => G.phase === 'done');
  await ev(() => { G.phase = 'busy'; render(); }); assert.equal(await ev(() => document.querySelectorAll('[data-k=seatadd]').length), 0);
  await ev(() => { seatSet(0, ''); G.phase = 'done'; render(); }); assert.equal((await names())[1], 'Priya');
  await add(2, 'pro'); assert.deepEqual(await names(), ['Lena', 'Priya', 'Tina', '+'], 'seat 3 is on the left'); assert.deepEqual(await ev(() => [G.phase, G.dealer.length, G.seats.length]), ['bet', 0, 4]);
  await done();
});

test('everyone has their own £2 colour', async () => {
  const {ev, done} = await table();
  const r = await ev(() => C2S.map(([mine]) => { $('s_c2').value = mine; return [mine, ...others().map(o => o.c2), ...c2All()]; }));
  for (const [mine, a, b, ...all] of r) { assert.equal(all[0], mine, 'you keep yours'); assert.deepEqual([a, b], all.slice(1, 3)); assert.equal(new Set(all).size, 5); assert.ok(all.every(Boolean)); }
  const two = await ev(() => c2Deal([C2S[2][0], C2S[2][0], C2S[1][0], '', '']));
  assert.deepEqual([two[0], two[2]], await ev(() => [C2S[2][0], C2S[1][0]]), 'the host keeps a colour two people like, and nobody loses theirs to it');
  assert.equal(new Set(two).size, 5);
  await done();
});

test('four players fit in both orientations', async () => {
  for (const size of [[375, 667], [393, 737], [667, 375], [852, 393], [1920, 1080]]) {
    const {ev, done} = await table({bots: ['pro', 'bad', 'avg', 'avg']}, size);
    assert.equal(await ev(() => {
      const T = $('tbl').getBoundingClientRect(), R = [...document.querySelectorAll('#seats > *, #mine')].map(e => e.getBoundingClientRect());
      return R.every((a, i) => a.left >= T.left && a.right <= T.right && a.bottom <= T.bottom && R.every((b, j) => j <= i || a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1));
    }), true, size.join('x')); await done();
  }
});

test('with no chips down, Deal and Spin become Sit out: nothing paid, counted or saved', async () => {
  const {p, ev, done} = await table();
  const kept = () => ev(() => JSON.stringify([WALLET, GS, RS, HS.length, RLAST, FAV, PSN, ls('ct_dh')]));
  await ev(() => { WALLET = 180; FAV = 1; RLAST = {red: 10}; }); const was = await kept();
  const main = () => ev(() => document.querySelector(NAV.g === 'bj' ? '#ctl .row3 .btn:last-child' : '#rspin').textContent);
  assert.equal(await main(), 'Sit out'); await p.tap('[data-k=deal]');
  await p.waitForFunction(() => G.phase === 'done');
  assert.ok(await ev(() => G.seats.filter(s => !s.you).every(s => s.hands[0].res) && !you().hands[0].cards.length && G.dealer.length > 1), 'the others play the hand');
  assert.equal(await kept(), was); assert.equal(await main(), 'Sit out');
  await p.tap('[data-k=again]'); await p.waitForTimeout(50); await p.waitForFunction(() => G.phase === 'done'); assert.equal(await kept(), was, 'twice running');
  await p.tap('#mine'); await ev(() => { bjKeep(); render(); }); await p.tap('#mine .spot.mn'); assert.equal(await main(), 'Deal', 'a chip brings Deal back');
  await ev(() => { G.bet = 0; SET.bots = ['', '', '', '']; previewSeats(); render(); }); assert.equal(await main(), 'Deal'); assert.ok(await p.isDisabled('[data-k=deal]'), 'nobody to sit out for');
  await ev(() => { NAV.g = 'rl'; show(); renderR(); }); const n = await ev(() => RHIST.length);
  assert.equal(await main(), 'Sit out'); await p.tap('#rspin'); await p.waitForFunction(n => !RSPIN && RHIST.length === n + 1, n);
  assert.equal(await kept(), was); assert.match(await ev(() => $('rmsg').textContent), /You sat this one out/);
  await p.tap('#lay [data-k=rb][data-v=red]'); assert.equal(await main(), 'Spin');
  await done();
});

test('the other players bet at roulette in their own colour, and never touch your money', async () => {
  const {p, ev, done} = await table({bots: ['pro', '', 'bad', 'avg']});
  await ev(() => { NAV.g = 'rl'; show(); });
  const chips = () => ev(() => [...document.querySelectorAll('#lay .rbd')].length), bets = () => ev(() => Object.keys(RBB).map(k => [k, RBB[k].t, Object.keys(RBB[k].b).length]));
  assert.deepEqual((await bets()).map(b => b.slice(0, 2)), [['0', 'pro'], ['2', 'bad'], ['3', 'avg']]);
  assert.equal(await chips(), (await bets()).reduce((m, b) => m + b[2], 0), 'every bet shows');
  assert.equal(await ev(() => new Set([...document.querySelectorAll('#lay .rbd')].map(e => e.getAttribute('style'))).size), 3, 'a colour each');
  assert.ok(await ev(() => Object.values(RBB).every(r => Object.keys(r.b).every(k => r.b[k] >= (k.startsWith('n') ? 2 : 10)))), 'at the table minimums');
  // winners stay, losers go, and nothing of yours moves
  const r = await ev(() => { const w = WALLET; RBB = {0: {t: 'pro', b: {red: 10, n5: 2}}, 2: {t: 'bad', b: {n6: 2}}, 3: {t: 'avg', b: {odd: 10}}}; const say = rbSettle(1), left = JSON.stringify([RBB[0].b, RBB[2].b, RBB[3].b]); RBB[0].b = {red: 10}; rbSettle(0); return [say, left, JSON.stringify(RBB[0].b), WALLET - w, rTotal()]; });
  assert.deepEqual(r, ['Rob -£2 · Priya +£8 · Jess +£10', '[{"red":10},{},{"odd":10}]', '{}', 0, 0]);
  await p.tap('#rspin'); await p.waitForFunction(() => !RSPIN && RHIST.length); assert.match(await ev(() => $('rmsg').textContent), /You sat this one out.*Rob .*Priya .*Jess /);
  await p.waitForFunction(() => !RBNEW); assert.ok(await chips() >= 3, 'they bet again');
  await ev(() => rmsgHide()); await p.tap('[data-k=rview][data-v=track]'); assert.ok(await ev(() => document.querySelectorAll('#tbots .rbd').length) > 0, 'numbers show on the racetrack');
  await ev(() => seatCount(0)); assert.equal(await chips(), 0, 'nobody left, no chips');
  await done();
});
