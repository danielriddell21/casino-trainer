// Play with friends, coming and going: codes, sharing, dropped lines, what the table says no to, and that it all fits the screen.
// Run: node --test tests/friends-joining.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {page} from './serve.mjs';
import {chip, cloud, player, stand, times} from './friends-table.mjs';
import {Room} from '../workers/tables/room.js';

test('dropping off keeps the seat, and what happened meanwhile is paid', async () => {
  times({away: 200}); const net = cloud(), a = await player(net), b = await player(net);
  await a.host(); await b.join(); await a.until(() => G.seats.length === 2);
  await a.spot(); await b.spot(); await a.deal(); await b.deal();
  await a.until(() => G.dealer.length); 
  // the guest's app is closed in the middle of the hand
  await b.p.goto(page + 'none'); await a.until(() => document.querySelector('#seats').textContent.includes('Away') || G.phase === 'done');
  await stand(a);
  await b.open(); await b.until(() => window.Friends?.on);
  const t = net.tables.get('K7PQM').t.room; await b.p.waitForTimeout(300);
  assert.equal(await b.ev(() => WALLET), t.players.find(p => p.n === 2).pot, 'the pot is what the table says'); assert.equal(await b.ev(() => ls('ct_fr').n), 2, 'the same seat');
  await b.done(); await a.done();
});

test('a dropped or silent line is dialled again by itself', async () => {
  times(); const net = cloud(), a = await player(net); await a.host();
  await net.drop('K7PQM', 0); await a.until(() => document.querySelector('#ctl').textContent.includes('Reconnecting'));
  await a.until(() => !document.querySelector('#ctl').textContent.includes('Reconnecting'));
  await a.ev(() => { const real = window.WebSocket; window.WebSocket = class extends EventTarget { close() { /* never opens */ } }; setTimeout(() => { window.WebSocket = real; }, 600); });
  await net.drop('K7PQM', 0); await a.ev(() => window.Friends.game('rl'));
  await a.until(() => [...document.querySelectorAll('.dtoast')].some(e => e.textContent.includes('Reconnecting')));
  await a.ev(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); });
  await a.p.waitForTimeout(700); await a.ev(() => { window.dispatchEvent(new Event('online')); });
  await a.until(() => !document.querySelector('#ctl').textContent.includes('Reconnecting'));
  const x = net.tables.get('K7PQM'), n = x.socks.length; x.deaf = true;
  await a.ev(() => { document.dispatchEvent(new Event('visibilitychange')); }); await a.p.waitForTimeout(300); x.deaf = false;
  await a.p.waitForTimeout(2600); assert.equal(x.socks.length, n + 1, 'no answer: a new line');
  await a.spot(); await a.deal(); await stand(a); await a.done();
});

test('a table that has gone gives an unfinished bet back, once', async () => {
  times(); const net = cloud(), a = await player(net); await a.host();
  await a.spot(3); await a.deal(); await a.until(() => G.phase === 'act' || G.phase === 'done');
  const [w, stake] = await a.ev(() => { const f = ls('ct_fr'); return [WALLET, Math.max(0, f.p - f.b)]; });
  net.tables.clear(); await a.open(); await a.until(() => !ls('ct_fr'));
  assert.equal(await a.ev(() => WALLET), w + stake); assert.equal(await a.ev(() => window.Friends.on), false);
  await a.open(); await a.p.waitForTimeout(300); assert.equal(await a.ev(() => WALLET), w + stake); await a.done();
});

test('a saved code that no table could have gives the unfinished bet back, and calls nobody', async () => {
  times(); const net = cloud(), a = await player(net, {seed: {ct_w: 300, ct_fr: {c: '../new?x=1', n: 1, b: 300, p: 340, f: 0}}});
  await a.until(() => !ls('ct_fr')); assert.equal(await a.ev(() => WALLET), 340); assert.equal(await a.ev(() => window.Friends.on), false); assert.equal(net.tables.size, 0);
  await a.done();
});

