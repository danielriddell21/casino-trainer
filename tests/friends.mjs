// Play with friends: phones at one shared table, through the real table server (workers/tables/worker.js) running here instead of at Cloudflare.
// Run: node --test tests/friends.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import pw from './pw.mjs';
import {page} from './serve.mjs';
import {phone} from './app.mjs';
import {Room, TIME} from '../workers/tables/room.js';

globalThis.WebSocketRequestResponsePair ??= class { constructor(ask, answer) { Object.assign(this, {ask, answer}); } };
const {Table} = await import('../workers/tables/worker.js');
const REAL = {...TIME};
const times = (t = {}) => Object.assign(TIME, REAL, {bot: 60, pay: 900, grace: 200, look: 700, spin: 500}, t);

const browser = await pw.chromium.launch();
test.after(() => browser.close());

// ---------- Cloudflare's part: one Table for each code, its storage, its connections and its alarm
class Sock {
  att = null;
  constructor(ws) { this.ws = ws; }
  send(x) { this.ws.send(x); }
  close(code, reason) { this.shut = true; this.ws.close({code, reason}); }
  serializeAttachment(a) { this.att = a; }
  deserializeAttachment() { return this.att; }
}
function cloud() {
  const tables = new Map(); let made = 0;
  const CODES = ['K7PQM', 'BCD23'];
  const make = async code => {
    const kv = new Map(), socks = []; let t = null, timer = 0;
    t = new Table({
      setWebSocketAutoResponse() { /* the route below answers pings */ }, blockConcurrencyWhile: f => f(), getWebSockets: () => socks.filter(s => !s.shut),
      storage: {
        get: async k => kv.get(k), put: async (k, v) => { kv.set(k, structuredClone(v)); }, deleteAll: async () => { kv.clear(); },
        setAlarm: async at => { clearTimeout(timer); timer = setTimeout(() => t.alarm(), Math.max(0, at - Date.now())); timer.unref(); },
      },
    });
    await t.fetch(new Request('https://table/make'));
    const x = {t, socks, deaf: false}; tables.set(code, x); return x;
  };
  const wire = async p => {
    await p.route('**/t/new', async r => { const code = CODES[made++]; await make(code); await r.fulfill({json: {code, proto: 3}, headers: {'Access-Control-Allow-Origin': '*'}}); });
    await p.routeWebSocket(/workers\.dev/, ws => {
      const x = tables.get(ws.url().slice(-5));
      if (!x) { ws.close({code: 4004, reason: 'no such table'}); return; }
      const s = new Sock(ws); x.socks.push(s);
      ws.onMessage(async m => { if (x.deaf) { return; } if (m === 'ping') { ws.send('pong'); } else { await x.t.webSocketMessage(s, m); } });
      ws.onClose(async () => { s.shut = true; await x.t.webSocketClose(s); });
    });
  };
  // the line drops without a word, as when an iPhone puts the app to sleep
  const drop = async (code, i) => { const x = tables.get(code), s = x.socks.filter(q => !q.shut)[i]; s.shut = true; s.ws.close({code: 1011, reason: ''}); await x.t.webSocketClose(s); };
  return {wire, tables, drop, make};
}

async function player(net, {set = {}, seed = {}, size = [393, 737]} = {}) {
  const {p, ev, errs, done} = await phone(browser, {
    size, timeout: 6000, load: false, store: {ct_noask: 1, ct_v2: 1, ct_pmig: 1, ct_w: 200, ct_set: {anim: 'off', explain: 'off', level: 'clean', bots: ['', '', '', ''], ...set}, ...seed},
  });
  p.on('console', m => { if (m.type() === 'error' && !/404|vibrate/.test(m.text())) errs.push(m.text()); });
  await net.wire(p);
  const until = (f, a) => p.waitForFunction(f, a);
  const open = async () => { await p.goto(page); await p.waitForTimeout(300); await ev(() => { $('xmod').hidden = true; NAV.g = 'bj'; NAV.v = 'play'; show(); }); };
  await open(); await until(() => window.Friends);
  const spot = (n = 1) => ev(n => { document.querySelector('[data-k=bchip][data-v="10"]').click(); for (let i = 0; i < n; i++) { document.querySelector('[data-k=spot][data-v=main]').click(); } }, n);
  const deal = () => p.tap('#ctl [data-k=deal]');
  const host = async () => { await p.tap('[data-k=seatadd]'); await p.tap('[data-k=frhost]'); await until(() => window.Friends.on && !$('seatpop').hidden); await p.tap('[data-k=spclose]'); };
  const join = async (code = 'K7PQM') => { await p.tap('[data-k=seatadd]'); await p.tap('[data-k=frjoin]'); await p.fill('#frc', code); await p.tap('[data-k=frgo]'); };
  const phase = x => until(x => G.phase === x, x), names = () => ev(() => G.seats.map(s => s.name));
  return {p, ev, until, spot, deal, host, join, phase, names, done, errs, open};
}
// stands on every turn until the hand is paid
async function stand(...L) {
  for (let i = 0; i < 600; i++) {
    const ph = await Promise.all(L.map(x => x.ev(() => G.phase)));
    if (ph.every(x => x === 'done')) return;
    for (const [j, x] of L.entries()) if (ph[j] === 'act') await x.ev(() => { if (G.phase === 'act') document.querySelector('#ctl [data-v=S]').click(); });
    await new Promise(r => { setTimeout(r, 40); });
  }
  assert.fail('the hand never ended');
}
const cardsOf = x => x.ev(() => JSON.stringify([G.dealer, ...G.seats.flatMap(s => s.hands.map(h => h.cards))].map(c => c.map(y => y.r + y.s).join('')).sort((a, b) => a.localeCompare(b))));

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
  assert.ok(await a.ev(() => heard.includes('good') || isNat(you().hands[0].cards)), 'your turn chimes');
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
      document.querySelector('#ctl [data-k=clr]')?.click(); CHIPB = 25; put(other, 'main'); put(boss, 'main'); put(boss, 't3'); if (i % 2) { put(boss, 'pp'); CHIPB = 10; document.querySelector('[data-k=spot][data-v=main]').click(); }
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

// a table of friends at roulette: the host asks and everyone says yes
async function toWheel(host, ...L) {
  await host.p.tap('#g_rl'); for (const x of L) { await x.p.tap('#xmod [data-k=fryes]'); }
  for (const x of [host, ...L]) { await x.until(() => window.Friends.at === 'rl' && !$('s_rp').hidden); }
}
const chip = (x, k) => x.ev(k => { placeR(k); }, k);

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
  await toWheel(a); await chip(a, 'n5'); await a.ev(() => { RB = {...RB, n7: 5}; });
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
  await a.ev(() => { for (let i = 0; i < 210; i++) { RB = {red: 10 + i % 2}; renderR(); } });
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

test('a hand of your own is finished before you sit down, and chips put down are there after a restart', async () => {
  times(); const net = cloud(), a = await player(net), b = await player(net, {set: {anim: 'fast'}});
  await a.host(); await a.spot(2); await a.until(() => ls('ct_fr').b >= 0); await a.p.waitForTimeout(300);
  await a.open(); await a.until(() => window.Friends.on);
  await a.until(() => G.bet === 20);
  await b.ev(() => { draw = () => ({r: '5', s: '♠'}); G.bet = 10; render(); round(); }); await b.phase('act');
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
