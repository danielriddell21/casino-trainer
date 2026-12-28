// Worker tests. Node 22 or later, no dependencies: node --test workers/push/test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// worker.js only exports its handler, so test a copy that also exports the internals.
const src = await readFile(new URL('./worker.js', import.meta.url), 'utf8');
const dir = await mkdtemp(join(tmpdir(), 'ct-worker-'));
after(() => rm(dir, { recursive: true, force: true }));
const copy = join(dir, 'worker.mjs');
await writeFile(copy, src + '\nexport { encryptPayload, vapidAuth, plan, handle, run, b64u, unb64u, clock, target, SCHEDULE, SALE_ITEMS };\n');
const W = await import(pathToFileURL(copy).href);
const { b64u, unb64u } = W;

const enc = new TextEncoder();
const subtle = crypto.subtle;
const DAY = 86400000;

// ---------- encryption ----------

test('RFC 8291 appendix A test vector', async () => {
  const pub = unb64u('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
  const jwk = { kty: 'EC', crv: 'P-256', x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' };
  const privateKey = await subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const publicKey = await subtle.importKey('raw', pub, { name: 'ECDH', namedCurve: 'P-256' }, true, []);
  const sub = { keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } };
  const body = await W.encryptPayload(sub, 'When I grow up, I want to be a watermelon', { keys: { privateKey, publicKey }, salt: unb64u('DGv6ra1nlYgDCS1FRnbzlw') });
  assert.equal(b64u(body), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

async function hkdf(salt, ikm, info, n) {
  const k = await subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8));
}

// Decrypts as the browser would (RFC 8291 section 3.4), written separately from the worker.
async function decrypt(body, ua, auth) {
  const salt = body.slice(0, 16);
  const idlen = body[20];
  const asPublic = body.slice(21, 21 + idlen);
  const data = body.slice(21 + idlen);
  const uaPublic = new Uint8Array(await subtle.exportKey('raw', ua.publicKey));
  const asKey = await subtle.importKey('raw', asPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: asKey }, ua.privateKey, 256));
  const info = new Uint8Array([...enc.encode('WebPush: info\0'), ...uaPublic, ...asPublic]);
  const ikm = await hkdf(auth, ecdh, info, 32);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const plain = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: nonce }, key, data));
  assert.equal(plain.at(-1), 2, 'last record delimiter');
  return new TextDecoder().decode(plain.slice(0, -1));
}

const raw = async key => b64u(new Uint8Array(await subtle.exportKey('raw', key)));
// the keys a phone gives when it signs up, and the server's own
const phoneKeys = () => subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
async function serverKeys() {
  const k = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publicKey: k.publicKey, env: { VAPID_PUBLIC: await raw(k.publicKey), VAPID_PRIVATE: (await subtle.exportKey('jwk', k.privateKey)).d } };
}

test('random round trip decrypts independently', async () => {
  const ua = await phoneKeys();
  const auth = crypto.getRandomValues(new Uint8Array(16));
  const sub = { keys: { p256dh: await raw(ua.publicKey), auth: b64u(auth) } };
  const text = JSON.stringify({ title: 'Daily warm-up', body: 'Keep your 🔥 4-day streak going.', n: 'warmup' });
  const body = await W.encryptPayload(sub, text);
  assert.equal(await decrypt(body, ua, auth), text);
});

test('VAPID JWT verifies and has the push service as audience', async () => {
  const { publicKey, env } = await serverKeys();
  const auth = await W.vapidAuth('https://web.push.apple.com/QWxhZGRpbg/abc', env);
  const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(auth);
  assert.ok(m);
  assert.equal(m[4], env.VAPID_PUBLIC);
  const ok = await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publicKey, unb64u(m[3]), enc.encode(m[1] + '.' + m[2]));
  assert.ok(ok, 'signature');
  const claims = JSON.parse(new TextDecoder().decode(unb64u(m[2])));
  assert.equal(claims.aud, 'https://web.push.apple.com');
  assert.ok(claims.exp > Date.now() / 1000 && claims.exp <= Date.now() / 1000 + 86400);
});

// ---------- schedule ----------

