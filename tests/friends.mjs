// Play with friends at blackjack: hands at a shared table, bots, and betting behind.
// Run: node --test tests/friends.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardsOf, cloud, player, stand, times} from './friends-table.mjs';

test('without a shared table nothing starts by itself, with bots or without', async () => {
  const net = cloud(), a = await player(net, {set: {bots: ['pro', 'bad', '', ''], ride: 'auto', friends: 'off'}});
  assert.equal(await a.ev(() => 'friends' in ls('ct_set')), false, 'the old switch is cleaned up');
  await a.spot(2); await a.ev(() => { NAV.g = 'rl'; show(); placeR('n7'); }); const was = await a.ev(() => JSON.stringify([WALLET, RB, G.phase, G.bet, RHIST]));
  await a.p.clock.install(); await a.p.clock.runFor(120000); assert.equal(await a.ev(() => JSON.stringify([WALLET, RB, G.phase, G.bet, RHIST])), was);
  await a.done();
});

test('two friends play a hand: same cards, both pots right, and it counts as a normal hand', async () => {
  times({pay: 5000}); const net = cloud(), a = await player(net, {seed: {ct_r: {decks: 6, h17: true}}, set: {bots: ['', 'pro', '', '']}}), b = await player(net, {seed: {ct_w: 500}, set: {anim: 'on'}});
  await a.host(); await b.join(); await b.until(() => window.Friends.on);
  await a.until(() => G.seats.length === 3); assert.deepEqual(await a.names(), ['You', 'Player 2', 'Marcus']); assert.deepEqual(await b.names(), ['You', 'Player', 'Marcus'], 'the host sits first');
  assert.equal(await a.ev(() => RULES.decks), 8, 'the table has its own rules'); assert.equal(await a.ev(() => ls('ct_r').decks), 6);
  await a.spot(2); await b.spot(3); await a.until(() => document.querySelector('#seats').textContent.includes('£30'));
  await a.ev(() => { window.heard = []; const real = sfx; window.sfx = k => { heard.push(k); real(k); }; });
  await a.deal(); await a.until(() => document.querySelector('#ctl').textContent.includes('Waiting')); await b.deal();
  await a.until(() => ['act', 'busy', 'done'].includes(G.phase) && G.dealer.length);
  await stand(a, b);
  assert.ok(await a.ev(() => heard.includes('good') || isNat(you(), you().hands[0])), 'your turn chimes');
  assert.equal(await cardsOf(a), await cardsOf(b));
  for (const [x, w] of [[a, 200], [b, 500]]) {
    const r = await x.ev(() => [WALLET, HS[0][2], HS.length, GS.hands, ls('ct_w'), ls('ct_fr').b]);
    assert.equal(r[0], w + r[1]); assert.deepEqual(r.slice(2, 4), [1, 1]); assert.equal(r[4], r[0]); assert.equal(r[5], r[0]);
  }
  await a.phase('bet'); await b.phase('bet'); assert.equal(await a.ev(() => G.dealer.length), 0);
  await a.done(); await b.done();
});

test('fifty hands with every move: the pot always matches the table', async () => {
  times({pay: 60, bot: 5}); const net = cloud(), a = await player(net, {seed: {ct_w: 5000}}), b = await player(net, {seed: {ct_w: 5000}});
  await a.host(); await b.join(); await a.until(() => G.seats.length === 2);
  for (const x of [a, b]) {
    await x.ev(() => { setInterval(() => {
      if (G.phase === 'bet' && !document.querySelector('#ctl').textContent.includes('Reconn')) { G.bet = 0; Object.assign(SIDE, {pp: 0, top: 0, t3: 0}); document.querySelector('[data-k=bchip][data-v="10"]').click(); for (const k of ['main', 'pp', 't3', 'top']) { document.querySelector(`[data-k=spot][data-v=${k}]`)?.click(); } document.querySelector('#ctl [data-k=deal]')?.click(); }
      else if (G.phase === 'act') { const L = [...document.querySelectorAll('#ctl [data-k=in]:not([disabled])')]; (L.find(e => e.dataset.v === 'P') || L[Math.floor(Math.random() * L.length)]).click(); }
    }, 15); });
  }
  await a.p.waitForFunction(() => GS.hands >= 50, null, {timeout: 60000});
  const n = await a.ev(() => [HS.length, GS.hands, new Set(HS.map(r => r[3].length)).size, HS.reduce((t, r) => t + r[2], 0) + 5000 - WALLET, ls('ct_fr').p - WALLET]);
  assert.equal(n[0], n[1]); assert.ok(n[2] > 1, 'some hands were split');
  // between hands these are 0; mid-hand the stake is out on the table
  await a.p.waitForFunction(() => Math.abs(HS.reduce((t, r) => t + r[2], 0) + 5000 - WALLET) < .01, null, {timeout: 20000, polling: 5});
  await a.done(); await b.done();
});

