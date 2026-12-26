// Play with friends: phones at one shared table, through the real table server (workers/tables/worker.js) running here instead of at Cloudflare.
// Run: node --test tests/friends.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {offSeason} from './season.mjs';
import pw from './pw.mjs';
import {TIME} from '../workers/tables/room.js';

globalThis.WebSocketRequestResponsePair ??= class { constructor(ask, answer) { Object.assign(this, {ask, answer}); } };
const {Table} = await import('../workers/tables/worker.js');
const REAL = {...TIME};
const times = (t = {}) => Object.assign(TIME, REAL, {bot: 60, pay: 900, grace: 200}, t);

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url)), JS = new Set(['rules.js', 'friends.js']);
const server = http.createServer((q, r) => {
  const f = q.url.slice(1);
  if (JS.has(f)) { r.setHeader('content-type', 'text/javascript;charset=utf-8'); r.end(read(f)); return; }
  if (f === '') { r.setHeader('content-type', 'text/html'); r.end(read('index.html')); return; }
  r.statusCode = 404; r.end();
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const page = `http://127.0.0.1:${server.address().port}/`;
const browser = await pw.chromium.launch();
test.after(async () => { await browser.close(); server.close(); });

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
    await p.route('**/t/new', async r => { const code = CODES[made++]; await make(code); await r.fulfill({json: {code, proto: 1}, headers: {'Access-Control-Allow-Origin': '*'}}); });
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

async function phone(net, {set = {}, seed = {}, size = [393, 737], on = true} = {}) {
  const ctx = await browser.newContext({viewport: {width: size[0], height: size[1]}, hasTouch: true, isMobile: true});
  const p = await ctx.newPage(), errs = [];
  p.setDefaultTimeout(6000);
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/404|vibrate/.test(m.text())) errs.push(m.text()); });
  await offSeason(p); await net.wire(p);
  await p.addInitScript(seed => {
    if (localStorage.getItem('seeded')) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v));
  }, {seeded: 1, ct_noask: 1, ct_v2: 1, ct_w: 200, ct_set: {anim: 'off', explain: 'off', level: 'clean', bots: ['', '', '', ''], friends: on ? 'on' : 'off', ...set}, ...seed});
  const ev = (f, a) => p.evaluate(f, a), until = (f, a) => p.waitForFunction(f, a);
  const open = async () => { await p.goto(page); await p.waitForTimeout(300); await ev(() => { $('xmod').hidden = true; NAV.g = 'bj'; NAV.v = 'play'; show(); }); };
  await open(); if (on) { await until(() => window.Friends); }
  const spot = (n = 1) => ev(n => { document.querySelector('[data-k=bchip][data-v="10"]').click(); for (let i = 0; i < n; i++) { document.querySelector('[data-k=spot][data-v=main]').click(); } }, n);
  const deal = () => p.tap('#ctl [data-k=deal]');
  const host = async () => { await p.tap('[data-k=seatadd]'); await p.tap('[data-k=frhost]'); await until(() => window.Friends.on && !$('seatpop').hidden); await p.tap('[data-k=spclose]'); };
  const join = async (code = 'K7PQM') => { await p.tap('[data-k=seatadd]'); await p.tap('[data-k=frjoin]'); await p.fill('#frc', code); await p.tap('[data-k=frgo]'); };
  const phase = x => until(x => G.phase === x, x), names = () => ev(() => G.seats.map(s => s.name));
  const done = async () => { assert.deepEqual(errs, []); await ctx.close(); };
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

test('the switch asks first, and stays off unless you say yes', async () => {
  times(); const a = await phone(cloud(), {on: false}), sw = '#profbody [aria-label="Play with friends"]';
  await a.p.tap('[data-k=seatadd]'); assert.equal(await a.p.locator('[data-k=frhost]').count(), 0, 'nothing to see while it is off'); await a.p.tap('[data-k=spclose]');
  await a.p.click('#wal'); await a.p.waitForTimeout(100); await a.p.click('#psheet [data-k=open]'); await a.p.waitForTimeout(700);
  await a.p.click(sw); assert.match(await a.p.textContent('#xmod'), /Are you sure.*experimental.*unexpected consequences/s);
  await a.p.click('#xmod [data-k=xclose]'); assert.deepEqual(await a.ev(() => [SET.friends, !!window.Friends]), ['off', false]);
  assert.equal(await a.p.getAttribute(sw, 'aria-checked'), 'false');
  await a.p.click(sw); await a.p.click('#xmod [data-k=fron]'); await a.until(() => window.Friends);
  assert.equal(await a.p.getAttribute(sw, 'aria-checked'), 'true'); assert.equal(await a.ev(() => ls('ct_set').friends), 'on');
  await a.p.click(sw); assert.equal(await a.ev(() => $('xmod').hidden && SET.friends), 'off', 'turning it off never asks');
  await a.done();
});