const T0 = Date.UTC(2026, 0, 12); // a Monday, 00:00 UTC
const DAY0 = Math.floor(T0 / DAY);
const at = (day, hhmm, tz = 0) => { const [h, m] = hhmm.split(':').map(Number); return (DAY0 + day) * DAY + (h * 60 + m) * 60000 + tz * 60000; };
const rec = (o = {}) => ({ sub: { endpoint: 'https://web.push.apple.com/abc' + (o.id || '') }, tz: 0, last: DAY0 - 1, streak: 4, rep: 0, coinExp: null, coinN: 0, own: Object.keys(W.SALE_ITEMS), first: DAY0 - 30, sent: {}, sales: [], sale: null, miss: 0, pause: 0, ...o });

// Runs the cron every 15 minutes for one local day, applying each send.
function day(r, d = 0, tz = r.tz) {
  const out = [];
  for (let t = at(d, '00:00', tz); t < at(d + 1, '00:00', tz); t += 15 * 60000) {
    const p = W.plan(r, t);
    if (p) { out.push({ type: p.type, t, msg: p.msg }); r = p.rec; }
  }
  return { sends: out, rec: r };
}
const localMin = (t, tz) => { const l = t - tz * 60000; return Math.floor((l % DAY) / 60000); };
const inWindow = (type, m) => { const f = s => { const [h, mm] = s.split(':').map(Number); return h * 60 + mm; }; return m >= f(W.SCHEDULE[type].from) && m < f(W.SCHEDULE[type].to); };

test('each type fires only inside its window, never in quiet hours, at most once a day', () => {
  for (let i = 0; i < 40; i++) {
    const { sends } = day(rec({ id: i }), 0);
    const types = sends.map(s => s.type);
    assert.equal(new Set(types).size, types.length, 'no repeats');
    for (const s of sends) {
      const m = localMin(s.t, 0);
      assert.ok(inWindow(s.type, m), `${s.type} at ${m}`);
      assert.ok(m >= 480 && m < 1290, 'not in quiet hours');
    }
  }
});

test('streak alive and not practised: warm-up then streak warning', () => {
  const { sends } = day(rec(), 0);
  assert.deepEqual(sends.map(s => s.type), ['warmup', 'streak']);
  assert.match(sends[1].msg.body, /4-day streak/);
  assert.equal(sends[1].msg.n, 'streak');
  assert.equal(sends[0].msg.tag, 'warmup');
});

test('Christmas Day: one greeting, ahead of everything else, never guilt, and ignoring it does not count', () => {
  const xmas = Math.floor(Date.UTC(2026, 11, 25) / DAY) - DAY0, last = DAY0 + xmas;
  for (const tz of [0, 300, -330]) {
    const { sends, rec: r } = day(rec({ last, miss: 2, tz }), xmas);
    assert.deepEqual(sends.map(s => s.type), ['xmas']);
    assert.match(sends[0].msg.title, /^🎩 Merry Christmas/); assert.ok(inWindow('xmas', localMin(sends[0].t, tz)));
    assert.equal(r.miss, 2); assert.equal(r.pause, 0);
  }
  assert.ok(day(rec({ last: last - 1 }), xmas).sends.length <= 2, 'still inside the daily cap');
  assert.equal(day(rec({ last: last + 1 }), xmas + 1).sends.length, 0);
  assert.equal(day(rec({ last: last - 1 }), xmas - 1).sends.some(s => s.type === 'xmas'), false);
});

test('never nudges after practising', () => {
  const { sends } = day(rec({ last: DAY0, streak: 5 }), 0);
  assert.deepEqual(sends, []);
});