test('wrong codes, a full table and leaving', async () => {
  times(); const net = cloud(), a = await player(net, {set: {bots: ['', '', '', 'avg']}}), b = await player(net, {set: {bots: ['', 'avg', '', '']}, seed: {ct_r: {decks: 6}}});
  await b.join('AAAAA'); assert.match(await b.p.textContent('#frbad'), /isn't a table code.*try again/); assert.equal(await b.p.inputValue('#frc'), 'AAAAA', 'the code is still there to put right');
  await b.p.fill('#frc', 'ZZZZZ'); await b.p.tap('[data-k=frgo]'); await b.until(() => !$('xmod').hidden && $('frbad')?.textContent.includes('No table')); assert.equal(await b.p.inputValue('#frc'), 'ZZZZZ'); await b.p.tap('#xmod [data-k=xclose]');
  await b.p.tap('[data-k=seatadd]'); await b.p.tap('[data-k=frjoin]'); assert.equal(await b.p.locator('#frbad').count(), 0, 'asked afresh, nothing is wrong yet'); await b.p.tap('#xmod [data-k=xclose]');
  assert.equal(await b.ev(() => ls('ct_fr')), 0);
  await a.host(); await b.join('k7pqm'); await b.until(() => window.Friends.on);
  // leaving puts your own table, rules and players back, and the host keeps theirs
  await b.p.tap('#frbar'); await b.p.tap('[data-k=frleave]'); await b.until(() => !window.Friends.on);
  assert.deepEqual(await b.ev(() => G.seats.map(s => s.type)), [undefined, 'avg']); assert.equal(await b.ev(() => RULES.decks), 6); assert.equal(await b.p.locator('#frbar').count(), 0);
  await a.until(() => G.seats.length === 2);
  // the host changes the bots
  await a.p.tap('[data-k=seatadd][data-v="0"]'); await a.p.tap('[data-k=frbot][data-v="0|pro"]'); await a.until(() => G.seats.length === 3);
  await a.p.tap('#seats [data-k=seatv]'); await a.p.tap('#seatpop [data-k=seatset]'); await a.until(() => G.seats.length === 2);
  // leaving in a hand waits for it to finish
  await a.spot(); await a.deal(); await a.until(() => G.dealer.length);
  if (await a.ev(() => G.phase === 'act')) { await a.p.tap('#frbar'); await a.p.tap('[data-k=frleave]'); assert.equal(await a.ev(() => window.Friends.on), true); await a.ev(() => { document.querySelector('#ctl [data-v=S]').click(); }); await a.until(() => !window.Friends.on); }
  await a.done(); await b.done();
});

for (const size of [[375, 667], [393, 737], [430, 932], [667, 375], [852, 393], [1280, 800]]) {
  test(`fits ${size.join('x')}: five at the table, the code and the sheets`, async () => {
    times(); const net = cloud(), a = await player(net, {size, set: {bots: ['pro', 'avg', '', 'bad']}}), b = await player(net, {seed: {ct_bdg: ['Sharp', 'Natural', 'Storm 40'], ct_pin: ['bSharp', 'bNatural', 'bStorm 40'], ct_shop: {own: {'frame.diamond': 1, 'title.whale': 1}, eq: {frame: 'diamond', title: 'whale', fm: 'h'}}}});
    await a.host(); await b.join(); await a.until(() => G.seats.length === 5); await a.spot();
    const shot = async n => { if (process.env.SHOTS) { await a.p.screenshot({path: `${process.env.SHOTS}/${size[0]}-${n}.png`}); } };
    const fit = sel => a.ev(sel => [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1); }).map(e => e.outerHTML.slice(0, 80)), sel);
    const clear = () => a.ev(() => { const q = $('frbar').getBoundingClientRect(); return [...document.querySelectorAll('#seats>*,#mine,#dcards .card,#dtot')].filter(e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top; }).map(e => e.id || e.className); });
    assert.deepEqual(await fit('#ctl button,#frbar,#seats>*,#mine'), []); assert.deepEqual(await clear(), []);
    assert.equal(await a.ev(() => document.documentElement.scrollHeight <= innerHeight + 1), true);
    await shot('bet');
    await a.p.tap('#frbar'); assert.deepEqual(await fit('#seatpop .sh *'), []); await shot('sheet'); await a.p.tap('[data-k=spclose]');
    const pal = `[data-k=seatv][data-v="${await a.ev(() => G.seats.find(s => !s.p.bot && !s.you).name)}"]`, whole = () => a.ev(() => { const e = document.querySelector('#seatpop .sh'); return e.scrollHeight <= e.clientHeight + 1; });
    await a.p.tap(`#seats ${pal}`); assert.deepEqual(await fit('#seatpop .sh,#seatpop button'), []); assert.equal(await whole(), true); await shot('friend'); await a.p.tap('[data-k=bhdone]');
    await a.deal(); await b.deal(); await a.until(() => G.dealer.length); await a.p.waitForTimeout(400); assert.deepEqual(await clear(), []);
    await shot('hand');
    await stand(a, b); await a.phase('bet'); await b.phase('bet'); await a.p.tap('#g_rl'); await b.until(() => !$('xmod').hidden); await a.until(() => !$('xmod').hidden);
    assert.deepEqual(await fit('#xmod>div,#xmod button'), []); await shot('ask'); if (process.env.SHOTS) { await b.p.screenshot({path: `${process.env.SHOTS}/${size[0]}-vote.png`}); }
    await b.p.tap('#xmod [data-k=fryes]'); await a.until(() => !$('s_rp').hidden); await b.until(() => !$('s_rp').hidden); await chip(a, 'n17'); await b.ev(() => { window.RCHIP = 10; }); await chip(b, 'red'); await a.until(() => document.querySelector('#lay [data-v=red] .rbd'));
    await a.p.waitForTimeout(350); assert.deepEqual(await fit('#frbar,#rspin,#lay .cell,#s_rp .rtog button'), []); assert.equal(await a.ev(() => document.documentElement.scrollHeight <= innerHeight + 1), true);
    assert.equal(await a.ev(() => { const q = $('frbar').getBoundingClientRect(), t = document.querySelector('#s_rp .rtog').getBoundingClientRect(), l = $('rres').getBoundingClientRect(); return q.left >= l.right && q.right <= t.left && $('frbar').offsetHeight === 30; }), true, 'the code sits between the last number and the views');
    await shot('wheel'); await a.p.tap('#frbar'); assert.deepEqual(await fit('#seatpop .sh'), []); await shot('who'); await a.p.tap(`#seatpop ${pal}`); assert.deepEqual(await fit('#seatpop .sh,#seatpop button'), []); assert.equal(await a.p.locator('#seatpop [data-k=bhspot]').count(), 0, 'only the card at roulette'); await shot('friend-rl'); await a.p.tap('[data-k=spclose]');
    await a.done(); await b.done();
  });
}