test('betting behind a friend and a bot: every pot stays right, and pins show on their card', async () => {
  times({pay: 700, bot: 1}); const net = cloud(), seed = {ct_bdg: ['Sharp', 'Natural'], ct_pin: ['bSharp', 'bNatural', 't3', 'bNo such badge']};
  const a = await player(net, {set: {bots: ['pro', '', '', '']}, seed: {...seed, ct_w: 5000}}), b = await player(net, {seed: {ct_w: 5000}});
  await a.ev(() => { SHOP.eq.frame = 'gold'; SHOP.eq.title = 'shark'; SHOP.eq.fd = 'logo'; }); await a.host(); await b.join(); await b.until(() => window.Friends.on && G.seats.length === 3);
  // a's card on b's phone: what they wear and pin, and nothing b's phone doesn't know
  const boss = await a.ev(() => me().name || 'Player'), put = (n, k) => b.p.tap(`[data-k=${k}]`);
  await b.p.tap(`#seats [data-v="${boss}"]`); assert.match(await b.p.textContent('#seatpop .pcv'), /Host.*Card Shark/s); assert.equal(await b.p.getAttribute('#seatpop .pcv', 'data-sframe'), 'gold');
  assert.deepEqual(await b.ev(() => [...document.querySelectorAll('#seatpop .pin')].map(e => e.getAttribute('aria-label'))), ['Sharp', 'Natural'], 'a career trophy stays a secret');
  await put(0, 'spin'); assert.match(await b.p.textContent('#seatpop .pvs'), /Sharp95% right moves/); assert.equal(await b.p.locator('#seatpop [data-k=seatset]').count(), 0, 'a guest removes nobody');
  await a.ev(() => { pinSet('bNatural'); }); await b.until(() => document.querySelectorAll('#seatpop .pin').length === 1);
  await b.p.tap('#seatpop [data-k=bhchip][data-v="10"]'); await b.p.tap('#seatpop [data-k=bhspot][data-v=main]'); await b.p.tap('#seatpop [data-k=bhspot][data-v=pp]'); await b.p.tap('[data-k=bhdone]');
  const room = net.tables.get('K7PQM').t, server = () => room.room.people().map(p => p.bets);
  await b.until(() => tbT() === 20); assert.deepEqual(server()[1], {'b1.main': 10, 'b1.pp': 10});
  // the host sits out, so what was behind them comes back
  await a.deal(); await b.deal(); await b.until(() => G.phase === 'bet' && !tbT() && WALLET === 5000 || /came back/.test(document.body.textContent));
  await b.until(() => G.phase === 'bet' && WALLET === 5000);
  for (let i = 0; i < 25; i++) {
    await Promise.all([a, b].map(x => x.until(() => G.phase === 'bet')));
    await a.spot(); await b.ev(([boss, i]) => {
      const other = G.seats.find(s => !s.you && s.name !== boss).name, put = (n, k) => { showSeat(n); document.querySelector(`#seatpop [data-k=bhspot][data-v=${k}]`).click(); };
      document.querySelector('#ctl [data-k=clr]')?.click(); globalThis.CHIPB = 25; put(other, 'main'); put(boss, 'main'); put(boss, 't3'); if (i % 2) { put(boss, 'pp'); CHIPB = 10; document.querySelector('[data-k=spot][data-v=main]').click(); }
      document.querySelector('#seatpop [data-k=bhdone]').click();
    }, [boss, i]);
    await a.deal(); await b.deal(); await stand(a, b);
    const at = async x => x.ev(() => [WALLET, ls('ct_fr').b, ls('ct_w')]);
    for (const x of [a, b]) { const [w, s, saved] = await at(x); assert.equal(w, s, 'the phone and the table agree'); assert.equal(saved, w); }
    assert.match(await b.ev(() => G.sideMsg), new RegExp(`Behind ${boss}: `));
  }
  assert.equal(await b.ev(() => HS.length), room.room.round - 1, 'every hand is saved once; the first was sat out');
  await a.done(); await b.done();
});