test('practised today with a milestone tomorrow sends the milestone', () => {
  const { sends } = day(rec({ last: DAY0, streak: 6 }), 0);
  assert.deepEqual(sends.map(s => s.type), ['milestone']);
  assert.match(sends[0].msg.body, /Day 7 tomorrow, and I've put a gold chip aside for you/);
});

test('lost streak is sent once, and replaces the first comeback', () => {
  let r = rec({ last: DAY0 - 2, streak: 5, rep: 1 });
  let d = day(r, 0);
  assert.deepEqual(d.sends.map(s => s.type), ['lost']);
  assert.match(d.sends[0].msg.body, /5-day streak slipped away. I can fix it today for 100 coins/);
  assert.equal(d.sends[0].msg.title, '🎩 Streak lost');
  d = day(d.rec, 1); // missed 2 days: the comeback for day 2 was the lost push
  assert.deepEqual(d.sends, []);
  for (let i = 2; i <= 3; i++) d = day(d.rec, i);
  d = day(d.rec, 4); // missed 5 days
  assert.deepEqual(d.sends.map(s => s.type), ['comeback']);
  for (let i = 5; i < 20; i++) assert.deepEqual(day(d.rec, i).sends, [], 'stops after the second');
});

test('comeback on missed days 2 and 5 when no streak was lost', () => {
  let r = rec({ last: DAY0 - 1, streak: 0 });
  const got = [];
  for (let i = 0; i < 10; i++) { const d = day(r, i); r = d.rec; if (d.sends.length) got.push([i, d.sends.map(s => s.type)]); }
  assert.deepEqual(got, [[0, ['warmup']], [2, ['comeback']], [5, ['guilt']]], 'the 3rd ignored push is the guilt one');
});

test('daily cap keeps the more important push', () => {
  // coins (17:00 to 20:00) would land before the streak warning: cap 2 leaves room only for warm-up + streak.
  const r = rec({ coinExp: at(0, '23:00'), coinN: 3 });
  const { sends } = day(r, 0);
  assert.equal(sends.length, 2);
  assert.ok(sends.some(s => s.type === 'streak'));
});

test('coins expiring within a day', () => {
  const { sends } = day(rec({ last: DAY0, streak: 1, coinExp: at(1, '06:00'), coinN: 3 }), 0);
  assert.deepEqual(sends.map(s => s.type), ['coins']);
  assert.equal(sends[0].msg.body, '3 uncollected coins expire soon. I can\'t hold them forever.');
  assert.deepEqual(day(rec({ last: DAY0, streak: 1, coinExp: at(3, '06:00'), coinN: 3 }), 0).sends, []);
});

test('flash sale: server starts it, never an owned item, at most 2 a week, not in the first 3 days', () => {
  const owned = Object.keys(W.SALE_ITEMS).filter(k => k !== 'chips.neon');
  let r = rec({ last: DAY0, streak: 1, own: owned, open: Object.keys(W.SALE_ITEMS) });
  const sales = [];
  for (let i = 0; i < 28; i++) {
    const d = day({ ...r, last: DAY0 + i }, i);
    r = d.rec;
    for (const s of d.sends) if (s.type === 'sale') sales.push([i, s, r.sale]);
    r = { ...r, miss: 0, paused: 0 }; // the app is opened every day
  }
  assert.ok(sales.length > 0, 'some sales');
  for (const [, s, sale] of sales) {
    assert.equal(`${sale.c}.${sale.id}`, 'chips.neon');
    assert.ok([30, 40, 50].includes(sale.pct));
    assert.ok(sale.until - s.t >= 3600000 && sale.until - s.t <= 3 * 3600000, `${sale.until - s.t} ${JSON.stringify(sale)}`);
    assert.match(s.msg.body, /^Between us: Neon chips is \d0% off for [123] hours?\.$/);
    assert.equal(s.msg.n, 'shop');
  }
  for (let w = 0; w < 28; w++) assert.ok(sales.filter(([i]) => i > w - 7 && i <= w).length <= 2, 'max 2 a week');
  // new user
  const fresh = rec({ last: DAY0, streak: 1, own: [], open: Object.keys(W.SALE_ITEMS), first: DAY0 - 1 });
  for (let i = 0; i < 2; i++) assert.ok(!day({ ...fresh, last: DAY0 + i }, i).sends.some(s => s.type === 'sale'));
  // everything owned
  for (let i = 0; i < 28; i++) assert.ok(!day(rec({ last: DAY0 + i, streak: 1 }), i).sends.some(s => s.type === 'sale'));
  // nothing unlocked: never a sale on a locked item
  for (let i = 0; i < 28; i++) assert.ok(!day(rec({ last: DAY0 + i, streak: 1, own: [], open: [] }), i).sends.some(s => s.type === 'sale'));
});

test('every paid shop item can be on sale, named as the shop names it', async () => {
  const { readFile } = await import('node:fs/promises');
  const js = await readFile(new URL('../../apps/shop/shop.ts', import.meta.url), 'utf8');
  const shop = js.slice(js.indexOf('export const SHOPI'), js.search(/export const SHOP\b/));
  const paid = [];
  for (const kind of shop.split(/^ {2}(?=\w+: \{$)/m).slice(1)) {
    for (const x of kind.matchAll(/\[\s*'(\w+)',\s*'([^']*)',\s*(\d+),/g)) if (+x[3] > 0) paid.push([`${kind.match(/\w+/)[0]}.${x[1]}`, x[2]]);
  }
  assert.ok(paid.length > 40);
  for (const [k, name] of paid) {
    assert.ok(Object.hasOwn(W.SALE_ITEMS, k), k);
    assert.ok(W.SALE_ITEMS[k].startsWith(name.replace(' 3:2', '')), `${k}: ${W.SALE_ITEMS[k]} vs ${name}`);
  }
});

test('back off after 3 ignored pushes, for 7 days', () => {
  let r = rec({ last: DAY0 - 1, streak: 9 });
  const count = [];
  for (let i = 0; i < 12; i++) {
    const d = day({ ...r, last: DAY0 + i - 1 }, i); // streak stays alive, app never opened
    r = d.rec; count.push(d.sends.length);
  }
  assert.deepEqual(count.slice(0, 2), [2, 1]);
  assert.deepEqual(count.slice(2, 8), [0, 0, 0, 0, 0, 0]);
  assert.ok(count.slice(8).some(n => n > 0), 'resumes after the pause');
});

test('guilt rises with ignored pushes and the second pause is longer', () => {
  let r = rec({ last: DAY0 - 1, streak: 9 });
  const sends = [];
  for (let i = 0; i < 30; i++) {
    const d = day({ ...r, last: DAY0 + i - 1 }, i);
    r = d.rec; sends.push(...d.sends);
  }
  assert.ok(sends.every(s => s.msg.title.startsWith('🎩 ')), 'all signed');
  assert.doesNotMatch(sends[0].msg.body, /seen you/);
  assert.match(sends[1].msg.body, / Haven't seen you in a bit\.$/);
  assert.equal(sends[2].type, 'guilt');
  assert.equal(sends[2].msg.title, "🎩 These reminders don't seem to be working");
  const g = sends.filter(s => s.type === 'guilt');
  assert.equal(g[1].msg.title, "🎩 I'll stop for now");
  const g1 = sends.indexOf(g[0]), next = sends[g1 + 1], g2 = sends.indexOf(g[1]), after2 = sends[g2 + 1];
  assert.ok(next.t - g[0].t >= 7 * DAY && next.t - g[0].t < 9 * DAY, 'first pause 7 days');
  if (after2) assert.ok(after2.t - g[1].t >= 14 * DAY, 'second pause 14 days');
  assert.ok(r.paused >= 2);
});

test('manual test flag sends once, any time, without touching the schedule', () => {
  const r = rec({ last: DAY0, streak: 2, test: true, pause: at(5, '00:00'), sent: { day: DAY0, n: 2 } });
  const p = W.plan(r, at(0, '03:07'));
  assert.equal(p.type, 'test');
  assert.equal(p.msg.title, '🎩 Testing, testing');
  assert.ok(!('test' in p.rec), 'flag cleared');
  assert.deepEqual(p.rec.sent, r.sent, 'cap untouched');
  assert.equal(p.rec.miss, 0, 'not counted as ignored');
  assert.equal(W.plan(p.rec, at(0, '03:22')), null);
});

test('a sync drops the test flag', async () => {
  const env = { SUBS: new KV() };
  await post(env, '/sync', body());
  const [k] = env.SUBS.m.keys();
  env.SUBS.m.set(k, JSON.stringify({ ...JSON.parse(env.SUBS.m.get(k)), test: true }));
  await post(env, '/sync', body({ test: true }));
  assert.ok(!('test' in JSON.parse(env.SUBS.m.get(k))));
});

test('timezones: UTC+1 and UTC+5:30 send at local times', () => {
  for (const tz of [-60, -330, 300]) {
    const r = rec({ tz, last: Math.floor((at(0, '12:00') - tz * 60000) / DAY) - 1 });
    const { day: d0 } = W.clock(r, at(0, '12:00', tz));
    r.last = d0 - 1;
    const { sends } = day(r, 0, tz);
    assert.deepEqual(sends.map(s => s.type), ['warmup', 'streak'], `tz ${tz}`);
    for (const s of sends) assert.ok(inWindow(s.type, localMin(s.t, tz)), `tz ${tz} ${s.type}`);
  }
});

// ---------- handler ----------

class KV {
  // m: the phones, puts: how often one was written, counts: new phones by address, with how long they are kept
  m = new Map();
  puts = 0;
  counts = new Map();
  async get(k, t) {
    if (k.startsWith('n:')) return this.counts.get(k)?.[0] ?? null;
    const v = this.m.get(k);
    if (v === undefined) return null;
    return t === 'json' ? JSON.parse(v) : v;
  }
  async put(k, v, how) {
    if (k.startsWith('n:')) { this.counts.set(k, [v, how]); return; }
    this.puts++;
    this.m.set(k, v);
  }
  async delete(k) { this.m.delete(k); }
  async list({ prefix }) { return { keys: [...this.m.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }; }
}
const key65 = b64u(new Uint8Array(65).fill(4));
const key16 = b64u(new Uint8Array(16).fill(1));
const body = (o = {}) => ({ sub: { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: key65, auth: key16 } }, tz: -60, last: DAY0, streak: 4, rep: 0, coinExp: null, coinN: 0, own: ['felt.blue', 'nope'], ...o });
const APP = 'https://danielriddell21.github.io';
let homes = 0; // each call comes from an address of its own, unless the test says which
const post = (env, path, b, now = T0, { ip = `10.0.0.${homes++}`, origin = APP } = {}) => W.handle(new Request('https://w.example' + path, { method: 'POST', headers: { 'CF-Connecting-IP': ip, ...(origin && { Origin: origin }) }, body: typeof b === 'string' ? b : JSON.stringify(b) }), env, now);

test('sync stores a clean record and the second identical sync does not write', async () => {
  const env = { SUBS: new KV() };
  let r = await post(env, '/sync', body());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { sale: null });
  assert.equal(env.SUBS.puts, 1);
  const stored = JSON.parse([...env.SUBS.m.values()][0]);
  assert.deepEqual(stored.own, ['felt.blue']);
  const two = Object.keys(W.SALE_ITEMS).sort((a, b) => b.localeCompare(a)).slice(0, 3), env2 = { SUBS: new KV() };
  await post(env2, '/sync', body({ own: two }));
  assert.deepEqual(JSON.parse([...env2.SUBS.m.values()][0]).own, two.toReversed(), 'always in the same order');
  r = await post(env, '/sync', body());
  assert.equal(r.status, 200);
  assert.equal(env.SUBS.puts, 1, 'no second write');
  await post(env, '/sync', body({ streak: 5 }));
  assert.equal(env.SUBS.puts, 2);
});

test('sync returns an active sale and clears the ignore count', async () => {
  const env = { SUBS: new KV() };
  await post(env, '/sync', body());
  const [k] = env.SUBS.m.keys();
  const rec = JSON.parse(env.SUBS.m.get(k));
  env.SUBS.m.set(k, JSON.stringify({ ...rec, miss: 2, sale: { c: 'chips', id: 'neon', pct: 40, until: T0 + 3600000 } }));
  const r = await post(env, '/sync', body());
  assert.deepEqual(await r.json(), { sale: { c: 'chips', id: 'neon', pct: 40, until: T0 + 3600000 } });
  assert.equal(JSON.parse(env.SUBS.m.get(k)).miss, 0);
  env.SUBS.m.set(k, JSON.stringify({ ...JSON.parse(env.SUBS.m.get(k)), paused: 2 }));
  await post(env, '/sync', body());
  assert.equal(JSON.parse(env.SUBS.m.get(k)).paused, 0, 'opening the app resets the guilt level');
  assert.deepEqual(await (await post(env, '/sync', body(), T0 + 2 * 3600000)).json(), { sale: null });
});

test('rejects bad input', async () => {
  const env = { SUBS: new KV() };
  const bad = [
    body({ sub: { endpoint: 'https://evil.example/push', keys: { p256dh: key65, auth: key16 } } }),
    body({ sub: { endpoint: 'https://evil.example/.push.apple.com', keys: { p256dh: key65, auth: key16 } } }),
    body({ sub: { endpoint: 'https://junk1.googleapis.com/x', keys: { p256dh: key65, auth: key16 } } }),
    body({ sub: { endpoint: 'https://storage.googleapis.com/bucket', keys: { p256dh: key65, auth: key16 } } }),
    body({ open: 'felt.blue' }),
    body({ sub: { endpoint: 'https://web.push.apple.com/abc'.replace('https:', 'http:'), // plain http must be refused
 keys: { p256dh: key65, auth: key16 } } }),
    body({ sub: { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: key16, auth: key16 } } }),
    body({ tz: 900 }), body({ last: -1 }), body({ last: 1.5 }), body({ streak: 1e6 }), body({ rep: 99 }),
    body({ coinN: '3' }), body({ coinExp: T0 + 30 * DAY }), body({ own: 'felt.blue' }), body({ own: [1] }),
    body({ own: ['x'.repeat(40)] }), body({ own: new Array(101).fill('felt.blue') }),
  ];
  const codes = await Promise.all(bad.map(b => post(env, '/sync', b).then(r => r.status)));
  codes.forEach((c, i) => assert.equal(c, 400, JSON.stringify(bad[i]).slice(0, 120)));
  assert.equal((await post(env, '/sync', 'not json')).status, 400);
  assert.equal((await post(env, '/sync', JSON.stringify(body({ pad: 'x'.repeat(5000) })))).status, 413);
  assert.equal(env.SUBS.m.size, 0, 'nothing stored');
});

test('one address adds five new phones a day, however fast, and never keeps the others out', async () => {
  const env = { SUBS: new KV(), VAPID_PRIVATE: 'secret' }, sub = i => ({ ...body().sub, endpoint: 'https://web.push.apple.com/made-up-' + i });
  const add = async (i, ip, now) => (await post(env, '/sync', body({ sub: sub(i), last: Math.floor((now ?? T0) / DAY) }), now, { ip })).status;
  const burst = await Promise.all(Array.from({ length: 60 }, (_, i) => add(i, '203.0.113.7')));
  assert.equal(burst.filter(s => s === 200).length, 5);
  assert.equal(burst.filter(s => s === 429).length, 55);
  assert.equal(env.SUBS.m.size, 5);
  assert.equal(await add('real', '198.51.100.2'), 200, 'the next player still gets in');
  assert.equal(await add(burst.indexOf(200), '203.0.113.7'), 200, 'a phone that is in keeps syncing');
  assert.equal(await add('late', '203.0.113.7', T0 + DAY), 200, 'and tomorrow is a new day');
  // an IPv6 home has endless addresses, but they start the same
  const six = [];
  for (const ip of ['2001:db8:1:2::1', '2001:db8:1:2:3:4:5:6', '2001:db8:1:2:ffff::', '2001:db8:1:2:0:0:0:9', '2001:db8:1:2::7:8', '2001:db8:1:2:a::1', '2001:db8:1:3::1', '2001:db8::1']) six.push(await add(ip, ip, T0 + DAY));
  assert.deepEqual(six, [200, 200, 200, 200, 200, 429, 200, 200]);
  assert.ok(!JSON.stringify([...env.SUBS.m, ...env.SUBS.counts]).includes('203.0.113.7'), 'the address itself is never kept');
});

test('the count is kept when Cloudflare starts a fresh Worker, and only for a day', async () => {
  const env = { SUBS: new KV() };
  await post(env, '/sync', body(), T0, { ip: '192.0.2.1' });
  const [[name, first]] = env.SUBS.counts;
  assert.deepEqual(first, ['1', { expirationTtl: 86400 }]);
  env.SUBS.counts.set(name, ['5']); // counted by another one
  assert.equal((await post(env, '/sync', body({ sub: { ...body().sub, endpoint: 'https://web.push.apple.com/two' } }), T0, { ip: '192.0.2.1' })).status, 429);
});

test('only the app may call it', async () => {
  const env = { SUBS: new KV() };
  for (const origin of ['', 'https://evil.example']) {
    assert.equal((await post(env, '/sync', body(), T0, { origin })).status, 403);
    assert.equal((await post(env, '/unsubscribe', { endpoint: 'x' }, T0, { origin })).status, 403);
  }
  assert.equal(env.SUBS.m.size, 0);
  assert.equal((await post({ ...env, ALLOWED_ORIGIN: 'https://new.example' }, '/sync', body(), T0, { origin: 'https://new.example' })).status, 200);
});

test('unsubscribe deletes the record', async () => {
  const env = { SUBS: new KV() };
  await post(env, '/sync', body());
  assert.equal(env.SUBS.m.size, 1);
  assert.equal((await post(env, '/unsubscribe', { endpoint: 'https://web.push.apple.com/abc' })).status, 200);
  assert.equal(env.SUBS.m.size, 0);
});

test('cron sends, saves what was sent, and drops gone subscriptions', async () => {
  const ua = await phoneKeys(), env = { SUBS: new KV(), ...(await serverKeys()).env };
  const r = rec({ sub: { endpoint: 'https://web.push.apple.com/a', keys: { p256dh: await raw(ua.publicKey), auth: key16 } } });
  const gone = rec({ sub: { endpoint: 'https://web.push.apple.com/b', keys: r.sub.keys } });
  env.SUBS.m.set('s:a', JSON.stringify(r));
  env.SUBS.m.set('s:b', JSON.stringify(gone));
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); return new Response(null, { status: url.endsWith('/b') ? 410 : 201 }); };
  try { await W.run(env, at(0, '20:59')); } finally { globalThis.fetch = realFetch; }
  assert.equal(calls.length, 2);
  assert.equal(calls[0].init.headers['Content-Encoding'], 'aes128gcm');
  assert.ok(!env.SUBS.m.has('s:b'), 'gone subscription removed');
  assert.equal(JSON.parse(env.SUBS.m.get('s:a')).sent.streak, DAY0);
});

