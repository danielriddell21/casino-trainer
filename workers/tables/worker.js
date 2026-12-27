// The table server: one Durable Object for each table, asleep between messages. The rules of the game are in room.js.
import { Room } from './room.js';

import { CODE_LETTERS, isCode, PROTO } from '../../packages/rules/rules.js';
const ORIGIN = 'https://danielriddell21.github.io';
// what one player may send that can change the table over and over, so nobody uses up the free plan's daily writes: BURST at once, then one every EVERY milliseconds
const BURST = 200;
const EVERY = 1000;
// these can't be repeated for ever: a hand has only so many moves, and a player is ready or leaves once
const ONCE = new Set(['act', 'ready', 'leave']);
const PHONES = 12; // connections to one table, counting those that have not joined yet
// why the server hung up
const BYE = { elsewhere: 4000, refused: 4001, update: 4002, gone: 4004 };

function rnd(n) {
  const a = new Uint32Array(1);
  const top = 2 ** 32 - (2 ** 32 % n);
  do {
    crypto.getRandomValues(a);
  } while (a[0] >= top);
  return a[0] % n;
}
const no = (status, headers) => new Response('no', { status, headers });

export default {
  async fetch(req, env) {
    // /t/new makes a table and answers with its code; /t/CODE joins it
    const path = new URL(req.url).pathname;
    const origin = req.headers.get('Origin');
    const code = path.slice(3);
    const table = c => env.TABLES.get(env.TABLES.idFromName(c));
    if (!path.startsWith('/t/')) return no(404);
    if (origin !== ORIGIN) return no(403);
    if (code === 'new') {
      if (req.method !== 'POST') return no(405);
      // each address can open a few tables a minute (wrangler.jsonc)
      const { success } = await env.MAKES.limit({ key: req.headers.get('CF-Connecting-IP') || '' });
      if (!success) return no(429, { 'Access-Control-Allow-Origin': origin });
      for (let i = 0; i < 5; i++) {
        const c = Array.from({ length: 5 }, () => CODE_LETTERS[rnd(CODE_LETTERS.length)]).join('');
        if ((await table(c).fetch(new Request('https://table/make'))).ok) {
          return Response.json({ code: c, proto: PROTO }, { headers: { 'Access-Control-Allow-Origin': origin } });
        }
      }
      return no(503);
    }
    if (!isCode(code) || req.headers.get('Upgrade') !== 'websocket') return no(400);
    return table(code).fetch(req);
  },
};

export class Table {
  constructor(state) {
    this.s = state;
    this.sent = new Map(); // by player: when the messages counted so far are used up. It starts again if the table slept, which takes a quiet spell
    state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // answered without waking
    state.blockConcurrencyWhile(async () => {
      const r = await state.storage.get('room');
      if (r) {
        this.room = new Room(rnd, r);
      }
    });
  }
  async fetch(req) {
    if (new URL(req.url).pathname === '/make') {
      if (this.room) return no(409);
      this.room = new Room(rnd);
      this.room.close(Date.now());
      await this.push();
      return no(200);
    }
    if (this.s.getWebSockets().length >= PHONES) return no(429);
    const [client, server] = Object.values(new WebSocketPair());
    this.s.acceptWebSocket(server);
    if (!this.room) {
      server.close(BYE.gone, 'no such table');
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  // the phone's secret ID, once it has joined. It is never sent to anyone, and never in an address
  who(ws) {
    return ws.deserializeAttachment()?.id;
  }
  async webSocketMessage(ws, text) {
    let m = null;
    try {
      m = text.length < 2000 ? JSON.parse(text) : null;
    } catch {
      /* not a message */
    }
    if (!this.room) {
      ws.close(BYE.gone, 'no such table');
      return;
    }
    if (m?.k === 'join') {
      await this.join(ws, m);
      return;
    }
    const id = this.who(ws);
    const now = Date.now();
    const before = id && JSON.stringify(this.room.save());
    let why = id ? '' : 'join first';
    if (id && !ONCE.has(m?.k) && this.fast(id, now)) {
      why = 'slow down';
    }
    why ||= this.room.ask(id, m, now);
    if (why) {
      ws.send(JSON.stringify({ no: why }));
      return;
    }
    // nothing changed: only the one who asked hears back, and nothing is saved
    if (JSON.stringify(this.room.save()) === before) {
      ws.send(JSON.stringify(this.room.view(id, now)));
      return;
    }
    await this.push();
    if (m.k === 'leave') {
      ws.close(1000, 'left');
    }
  }
  fast(id, now) {
    const until = Math.max(now, this.sent.get(id) || 0) + EVERY;
    if (until - now > BURST * EVERY) return true;
    this.sent.set(id, until);
    return false;
  }
  async join(ws, m) {
    if (m.proto !== PROTO) {
      ws.close(BYE.update, 'update the app');
      return;
    }
    if (this.who(ws) || !/^[0-9a-f]{32}$/.test(m.id)) {
      ws.close(BYE.refused, 'not a player');
      return;
    }
    const why = this.room.ask(m.id, m, Date.now());
    if (why) {
      ws.close(BYE.refused, why);
      return;
    }
    // the same player on another screen: the newest one stays
    for (const w of this.s.getWebSockets().filter(x => this.who(x) === m.id)) {
      w.serializeAttachment(null);
      w.close(BYE.elsewhere, 'opened elsewhere');
    }
    ws.serializeAttachment({ id: m.id });
    await this.push();
  }
  async webSocketClose(ws) {
    const id = this.who(ws);
    if (!id || !this.room) return;
    this.room.link(id, false, Date.now());
    await this.push();
  }
  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
  async alarm() {
    this.due = 0;
    const r = this.room;
    const now = Date.now();
    if (!r) return;
    if (r.over() && now >= r.due) {
      this.room = null;
      this.sent.clear();
      await this.s.storage.deleteAll();
      for (const w of this.s.getWebSockets()) {
        w.close(BYE.gone, 'the table has closed');
      }
      return;
    }
    r.tick(now);
    await this.push();
  }
  // Save, set the one timer if it moved, then tell every phone what it may see
  async push() {
    const now = Date.now();
    const r = this.room;
    await this.s.storage.put('room', r.save());
    if (this.due !== r.wake) {
      this.due = r.wake;
      await this.s.storage.setAlarm(r.wake);
    }
    for (const w of this.s.getWebSockets()) {
      const id = this.who(w);
      if (!id) continue;
      try {
        w.send(JSON.stringify(r.view(id, now)));
      } catch {
        /* closing */
      }
    }
  }
}
