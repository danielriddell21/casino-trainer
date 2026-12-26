// Closing the app in the middle of a hand or a spin must neither lose it nor undo it.
// Run: node --test tests/resume.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import pw from './pw.mjs';
import {offSeason} from './season.mjs';

// over http, as in real life: from a file, Chromium can reload a page before it has kept what was just saved
const server = http.createServer((q, r) => {
  const f = {'/': 'index.html', '/career.js': 'career.js', '/rules.js': 'rules.js'}[q.url];
  if (!f) { r.writeHead(404).end(); return; }
  r.writeHead(200, {'content-type': (f.endsWith('js') ? 'text/javascript' : 'text/html') + ';charset=utf-8'}).end(fs.readFileSync(new URL('../' + f, import.meta.url)));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const page = `http://127.0.0.1:${server.address().port}/`;
const browser = await pw.chromium.launch();
test.after(async () => { await browser.close(); server.close(); server.closeAllConnections(); });

async function open(set = {}, more = {}) {
  const ctx = await browser.newContext({viewport: {width: 393, height: 737}, hasTouch: true, isMobile: true, reducedMotion: 'reduce'}), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await offSeason(p);
  await p.addInitScript(([set, more]) => {
    if (localStorage.getItem('ct_seeded')) { localStorage.setItem('ct_noask', '1'); return; }
    Object.entries({ct_seeded: 1, ct_noask: 1, ct_v2: 1, ct_w: 200, ct_nav: {g: 'bj', v: 'play'}, ct_set: {anim: 'off', level: 'score', explain: 'off', ...set}, ...more}).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
  }, [set, more]);
  await p.goto(page);
  return {ctx, p, errs};
}
const again = async p => { await p.reload(); await p.waitForFunction(() => typeof G === 'object' && document.readyState === 'complete'); };
const state = p => p.evaluate(() => ({w: WALLET, phase: G.phase, stake: ls('ct_stake'), hands: GS.hands, net: GS.net, hist: HS.length, dealer: hCards(G.dealer), you: G.seats.length ? you().hands.map(h => [hCards(h.cards), h.bet, h.res || '']) : []}));
// a shoe that deals these cards first
const stack = (p, cards) => p.evaluate(cards => { newShoe = () => { SHOE = hDeck('5♣'.repeat(60)).concat(hDeck(cards).reverse()); CUT = 5; SHOEDK = RULES.decks; }; }, cards);
const deal = (p, side = {}) => p.evaluate(side => { G.bet = 10; Object.assign(SIDE, side); render(); round(); }, side);
const turn = p => p.waitForFunction(() => G.phase === 'act' || G.phase === 'done' || G.phase === 'broke');

test('a hand carries on with the same cards after closing, at every move', async () => {
  const {ctx, p, errs} = await open({nbots: 0, bots: ['', '', '', '']});
  await stack(p, 'T♠T♦6♥2♣3♦K♠9♥'); // you 16 (T, 6) against T; hits: 2, 3; then the dealer has K
  await deal(p); await turn(p);
  const s = await state(p); assert.deepEqual([s.w, s.phase, s.you[0][0], s.dealer], [190, 'act', 'T♠6♥', 'T♦']);
  await again(p); await turn(p);
  const r = await state(p); assert.deepEqual([r.w, r.phase, r.you, r.dealer, r.hands], [190, 'act', s.you, s.dealer, 0]);
  await p.click('[data-k=in][data-v=H]'); await turn(p); assert.equal((await state(p)).you[0][0], 'T♠6♥2♣');
  await again(p); await turn(p); assert.equal((await state(p)).you[0][0], 'T♠6♥2♣');
  await p.click('[data-k=in][data-v=S]'); await p.waitForFunction(() => G.phase === 'done');
  const e = await state(p); assert.deepEqual([e.dealer, e.you[0][2], e.w, e.stake, e.hands, e.net, e.hist], ['T♦3♦K♠', 'Win', 210, 0, 1, 10, 1]);
  await again(p); const z = await state(p); assert.deepEqual([z.w, z.phase, z.hands], [210, 'bet', 1]);
  assert.deepEqual(errs, []); await ctx.close();
});
test('closing after a lost hand is decided does not bring the bet back', async () => {
  const {ctx, p} = await open({nbots: 0, bots: ['', '', '', ''], anim: 'on'});
  await stack(p, 'T♠T♦6♥K♠'); await deal(p); await turn(p);
  await p.click('[data-k=in][data-v=S]'); await p.waitForFunction(() => G.dealer.length === 2 || G.phase === 'done'); // the dealer has shown 20
  await again(p); await p.waitForFunction(() => G.phase === 'done');
  const e = await state(p); assert.deepEqual([e.w, e.dealer, e.hands], [190, 'T♦K♠', 1]); await ctx.close();
});
test('doubles and splits keep the money right', async () => {
  const {ctx, p} = await open({nbots: 0, bots: ['', '', '', '']});
  await stack(p, '8♠6♦8♥3♣T♣2♦T♥T♠'); await deal(p); await turn(p); // 8,8 against 6
  await p.click('[data-k=in][data-v=P]'); await turn(p); assert.equal((await state(p)).w, 180);
  await again(p); await turn(p); let s = await state(p); assert.deepEqual([s.w, s.you.length, s.you[0][0]], [180, 2, '8♠3♣']);
  await p.click('[data-k=in][data-v=D]'); await turn(p); s = await state(p); assert.deepEqual([s.w, s.you[0][0], s.you[0][1], s.you[1][0]], [170, '8♠3♣T♣', 20, '8♥2♦']);
  await again(p); await turn(p); assert.deepEqual((await state(p)).you, s.you);
  await p.click('[data-k=in][data-v=S]'); await p.waitForFunction(() => G.phase === 'done');
  s = await state(p); assert.equal(s.dealer, '6♦T♥T♠'); assert.equal(s.w, 230); await ctx.close();
});
test('side bets are paid once, whenever the app is closed', async () => {
  for (const ms of [0, 250, 900, 2200, 3600]) {
    const {ctx, p, errs} = await open({nbots: 0, bots: ['', '', '', ''], anim: 'on'});
    await stack(p, 'T♠T♦T♠2♣'); await deal(p, {pp: 5}); await p.waitForTimeout(ms); // a perfect pair: 25 to 1
    await again(p); await turn(p); const s = await state(p); assert.deepEqual([s.w, s.you[0][0]], [315, 'T♠T♠'], ms + 'ms'); assert.deepEqual(errs, []); await ctx.close();
  }
});
test('with bots, their hands come back too', async () => {
  const {ctx, p} = await open({}); await deal(p); await turn(p); const all = () => p.evaluate(() => JSON.stringify([G.phase, G.seats.map(s => [s.name, s.hands.map(h => [hCards(h.cards), h.res])]), hCards(G.dealer)]));
  if ((await state(p)).phase === 'act') { const a = await all(); await again(p); await turn(p); assert.equal(await all(), a); } await ctx.close();
});
test('a spin pays what it landed on', async () => {
  const {ctx, p, errs} = await open({anim: 'on'}); await p.evaluate(() => { rnd = () => 17; RB = {n17: 2, red: 10}; spinR(); });
  assert.equal(await p.evaluate(() => WALLET), 188); await again(p); const s = await state(p);
  assert.deepEqual([s.w, s.stake, s.hist, await p.evaluate(() => [RS.spins, RHIST[0], Object.keys(RB).length].join())], [260, 0, 1, '1,17,0']);
  await again(p); assert.equal((await state(p)).w, 260); assert.deepEqual(errs, []); await ctx.close();
});
test('a stake saved by an older version, or a damaged hand, is given back', async () => {
  for (const st of [{g: 'bj', a: 10}, {g: 'rl', a: 10}, {g: 'bj', a: 10, at: 'play', r: {seats: [], shoe: 'x'}}, {g: 'bj', a: 10, at: 'play', r: null}]) {
    const {ctx, p, errs} = await open({}, {ct_w: 190, ct_stake: st}); const s = await state(p); assert.deepEqual([s.w, s.phase, s.stake], [200, 'bet', 0]); await deal(p); await turn(p); assert.deepEqual(errs, []); await ctx.close();
  }
});
test('the table name and ID stay with this phone', async () => {
  const {ctx, p, errs} = await open();
  const r = await p.evaluate(() => { meName('Nova'); const a = ls('ct_me'), code = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(pxCode().slice(4)), c => c.codePointAt(0)))); meName('not on the list'); return {a, again: me(), code: 'ct_me' in code}; });
  assert.match(r.a.id, /^[0-9a-f]{32}$/); assert.equal(r.a.name, 'Nova'); assert.deepEqual(r.again, {id: r.a.id, name: ''}); assert.equal(r.code, false); assert.deepEqual(errs, []); await ctx.close();
});