test('cron drops records that keep failing or stopped syncing', async () => {
  const ua = await phoneKeys(), env = { SUBS: new KV(), ...(await serverKeys()).env };
  const keys = { p256dh: await raw(ua.publicKey), auth: key16 };
  env.SUBS.m.set('s:dead', JSON.stringify(rec({ sub: { endpoint: 'https://fcm.googleapis.com/dead', keys } })));
  env.SUBS.m.set('s:old', JSON.stringify(rec({ sub: { endpoint: 'https://fcm.googleapis.com/old', keys }, seen: DAY0 - 61 })));
  env.SUBS.m.set('s:junk', JSON.stringify(rec({ sub: { endpoint: 'https://junk.googleapis.com/x', keys } })));
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError('fetch failed'); };
  try {
    for (let i = 0; i < 8; i++) await W.run(env, at(0, '20:59'));
  } finally { globalThis.fetch = realFetch; }
  assert.equal(env.SUBS.m.size, 0, [...env.SUBS.m.keys()].join());
});

test('the address the app calls: only the app may read the answer, and the timer runs the reminders', async () => {
  const env = { SUBS: new KV() }, call = (method, origin, b) => W.default.fetch(new Request('https://w.example/sync', { method, headers: { Origin: origin }, body: b && JSON.stringify(b) }), env);
  const mine = 'https://danielriddell21.github.io', allowed = r => r.headers.get('Access-Control-Allow-Origin');
  const pre = await call('OPTIONS', mine);
  assert.deepEqual([pre.status, allowed(pre)], [204, mine]);
  const now = Math.floor(Date.now() / DAY), ok = await call('POST', mine, body({ last: now }));
  assert.deepEqual([ok.status, allowed(ok), ok.headers.get('Content-Type')], [200, mine, 'application/json']);
  assert.equal(allowed(await call('POST', 'https://evil.example', body({ last: now }))), null);
  assert.equal(await (await call('GET', mine)).text(), 'Casino Trainer notifications');
  let job = null;
  env.SUBS.m.set('s:old', JSON.stringify({ sub: {} })); // from before items were sent: left alone until the app syncs
  W.default.scheduled({}, env, { waitUntil: p => { job = p; } });
  await job;
  assert.ok(env.SUBS.m.has('s:old'));
});

