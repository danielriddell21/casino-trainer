// Play with friends at roulette: changing game, one wheel for everyone, and bets the table takes or refuses.
// Run: node --test tests/friends-wheel.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {page} from './serve.mjs';
import {chip, cloud, player, times, toWheel} from './friends-table.mjs';

test('the host asks to change game: yes moves everyone, no and Cancel move nobody', async () => {
  times({calm: 300}); const net = cloud(), a = await player(net), b = await player(net), c = await player(net); await a.host(); await b.join(); await c.join(); await a.until(() => G.seats.length === 3);
  await b.spot(); await a.p.tap('#g_rl'); for (const x of [a, b, c]) { await x.until(() => !$('xmod').hidden); }
  assert.match(await a.p.textContent('#xmod'), /Asking your friends.*1 of 3 said yes.*Cancel/s); assert.match(await b.p.textContent('#xmod'), /Change to roulette\?.*No, stay.*Yes, change/s);
  assert.equal(await a.ev(() => NAV.g), 'bj', 'nothing moves before the answer');
  await a.p.tap('#xmod [data-k=frstay]'); for (const x of [a, b, c]) { await x.until(() => $('xmod').hidden); }
  await a.p.tap('#g_rl'); await b.p.tap('#xmod [data-k=frno]'); await b.until(() => $('xmod').hidden); await a.until(() => !$('xmod').hidden); await c.p.tap('#xmod [data-k=frno]');
  await a.until(() => $('xmod').hidden && document.body.textContent.includes('Not enough said yes')); assert.equal(await c.ev(() => window.Friends.at), 'bj');
  await a.p.waitForTimeout(400); await a.p.tap('#g_rl'); await b.p.tap('#xmod [data-k=fryes]');
  for (const x of [a, b, c]) { await x.until(() => window.Friends.at === 'rl' && !$('s_rp').hidden && $('xmod').hidden); }
  assert.deepEqual(await b.ev(() => [WALLET, G.bet, rTotal()]), [200, 0, 0], 'chips came back');
  for (const x of [a, b, c]) { await x.done(); }
});

test('a guest who wants the other game is asked to leave, and Practice stays free', async () => {
  times(); const net = cloud(), a = await player(net), b = await player(net); await a.host(); await b.join(); await b.until(() => window.Friends.on);
  await b.p.tap('#g_rl'); assert.match(await b.p.textContent('#xmod'), /Leave your table\?/); await b.p.tap('#xmod [data-k=xclose]'); assert.equal(await b.ev(() => NAV.g), 'bj');
  await b.ev(() => { NAV.v = 'prac'; show(); }); await b.p.tap('#g_rl'); assert.deepEqual(await b.ev(() => [NAV.g, $('xmod').hidden]), ['rl', true]);
  await b.ev(() => { NAV.v = 'play'; show(); }); assert.equal(await b.ev(() => NAV.g), 'bj', 'back at the table');
  await b.p.tap('#g_rl'); await b.p.tap('#xmod [data-k=frout]'); await b.until(() => !window.Friends.on && NAV.g === 'rl'); assert.equal(await b.p.locator('#frbar').count(), 0);
  await a.until(() => G.seats.length === 1); await a.p.tap('#g_rl'); await a.until(() => NAV.g === 'rl'); assert.equal(await a.ev(() => $('xmod').hidden), true, 'nobody to ask');
  await a.done(); await b.done();
});

test('one wheel for everyone: the same number, chips in their own colours, and both pots right', async () => {
  times({look: 2500}); const net = cloud(), a = await player(net, {seed: {ct_c2: '#1f9aa0'}, set: {bots: ['', 'pro', '', ''], partage: false}}), b = await player(net, {seed: {ct_c2: '#1f9aa0', ct_w: 500}, set: {partage: false, xdrop: 'on'}});
  await a.host(); await b.join(); await a.until(() => G.seats.length === 3); await toWheel(a, b);
  await chip(a, 'n17'); await chip(a, 'n17'); await b.ev(() => { window.RCHIP = 10; }); await chip(b, 'red'); await chip(b, 'm1-2');
  await a.until(() => document.querySelector('#lay [data-v=red] .rbd')); await b.until(() => document.querySelector('#lay [data-v=n17] .rbd'));
  const two = x => x.ev(() => Friends.others().map(o => [o.name, o.c2]).concat([['me', Friends.c2]])), A = await two(a), B = await two(b);
  assert.equal(A.find(q => q[0] === 'me')[1], '#1f9aa0', 'the host keeps the colour both like'); assert.equal(A.find(q => q[0] === 'Player 2')[1], B.find(q => q[0] === 'me')[1]); assert.equal(new Set(A.map(q => q[1])).size, 3);
  assert.deepEqual(await b.ev(() => [SET.partage, ls('ct_set').partage]), [true, false], 'the table gives half back; your own setting is kept');
  await a.p.tap('#rspin'); await a.until(() => $('rspin').textContent === 'Waiting…' && $('rspin').disabled); await chip(a, 'n3'); assert.equal(await a.ev(() => rTotal()), 4, 'ready: no more bets');
  await b.p.tap('#rspin'); for (const x of [a, b]) { await x.until(() => RS.spins === 1); }
  const n = net.tables.get('K7PQM').t.room.n, res = x => x.ev(() => [RHIST[0], RHIST.length, WALLET, RS.net, HS.length, ls('ct_w'), ls('ct_fr').b]);
  for (const [x, w] of [[a, 200], [b, 500]]) { const r = await res(x); assert.deepEqual([r[0], r[1], r[4]], [n, 1, 1]); assert.equal(r[2], w + r[3]); assert.equal(r[5], r[2]); assert.equal(r[6], r[2]); }
  await a.until(() => !$('rspin').disabled); for (const [x, w] of [[a, 200], [b, 500]]) { const r = await res(x); assert.equal(r[2], w + r[3], 'and it is not paid twice'); }
  await b.ev(() => { rmsgHide(); }); await b.p.tap('#frbar'); assert.match(await b.p.textContent('#seatpop'), /You.*Player.*Host.*Marcus/s); await b.p.tap('[data-k=frleave]'); await b.until(() => !window.Friends.on);
  assert.deepEqual(await b.ev(() => [SET.partage, Object.keys(RBB).length, $('rspin').disabled]), [false, 0, false]);
  await a.done(); await b.done();
});