test('two friends play a hand: same cards, both pots right, and it counts as a normal hand', async () => {
  times({pay: 5000}); const net = cloud(), a = await phone(net, {seed: {ct_r: {decks: 6, h17: true}}, set: {bots: ['', 'pro', '', '']}}), b = await phone(net, {seed: {ct_w: 500}, set: {anim: 'on'}});
  await a.host(); await b.join(); await b.until(() => window.Friends.on);
  await a.until(() => G.seats.length === 3); assert.deepEqual(await a.names(), ['You', 'Player 2', 'Marcus']); assert.deepEqual(await b.names(), ['You', 'Player', 'Marcus'], 'the host sits first');
  assert.equal(await a.ev(() => RULES.decks), 8, 'the table has its own rules'); assert.equal(await a.ev(() => ls('ct_r').decks), 6);
  await a.spot(2); await b.spot(3); await a.until(() => document.querySelector('#seats').textContent.includes('£30'));
  await a.deal(); await a.until(() => document.querySelector('#ctl').textContent.includes('Waiting')); await b.deal();
  await a.until(() => ['act', 'busy', 'done'].includes(G.phase) && G.dealer.length);
  await stand(a, b);
  assert.equal(await cardsOf(a), await cardsOf(b));
  for (const [x, w] of [[a, 200], [b, 500]]) {
    const r = await x.ev(() => [WALLET, HS[0][2], HS.length, GS.hands, ls('ct_w'), ls('ct_fr').b]);
    assert.equal(r[0], w + r[1]); assert.deepEqual(r.slice(2, 4), [1, 1]); assert.equal(r[4], r[0]); assert.equal(r[5], r[0]);
  }
  await a.phase('bet'); await b.phase('bet'); assert.equal(await a.ev(() => G.dealer.length), 0);
  await a.done(); await b.done();
});