test('long lists of phones are read page by page, and a full service takes nobody new', async () => {
  const seen = [], pages = { undefined: ['a'], two: ['b'] };
  const SUBS = { list: async ({ cursor }) => ({ keys: pages[cursor].map(name => ({ name })), list_complete: cursor === 'two', cursor: 'two' }), get: async k => { seen.push(k); return null; } };
  await W.run({ SUBS }, T0);
  assert.deepEqual(seen, ['a', 'b']);
  const full = { list: async ({ cursor }) => ({ keys: new Array(100000), list_complete: cursor === 'two', cursor: 'two' }), get: async () => null, put: async k => assert.match(k, /^n:/, 'no phone is stored') };
  assert.equal((await post({ SUBS: full }, '/sync', body())).status, 429);
});

test('words for one of a thing, and prizes past day 30', () => {
  const said = [];
  for (let i = 0; i < 400; i++) {
    const r = rec({ last: DAY0, streak: 4, coinN: 1, coinExp: at(0, '23:59'), open: Object.keys(W.SALE_ITEMS), own: [], first: DAY0 - 30 });
    r.sub = { ...r.sub, endpoint: r.sub.endpoint + i };
    said.push(...day(r, 0).sends.map(s => s.msg.body));
  }
  assert.ok(said.some(s => s.startsWith('1 uncollected coin expires soon')));
  assert.ok(said.some(s => / for \d+ hours?\./.test(s)));
  for (const [s, prize] of [[29, /an envelope/], [59, /a bonus wheel/], [89, /an envelope/], [119, /a scratch card/], [149, /a gold chip/]]) {
    assert.match(day(rec({ last: DAY0, streak: s }), 0).sends.map(x => x.msg.body).join(' '), prize, `day ${s + 1}`);
  }
});