test('sharing the code: the share sheet, the clipboard, or just the code', async () => {
  times(); const net = cloud(), a = await player(net); await a.host();
  const share = async f => { await a.ev(f); await a.ev(() => { document.querySelectorAll('.dtoast').forEach(t => t.remove()); }); await a.p.tap('#frbar'); await a.p.tap('[data-k=frshare]'); await a.p.waitForTimeout(100); await a.p.tap('[data-k=spclose]'); return a.ev(() => [window.shared, document.querySelector('.dtoast')?.innerText ?? '']); };
  assert.match((await share(() => { navigator.share = async x => { window.shared = x.text; throw new Error('closed'); }; }))[0], /K7PQM$/);
  assert.match((await share(() => { navigator.share = undefined; Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async t => { window.shared = t; }}}); }))[1], /Code copied/);
  assert.match((await share(() => { navigator.clipboard.writeText = async () => { throw new Error('no'); }; }))[1], /Your code is K7PQM/);
  await a.done();
});

test('the debug screen tells whether the table server answers, opens no table and never says your code', async () => {
  const net = cloud(), a = await player(net);
  const report = () => a.ev(async () => (await window.Friends.report()).map(f => f.join(' ')).join(', ').toLowerCase());
  assert.equal(await report(), 'server answers, seat none, its line down, tries 0');
  assert.equal(net.tables.size, 0);
  await a.host();
  assert.equal(await report(), 'server answers, seat taken, its line up, tries 0');
  // somebody has that very table
  await net.make('ZZZZZ');
  assert.match(await report(), /^server answers/);
  const socket = f => a.ev(f => { window.Real ??= WebSocket; window.WebSocket = class { constructor() { if (f) setTimeout(() => this.onclose({code: f})); } send() {} close() {} }; }, f);
  await socket(1006);
  assert.match(await report(), /^server hung up, 1006/);
  await socket(0);
  assert.match(await report(), /^server silent/);
  await a.ev(() => { window.WebSocket = window.Real; });
  await a.done();
});

test('when a table cannot be opened, it says why', async () => {
  times(); const net = cloud();
  for (const [answer, says] of [[{status: 429, body: ''}, /That is a lot of tables/], [{status: 500, body: ''}, /Couldn't open a table/], [null, /Couldn't open a table/]]) {
    const a = await player(net); await a.p.route('**/t/new', r => answer ? r.fulfill({...answer, headers: {'Access-Control-Allow-Origin': '*'}}) : r.abort());
    await a.p.tap('[data-k=seatadd]'); await a.p.tap('[data-k=frhost]'); await a.p.locator('.dtoast', {hasText: says}).waitFor();
    assert.equal(await a.ev(() => window.Friends.on), false); a.errs.length = 0; await a.done();
  }
  const a = await player(net); await a.p.route('**/t/new', async r => { await new Promise(ok => { setTimeout(ok, 1000); }); await r.fallback(); });
  await a.p.tap('[data-k=seatadd]'); await a.p.tap('[data-k=frhost]'); await a.p.locator('.dtoast', {hasText: 'Opening a table'}).waitFor(); await a.until(() => window.Friends.on); await a.done();
});