test('fifty hands with every move: the pot always matches the table', async () => {
  times({pay: 60, bot: 5}); const net = cloud(), a = await phone(net, {seed: {ct_w: 5000}}), b = await phone(net, {seed: {ct_w: 5000}});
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

test('dropping off keeps the seat, and what happened meanwhile is paid', async () => {
  times({away: 200}); const net = cloud(), a = await phone(net), b = await phone(net);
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
  times(); const net = cloud(), a = await phone(net); await a.host();
  await net.drop('K7PQM', 0); await a.until(() => document.querySelector('#ctl').textContent.includes('Reconnecting'));
  await a.until(() => !document.querySelector('#ctl').textContent.includes('Reconnecting'));
  const x = net.tables.get('K7PQM'), n = x.socks.length; x.deaf = true;
  await a.ev(() => { document.dispatchEvent(new Event('visibilitychange')); }); await a.p.waitForTimeout(300); x.deaf = false;
  await a.p.waitForTimeout(2600); assert.equal(x.socks.length, n + 1, 'no answer: a new line');
  await a.spot(); await a.deal(); await stand(a); await a.done();
});

test('a table that has gone gives an unfinished bet back, once', async () => {
  times(); const net = cloud(), a = await phone(net); await a.host();
  await a.spot(3); await a.deal(); await a.until(() => G.phase === 'act' || G.phase === 'done');
  const [w, stake] = await a.ev(() => { const f = ls('ct_fr'); return [WALLET, Math.max(0, f.p - f.b)]; });
  net.tables.clear(); await a.open(); await a.until(() => !ls('ct_fr'));
  assert.equal(await a.ev(() => WALLET), w + stake); assert.equal(await a.ev(() => window.Friends.on), false);
  await a.open(); await a.p.waitForTimeout(300); assert.equal(await a.ev(() => WALLET), w + stake); await a.done();
});

test('wrong codes, a full table and leaving', async () => {
  times(); const net = cloud(), a = await phone(net, {set: {bots: ['', '', '', 'avg']}}), b = await phone(net, {set: {bots: ['', 'avg', '', '']}, seed: {ct_r: {decks: 6}}});
  await b.join('AAAAA'); assert.equal(await b.p.isVisible('.frbad'), true); await b.p.tap('#xmod [data-k=xclose]');
  await b.join('ZZZZZ'); await b.until(() => !$('xmod').hidden && document.querySelector('.frbad')?.textContent.includes('No table')); await b.p.tap('#xmod [data-k=xclose]');
  assert.equal(await b.ev(() => ls('ct_fr')), 0);
  await a.host(); await b.join('k7pqm'); await b.until(() => window.Friends.on);
  // leaving puts your own table, rules and players back, and the host keeps theirs
  await b.p.tap('#frbar'); await b.p.tap('[data-k=frleave]'); await b.until(() => !window.Friends.on);
  assert.deepEqual(await b.ev(() => G.seats.map(s => s.type)), [undefined, 'avg']); assert.equal(await b.ev(() => RULES.decks), 6); assert.equal(await b.p.locator('#frbar').count(), 0);
  await a.until(() => G.seats.length === 2);
  // the host changes the bots
  await a.p.tap('[data-k=seatadd][data-v="0"]'); await a.p.tap('[data-k=frbot][data-v="0|pro"]'); await a.until(() => G.seats.length === 3);
  await a.p.tap('#seats [data-k=seatv]'); await a.p.tap('[data-k=frbot]'); await a.until(() => G.seats.length === 2);
  // leaving in a hand waits for it to finish
  await a.spot(); await a.deal(); await a.until(() => G.dealer.length);
  if (await a.ev(() => G.phase === 'act')) { await a.p.tap('#frbar'); await a.p.tap('[data-k=frleave]'); assert.equal(await a.ev(() => window.Friends.on), true); await a.ev(() => { document.querySelector('#ctl [data-v=S]').click(); }); await a.until(() => !window.Friends.on); }
  await a.done(); await b.done();
});

test('everyone sees the host’s table, and keeps their own chips', async () => {
  times(); const net = cloud(), a = await phone(net), b = await phone(net);
  await a.ev(() => { SHOP.eq.felt = 'navy'; SHOP.eq.cb = 'wrap'; shopApply(); }); await b.ev(() => { SHOP.eq.chips = 'noir'; shopApply(); });
  const own = await b.ev(() => ({...document.body.dataset}));
  await a.host(); await b.join(); await b.until(() => window.Friends.on);
  assert.deepEqual(await b.ev(() => [document.body.dataset.sfelt, document.body.dataset.scb, document.body.dataset.schips]), ['navy', 'wrap', 'noir']);
  await b.p.tap('#frbar'); await b.p.tap('[data-k=frleave]'); await b.until(() => !window.Friends.on);
  assert.deepEqual(await b.ev(() => ({...document.body.dataset})), own); await a.done(); await b.done();
});

test('the coach still checks your move, and running out of time stands', async () => {
  times({turn: 1500}); const net = cloud(), a = await phone(net, {set: {level: 'coach'}}), b = await phone(net); await a.host(); await b.join(); await a.until(() => G.seats.length === 2);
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

for (const size of [[375, 667], [393, 737], [430, 932], [667, 375], [852, 393], [1280, 800]]) {
  test(`fits ${size.join('x')}: five at the table, the code and the sheets`, async () => {
    times(); const net = cloud(), a = await phone(net, {size, set: {bots: ['pro', 'avg', '', 'bad']}}), b = await phone(net);
    await a.host(); await b.join(); await a.until(() => G.seats.length === 5); await a.spot();
    const shot = async n => { if (process.env.SHOTS) { await a.p.screenshot({path: `${process.env.SHOTS}/${size[0]}-${n}.png`}); } };
    const fit = sel => a.ev(sel => [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1); }).map(e => e.outerHTML.slice(0, 80)), sel);
    const clear = () => a.ev(() => { const q = $('frbar').getBoundingClientRect(); return [...document.querySelectorAll('#seats>*,#mine,#dcards .card,#dtot')].filter(e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top; }).map(e => e.id || e.className); });
    assert.deepEqual(await fit('#ctl button,#frbar,#seats>*,#mine'), []); assert.deepEqual(await clear(), []);
    assert.equal(await a.ev(() => document.documentElement.scrollHeight <= innerHeight + 1), true);
    await shot('bet');
    await a.p.tap('#frbar'); assert.deepEqual(await fit('#seatpop .spc *'), []); await shot('sheet'); await a.p.tap('[data-k=spclose]');
    await a.deal(); await b.deal(); await a.until(() => G.dealer.length); await a.p.waitForTimeout(400); assert.deepEqual(await clear(), []);
    await shot('hand');
    await a.done(); await b.done();
  });
}