// ---------- the set-up, written down in wrangler.jsonc ----------

const C = await import('./check.mjs'), { missing } = await import('../setup/missing.mjs');
const config = C.readConfig();

test('wrangler.jsonc lists everything the Worker needs, with the key the app uses and no private key', async () => {
  const file = C.readConfig(), optional = new Set(['ALLOWED_ORIGIN', 'VAPID_SUBJECT']);
  const used = new Set([...src.matchAll(/env\.([A-Z_]+)/g)].map(m => m[1]));
  const listed = [...file.kv_namespaces.map(k => k.binding), ...Object.keys(file.vars), ...file.secrets.required];
  assert.deepEqual([...used].filter(n => !listed.includes(n) && !optional.has(n)), [], 'the Worker reads something the file leaves out');
  assert.deepEqual(listed.filter(n => !used.has(n)), [], 'the file lists something the Worker never reads');
  const app = await readFile(new URL('../../apps/shell/daily.ts', import.meta.url), 'utf8');
  assert.equal(file.vars.VAPID_PUBLIC, /PUSHCFG\s*=\s*\{\s*url:\s*'[^']+',\s*key:\s*'([^']+)'/.exec(app)[1]);
  assert.ok(!('VAPID_PRIVATE' in file.vars), 'the private key is only named');
  assert.equal(file.kv_namespaces[0].id, 'from-terraform', 'Deploy push puts the real id in');
});

test('a deploy that would lose or change something live is stopped', () => {
  const bindings = () => [
    { name: 'SUBS', type: 'kv_namespace', namespace_id: 'store' },
    { name: 'VAPID_PUBLIC', type: 'plain_text', text: config.vars.VAPID_PUBLIC },
    { name: 'VAPID_PRIVATE', type: 'secret_text' },
  ];
  const { crons } = config.triggers;
  assert.deepEqual(C.lost(config, { bindings: bindings() }, crons), []);
  assert.deepEqual(C.lost(config, { bindings: [] }, []), [], 'something missing is put back by the deploy');
  const other = bindings(); other[0].name = 'PHONES'; other[1].text = 'another key';
  assert.deepEqual(C.lost(config, { bindings: other }, crons), ['PHONES (kv_namespace) is not the same in wrangler.jsonc', 'VAPID_PUBLIC (plain_text) is not the same in wrangler.jsonc']);
  assert.deepEqual(C.lost(config, { bindings: [...bindings(), { name: 'ALLOWED_ORIGIN', type: 'plain_text', text: 'x' }] }, [...crons, '0 0 * * *']), ['ALLOWED_ORIGIN (plain_text) is not the same in wrangler.jsonc', 'the timer 0 0 * * * is not in wrangler.jsonc']);
  const on = { bindings: bindings(), observability: { enabled: false, logs: { enabled: true } }, compatibility_date: config.compatibility_date };
  assert.deepEqual(C.lost(config, on, crons), []);
  assert.deepEqual(C.lost({ ...config, observability: undefined }, on, crons), ['the logs are on, but not in wrangler.jsonc']);
  assert.deepEqual(C.lost(config, { ...on, compatibility_date: '2027-01-01' }, crons), ['the compatibility date is 2027-01-01, newer than in wrangler.jsonc']);
});

test('Set up Cloudflare only makes what is missing', () => {
  const push = { bindings: [{ name: 'SUBS', type: 'kv_namespace' }] }, tables = { bindings: [] };
  assert.deepEqual(missing(push, tables), { reminders: false, tables: false });
  assert.deepEqual(missing(null, tables), { reminders: true, tables: false });
  assert.deepEqual(missing({ bindings: [] }, null), { reminders: true, tables: true });
});

test('only the private key that belongs to the public one is let through', async () => {
  const { env } = await serverKeys(), { env: another } = await serverKeys();
  assert.equal(await C.pair(env.VAPID_PUBLIC, env.VAPID_PRIVATE), true);
  assert.equal(await C.pair(env.VAPID_PUBLIC, another.VAPID_PRIVATE), false);
  assert.equal(await C.pair(env.VAPID_PUBLIC, 'not a key'), false);
});
