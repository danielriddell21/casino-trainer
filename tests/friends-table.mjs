// For the tests of playing with friends: phones at one shared table, through the real table server (workers/tables/worker.js) running here instead of at Cloudflare.
import test from 'node:test';
import assert from 'node:assert/strict';
import pw from './pw.mjs';
import {page} from './serve.mjs';
import {phone} from './app.mjs';
import {TIME} from '../workers/tables/room.js';

globalThis.WebSocketRequestResponsePair ??= class { constructor(ask, answer) { Object.assign(this, {ask, answer}); } };
const {Table} = await import('../workers/tables/worker.js');
const REAL = {...TIME};
export const times = (t = {}) => Object.assign(TIME, REAL, {bot: 60, pay: 900, grace: 200, look: 700, spin: 500}, t);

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
export function cloud() {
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

export async function player(net, {set = {}, seed = {}, size = [393, 737]} = {}) {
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
export async function stand(...L) {
  for (let i = 0; i < 600; i++) {
    const ph = await Promise.all(L.map(x => x.ev(() => G.phase)));
    if (ph.every(x => x === 'done')) return;
    for (const [j, x] of L.entries()) if (ph[j] === 'act') await x.ev(() => { if (G.phase === 'act') document.querySelector('#ctl [data-v=S]').click(); });
    await new Promise(r => { setTimeout(r, 40); });
  }
  assert.fail('the hand never ended');
}
export const cardsOf = x => x.ev(() => JSON.stringify([G.dealer, ...G.seats.flatMap(s => s.hands.map(h => h.cards))].map(c => c.map(y => y.r + y.s).join('')).sort((a, b) => a.localeCompare(b))));

// a table of friends at roulette: the host asks and everyone says yes
export async function toWheel(host, ...L) {
  await host.p.tap('#g_rl'); for (const x of L) { await x.p.tap('#xmod [data-k=fryes]'); }
  for (const x of [host, ...L]) { await x.until(() => window.Friends.at === 'rl' && !$('s_rp').hidden); }
}
export const chip = (x, k) => x.ev(k => { placeR(k); }, k);