test('the wheel spins by itself: forty spins, sitting out or in, and the pots always match', async () => {
  times({bet: 260, spin: 60, look: 120}); const net = cloud(), a = await player(net, {seed: {ct_w: 5000}, set: {ride: 'auto'}}), b = await player(net, {seed: {ct_w: 5000}});
  await a.host(); await b.join(); await a.until(() => G.seats.length === 2); times({bet: 9000, spin: 60, look: 120}); await a.phase('bet'); await toWheel(a, b); times({bet: 260, spin: 60, look: 120});
  await chip(a, 'n5'); await b.ev(() => { let k = 0; setInterval(() => { if (!rTotal() && ++k % 3) { window.RCHIP = 10; placeR('red'); placeR('n0'); } }, 90); });
  const room = net.tables.get('K7PQM').t.room; for (let i = 0; i < 400 && room.round < 40; i++) { await new Promise(r => { setTimeout(r, 100); }); }
  assert.ok(room.round >= 40, 'only ' + room.round); times({bet: 60000}); await a.p.waitForTimeout(900);
  for (const x of [a, b]) { const r = await x.ev(() => [WALLET, RS.net, RS.spins, HS.length]); assert.equal(r[0], 5000 + r[1], JSON.stringify(r)); assert.equal(r[2], r[3]); assert.ok(r[2] > 10, JSON.stringify(r)); }
  await a.done(); await b.done();
});

test('chips left down play again, unless you have walked away', async () => {
  times({bet: 1200, spin: 60, look: 150, pay: 150}); const net = cloud(), a = await player(net, {set: {ride: 'auto', bots: ['pro', '', '', '']}}), room = () => net.tables.get('K7PQM').t.room, mine = () => room().people()[0].bets; await a.host();
  const next = async () => { const n = room().round; for (let i = 0; i < 200 && (room().round === n || room().phase !== 'bet'); i++) { if (room().phase === 'act' && room().turn.n > 0) { await a.ev(() => { document.querySelector('#ctl [data-v=S]')?.click(); }); } await new Promise(r => { setTimeout(r, 20); }); } await a.p.waitForTimeout(500); };
  await a.phase('bet'); await a.spot(); await next(); assert.deepEqual(mine(), {main: 10}); await a.ev(() => { Friends.away = -1; }); await next(); assert.deepEqual([mine(), await a.ev(() => G.bet)], [{}, 0]);
  await a.ev(() => { Friends.away = 1e6; }); await a.p.tap('#g_rl'); await a.until(() => NAV.g === 'rl'); await chip(a, 'n5'); await next(); assert.deepEqual(mine(), {n5: 2});
  await a.ev(() => { Friends.away = -1; }); await next(); assert.deepEqual([mine(), await a.ev(() => rTotal())], [{}, 0]); await a.done();
});

test('closing the app in the middle of a spin: it is paid once, and the seat is kept', async () => {
  times({spin: 1500, look: 1500}); const net = cloud(), a = await player(net), b = await player(net); await a.host(); await b.join(); await a.until(() => G.seats.length === 2); await toWheel(a, b);
  for (const k of ['red', 'n1', 'n2']) { await b.ev(() => { window.RCHIP = 10; }); await chip(b, k); } await a.p.tap('#rspin'); await b.ev(() => { $('rspin').click(); }); await b.until(() => ls('ct_fr').p > ls('ct_fr').b || RS.spins);
  await b.p.goto(page + 'none'); await a.until(() => RS.spins === 1 || RHIST.length === 1); await b.open(); await b.until(() => window.Friends?.on && !$('s_rp').hidden);
  await b.until(() => !$('rspin').disabled); const p = net.tables.get('K7PQM').t.room.players.find(x => x.n === 2); assert.equal(await b.ev(() => WALLET), p.pot); assert.equal(await b.ev(() => ls('ct_fr').n), 2);
  assert.equal(await b.ev(() => HS.length), 1); assert.equal(await b.ev(() => 200 + RS.net), p.pot);
  await a.done(); await b.done();
});