test('a hand of your own is finished before you sit down, and chips put down are there after a restart', async () => {
  times(); const net = cloud(), a = await player(net), b = await player(net, {set: {anim: 'fast'}});
  await a.host(); await a.spot(2); await a.until(() => ls('ct_fr').b >= 0); await a.p.waitForTimeout(300);
  await a.open(); await a.until(() => window.Friends.on);
  await a.until(() => G.bet === 20);
  await b.ev(() => { window.draw = () => ({r: '5', s: '♠'}); G.bet = 10; render(); round(); }); await b.phase('act');
  await b.ev(() => window.Friends.tap('frjoin', '')); await b.p.fill('#frc', 'K7PQM'); await b.p.tap('[data-k=frgo]');
  await b.p.waitForTimeout(700);
  assert.deepEqual(await b.ev(() => [window.Friends.on, G.phase]), [false, 'act']);
  await b.ev(() => give('S')); await b.until(() => window.Friends.on);
  assert.equal(await b.ev(() => GS.hands), 1);
  await a.done(); await b.done();
});

test('the table says no, or goes: every reason is said, and an unfinished bet comes back', async t => {
  t.mock.method(Room.prototype, 'draw', () => ({r: '5', s: '♠'})); // the table deals: a blackjack would end the hand before the bet can be left unfinished
  times(); const said = (x, t) => x.until(t => [...document.querySelectorAll('.dtoast,#xmod')].some(e => !e.hidden && e.textContent.includes(t)), t);
  const sock = net => net.tables.get('K7PQM').socks.findLast(s => !s.shut);
  for (const [code, why, says] of [[4000, '', 'open on another screen'], [4001, 'table full', 'That table is full'], [4001, 'join', "Couldn't join that table"], [4002, '', 'open it again to update'], [4004, '', 'Your table has closed']]) {
    const net = cloud(), a = await player(net); await a.host();
    if (code === 4004) { await a.spot(2); await a.deal(); await a.until(() => WALLET < 200 && ls('ct_fr').p > ls('ct_fr').b); }
    sock(net).ws.close({code, reason: why});
    await said(a, says); await a.until(() => !window.Friends.on);
    assert.equal(await a.ev(() => WALLET), 200, says);
    a.errs.length = 0; await a.done();
  }
});

test('the table keeps its own rules and half back; a move it missed is asked for again', async () => {
  times({turn: 60000}); const net = cloud(), a = await player(net); await a.host();
  const said = t => a.until(t => [...document.querySelectorAll('.dtoast')].some(e => e.textContent.includes(t)), t);
  await a.ev(() => { $('r_dk').value = 2; $('r_dk').onchange(); }); await said('A shared table has its own rules');
  assert.equal(await a.ev(() => $('r_dk').value), '8');
  await a.ev(() => { $('zr').value = '0'; $('zr').onchange(); }); assert.equal(await a.ev(() => $('zr').value), '1');
  const s = net.tables.get('K7PQM').socks.at(-1), no = why => s.ws.send(JSON.stringify({no: why}));
  for (let i = 0; i < 20 && !await a.ev(() => G.phase === 'act'); i++) { await a.phase('bet'); await a.spot(1); await a.deal(); await a.until(() => ['act', 'done'].includes(G.phase)); }
  s.t0 = 1; net.tables.get('K7PQM').deaf = true;
  await a.ev(() => document.querySelector('#ctl [data-v=S]').click()); await a.until(() => G.phase !== 'act');
  net.tables.get('K7PQM').deaf = false; no('not your turn'); await a.phase('act');
  await a.ev(() => document.querySelector('#ctl [data-v=S]').click()); await a.until(() => ['done', 'bet'].includes(G.phase));
  const n = net.tables.get('K7PQM').socks.length; await a.phase('bet'); no('not at this table');
  await a.p.waitForTimeout(600); assert.ok(net.tables.get('K7PQM').socks.length > n, 'it sits down again');
  await a.done();
});