test('everyone sees the host’s table, and keeps their own chips', async () => {
  times(); const net = cloud(), a = await player(net), b = await player(net);
  await a.ev(() => { SHOP.eq.felt = 'navy'; SHOP.eq.cb = 'wrap'; shopApply(); }); await b.ev(() => { SHOP.eq.chips = 'noir'; shopApply(); });
  const own = await b.ev(() => ({...document.body.dataset}));
  await a.host(); await b.join(); await b.until(() => window.Friends.on);
  assert.deepEqual(await b.ev(() => [document.body.dataset.sfelt, document.body.dataset.scb, document.body.dataset.schips]), ['navy', 'wrap', 'noir']);
  await b.p.tap('#frbar'); await b.p.tap('[data-k=frleave]'); await b.until(() => !window.Friends.on);
  assert.deepEqual(await b.ev(() => ({...document.body.dataset})), own); await a.done(); await b.done();
});

test('the coach still checks your move, and running out of time stands', async () => {
  times({turn: 1500}); const net = cloud(), a = await player(net, {set: {level: 'coach'}}), b = await player(net); await a.host(); await b.join(); await a.until(() => G.seats.length === 2);
  for (let i = 0; i < 8; i++) {
    await a.phase('bet'); await b.phase('bet'); await a.spot(); await a.ev(() => { document.querySelector('#ctl [data-k=deal]').click(); }); await b.deal();
    await a.until(() => ['act', 'done'].includes(G.phase)); if (await a.ev(() => G.phase === 'done')) continue;
    const bad = await a.ev(() => { const o = G.opts, k = Object.keys(o).find(x => o[G.best] - o[x] > .02); document.querySelector(`#ctl [data-v=${k}]`).click(); return k; });
    await a.until(() => G.phase === 'confirm'); assert.ok(bad);
    await a.p.waitForFunction(() => G.phase === 'done' || G.phase === 'bet', null, {timeout: 8000}); assert.equal(await a.ev(() => $('tpan').hidden), true, 'the question goes when time is up');
    await a.done(); await b.done(); return;
  }
  assert.fail('never got a turn');
});

test('asking for things in the middle of a hand: they wait until it is over', async () => {
  times({pay: 1500}); const net = cloud(), a = await player(net), b = await player(net);
  await a.host(); await b.join(); await a.until(() => G.seats.length === 2);
  await a.spot(1); await b.spot(1); await a.deal(); await b.deal();
  await a.until(() => ['act', 'busy'].includes(G.phase) && G.dealer.length);
  const said = (x, t) => x.until(t => [...document.querySelectorAll('.dtoast')].some(e => e.textContent.includes(t)), t);
  assert.equal(await a.ev(() => window.Friends.game('rl')), true);
  await said(a, 'Your friends are asked after this hand');
  assert.equal(await a.ev(() => window.Friends.tap('again', '') && G.bet > 0), true, 'the next hand comes by itself');
  await b.ev(() => window.Friends.tap('frleave', ''));
  await said(b, 'You leave after this hand');
  for (const x of [a, b]) await x.ev(() => { setInterval(() => { if (G.phase === 'act') document.querySelector('#ctl [data-v=S]')?.click(); }, 30); });
  await b.until(() => !window.Friends.on);
  assert.equal(await b.ev(() => GS.hands), 1, 'the hand still counts');
  await a.done(); await b.done();
});