test('the host adds a bot from the roulette sheet, and a big bet still asks first', async () => {
  times(); const net = cloud(), a = await player(net, {seed: {ct_w: 200}, set: {level: 'coach'}}); await a.host(); await toWheel(a);
  await a.p.tap('#frbar'); await a.p.tap('#seatpop [data-k=seatadd]'); await a.p.tap('[data-k=frbot][data-v$="|pro"]'); await a.until(() => G.seats.length === 2);
  await a.p.tap('#frbar'); await a.p.tap('#seatpop button[data-k=seatadd]'); await a.p.locator('#seatpop .srw', {hasText: 'Remove'}).waitFor(); await a.p.tap('[data-k=spclose]');
  await a.ev(() => { rmsgHide(); window.RCHIP = 100; placeR('red'); }); await a.p.tap('#rspin'); await a.p.locator('[data-k=rbigok]').tap(); await a.until(() => RS.spins === 1); await a.done();
});

test('a bet the table refuses comes off again', async () => {
  times(); const net = cloud(), a = await player(net); await a.host();
  const say = why => a.ev(why => { document.querySelectorAll('.dtoast').forEach(t => t.remove()); window.LINE.dispatchEvent(new MessageEvent('message', {data: JSON.stringify({no: why})})); return [...document.querySelectorAll('.dtoast')].map(t => t.innerText).join(); }, why);
  await a.ev(() => { const send = WebSocket.prototype.send; WebSocket.prototype.send = function (x) { window.LINE = this; return send.call(this, x); }; });
  await a.spot(); await a.until(() => window.LINE);
  assert.match(await say('not enough chips'), /only knows the £/); assert.equal(await a.ev(() => G.phase), 'bet');
  assert.match(await say('they just said no'), /They just said no/);
  await toWheel(a); await chip(a, 'n5'); await a.ev(() => { window.RB = {...RB, n7: 5}; });
  assert.match(await say('not enough chips'), /only knows the £/); assert.equal(await a.ev(() => 'n7' in RB), false, 'back to what the table has');
  await a.done();
});

test('tapping faster than the table allows: it catches up with your chips by itself, at both games', async () => {
  times({bet: 60000}); const net = cloud(), a = await player(net); await a.host();
  const there = async b => { for (let i = 0; i < 60 && JSON.stringify(net.tables.get('K7PQM').t.room.players[0].bets) !== JSON.stringify(b); i++) { await a.p.waitForTimeout(100); } assert.deepEqual(net.tables.get('K7PQM').t.room.players[0].bets, b); };
  await a.spot();
  await a.ev(async () => { for (let i = 0; i < 105; i++) { for (const k of ['[data-k=spot][data-v=main]', '[data-k=bundo]']) { document.querySelector(k).click(); await new Promise(r => { setTimeout(r); }); } } document.querySelector('[data-k=spot][data-v=main]').click(); });
  await there({main: 20}); assert.equal(await a.ev(() => G.bet), 20);
  await a.p.waitForTimeout(2500); await toWheel(a); // one more message each second
  await a.ev(() => { for (let i = 0; i < 210; i++) { globalThis.RB = {red: 10 + i % 2}; renderR(); } });
  await there({red: 11}); assert.deepEqual(await a.ev(() => RB), {red: 11});
  await a.done();
});

test('a call bet at a shared wheel is paid as one, asking to change game waits for the spin, and a dropped line shows on the button', async () => {
  times({spin: 2500, look: 1500}); const net = cloud(), a = await player(net); await a.host(); await toWheel(a);
  await a.ev(() => { placeGroup([['n26', 5], ['m0-3', 5]], 'Zero', 'zero'); }); assert.equal(await a.ev(() => rTotal()), 10);
  await a.p.tap('#rspin'); await a.until(() => $('rspin').textContent.includes('Spinning'));
  assert.equal(await a.ev(() => window.Friends.game('bj')), true);
  await a.until(() => [...document.querySelectorAll('.dtoast')].some(e => e.textContent.includes('You change game after this spin')));
  await a.until(() => RS.spins === 1); await a.until(() => NAV.g === 'bj' && window.Friends.at !== 'rl');
  const pot = net.tables.get('K7PQM').t.room.people()[0].pot; assert.equal(await a.ev(() => WALLET), pot); assert.equal(await a.ev(() => 200 + RS.net), pot);
  await toWheel(a); await net.drop('K7PQM', 0); await a.until(() => { renderR(); return $('rspin').textContent.includes('Reconnecting'); });
  await a.until(() => !$('rspin').textContent.includes('Reconnecting'));
  await a.done();
});
