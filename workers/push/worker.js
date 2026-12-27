// Casino Trainer notifications.
// Stores each phone's push subscription in KV and decides, every 15 minutes,
// whether to send it a notification. The app only reports its state; all
// timing is chosen here. Holds no progress data beyond what the notifications
// need: streak, last day practised, repairs used, coin expiry, owned shop items
// and the phone's timezone. For a day it also counts new phones by internet
// address, scrambled so the address can't be read back.
//
// Bindings:  SUBS (KV namespace)
// Variables: VAPID_PUBLIC (text), VAPID_PRIVATE (secret)
// Optional:  ALLOWED_ORIGIN, VAPID_SUBJECT

// ---------- schedule (phone's local time, edit freely) ----------
// Listed most important first: if the daily cap is reached, the first one wins.
const SCHEDULE = {
  xmas:      { from: '10:00', to: '21:00' }, // Christmas Day only
  streak:    { from: '19:00', to: '21:00' }, // streak alive, not practised today
  lost:      { from: '09:00', to: '11:00' }, // streak lost yesterday, still repairable
  milestone: { from: '19:00', to: '21:00' }, // practised today, tomorrow is a milestone day
  sale:      { from: '12:00', to: '19:00' }, // a flash sale starts
  coins:     { from: '17:00', to: '20:00' }, // uncollected coins expire within 24 hours
  warmup:    { from: '08:00', to: '10:30' }, // not practised today
  comeback:  { from: '11:00', to: '13:00' }, // away 2 days, then 5 days, then stop
};
const QUIET = { from: '21:30', to: '08:00' }; // never send in here
const DAILY_CAP = 2;          // pushes per local day
const IGNORED_LIMIT = 3;      // pushes in a row without the app being opened...
const PAUSE_DAYS = [7, 14];   // ...pauses everything for this long (the second pause in a row is longer)
const COMEBACK_DAYS = [2, 5]; // days missed when a comeback is sent
const SALE = { firstDays: 3, perWeek: 2, chance: 35, pct: [30, 40, 50], hours: [1, 2, 3] };
const CRON_STEP = 15;         // minutes between cron runs, matches the trigger
// Manual test: set "test": true on a phone's KV entry and the next run sends this,
// ignoring the schedule, quiet hours, cap and pause. The flag is then cleared.
const TEST_MSG = { title: 'Testing, testing', body: 'Notifications are working. See you at the table.', tag: 'test', n: 'test' };

// Shop items a flash sale can pick (free items are never on sale).
const SALE_ITEMS = {
  'felt.blue': 'Ocean blue felt', 'felt.red': 'Burgundy felt', 'felt.black': 'Midnight felt', 'felt.purple': 'Royal purple felt',
  'felt.gold': 'Gilded felt', 'felt.navy': 'Midnight blue felt',
  'cb.blue': 'Classic blue card backs', 'cb.green': 'Racing green card backs', 'cb.gold': 'Gold leaf card backs',
  'cb.deco': 'Art Deco card backs', 'cb.diamond': 'Diamond card backs', 'cb.royale': 'Royale stripes card backs',
  'chips.pastel': 'Pastel chips', 'chips.neon': 'Neon chips', 'chips.noir': 'Black & gold chips', 'chips.platinum': 'Platinum chips',
  'wheel.noir': 'Black & gold wheel', 'wheel.neon': 'Neon wheel', 'wheel.mahogany': 'Mahogany wheel', 'wheel.sapphire': 'Sapphire wheel',
  'wheel.rose': 'Rose gold wheel', 'wheel.deco': 'Art Deco wheel', 'wheel.marble': 'Marble wheel', 'wheel.stars': 'Starlight wheel',
  'ball.gold': 'Gold ball', 'ball.crystal': 'Crystal ball', 'ball.ruby': 'Ruby ball', 'ball.rose': 'Rose gold ball',
  'ball.pearl': 'Pearl ball', 'ball.jade': 'Jade ball', 'ball.eight': 'Eight ball', 'ball.glow': 'Glow ball',
  'cel.confetti': 'Confetti', 'cel.sparks': 'Gold sparks', 'cel.fireworks': 'Fireworks', 'cel.flames': 'Flames',
  'cel.goldrain': 'Golden rain',
  'frame.silver': 'Silver frame', 'frame.gold': 'Gold frame', 'frame.diamond': 'Diamond frame', 'frame.platinum': 'Platinum frame',
  'art.suits': 'Suits card design', 'art.deco': 'Deco fans card design', 'art.banknote': 'Banknote card design',
  'art.wheel': 'Wheel card design', 'art.royal': 'Royal flush card design', 'art.skyline': 'Skyline card design',
  'look.vintage': 'Vintage strategy card', 'look.midnight': 'Midnight strategy card', 'look.blueprint': 'Blueprint strategy card',
  'look.neon': 'Neon strategy card',
  'title.shark': 'Card Shark title', 'title.roller': 'High Roller title', 'title.whale': 'Whale title', 'title.prof': 'The Professor title',
  'title.ice': 'Ice cold title',
  'cf.four': 'Four-colour cards', 'cf.jumbo': 'Jumbo cards', 'cf.vintage': 'Vintage cards', 'cf.minimal': 'Minimal cards',
  'cf.ivory': 'Ivory classic cards',
  'fd.logo': 'Printed logo felt', 'fd.goldleaf': 'Gold leaf felt', 'fd.velvet': 'Velvet felt',
  'coin.silver': 'Silver coins', 'coin.rose': 'Rose gold coins', 'coin.ancient': 'Ancient coins', 'coin.blackgold': 'Black & gold coins',
  'ce.dotted': 'Dots chip edges', 'ce.double': 'Double ring chip edges', 'ce.goldrim': 'Gold rim chip edges',
  'ce.brass': 'Brass rim chip edges',
};

const MAX_SUBS = 200;
const JOINS = 5;               // new phones a day from one internet address, so nobody fills the service with made-up ones
const MAX_BODY = 4000;
const DAY_MS = 86400000;
const PUSH_HOSTS = new Set(['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com']);
const PUSH_SUFFIX = '.notify.windows.com';
const FAIL_LIMIT = 8;          // failed sends in a row before a record is dropped
const STALE_DAYS = 60;         // records not synced for this long are dropped

const enc = new TextEncoder();
const b64u = bytes => btoa(String.fromCodePoint(...bytes)).replaceAll('+', '-').replaceAll('/', '_').split('=')[0];
const unb64u = s =>
  Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.codePointAt(0));
const concat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

// ---------- web push (RFC 8291 encryption, RFC 8292 VAPID) ----------

async function hkdf(salt, ikm, info, bytes) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

async function encryptPayload(sub, text, fixed = {}) {
  const uaPublic = unb64u(sub.keys.p256dh);
  const authSecret = unb64u(sub.keys.auth);
  const asKeys = fixed.keys || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asKeys.privateKey, 256));
  const salt = fixed.salt || crypto.getRandomValues(new Uint8Array(16));
  const ikm = await hkdf(authSecret, ecdh, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(enc.encode(text), new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 16, 0, 65]), asPublic, data); // record size 4096
}

async function vapidAuth(endpoint, env) {
  const pub = unb64u(env.VAPID_PUBLIC);
  const key = await crypto.subtle.importKey('jwk',
    { kty: 'EC', crv: 'P-256', x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: env.VAPID_PRIVATE },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: env.VAPID_SUBJECT || 'https://github.com/danielriddell21/casino-trainer',
  })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body)));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${env.VAPID_PUBLIC}`;
}

async function sendPush(sub, message, env) {
  return fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await vapidAuth(sub.endpoint, env),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '7200',
      Urgency: 'normal',
    },
    body: await encryptPayload(sub, JSON.stringify(message)),
  });
}

// ---------- schedule ----------

// FNV-1a, so each phone gets its own stable time inside each window.
function fnv(s) {
  let h = 0x811c9dc5;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0;
  return h;
}

function clock(rec, now) {
  const local = now - rec.tz * 60000;
  const day = Math.floor(local / DAY_MS);
  return { day, min: Math.floor((local - day * DAY_MS) / 60000) };
}

function quiet(min) {
  const a = mins(QUIET.from), b = mins(QUIET.to);
  return a > b ? min >= a || min < b : min >= a && min < b;
}

// Minute of the day this phone gets this type today: inside the window, with
// room for one more cron run before it closes.
function target(rec, type, day) {
  const a = mins(SCHEDULE[type].from), span = mins(SCHEDULE[type].to) - a - CRON_STEP;
  return a + (span > 0 ? fnv(`${rec.sub.endpoint}|${day}|${type}`) % span : 0);
}

const isMilestone = s => [3, 7, 14, 30].includes(s) || (s > 30 && s % 30 === 0);
const streakText = s => `🔥 ${s}-day streak`;
const PRIZE = { 3: 'a scratch card', 7: 'a gold chip', 14: 'a bonus wheel', 30: 'an envelope' };
const prize = s => PRIZE[s] || [PRIZE[3], PRIZE[7], PRIZE[14], PRIZE[30]][(s / 30) % 4];

function salePick(rec, day, now) {
  if (rec.sent.sale === day || (rec.sale && rec.sale.until > now)) return null;
  if (day - rec.first < SALE.firstDays) return null;
  if ((rec.sales || []).filter(d => d > day - 7).length >= SALE.perWeek) return null;
  if (fnv(`${rec.sub.endpoint}|${day}|salechance`) % 100 >= SALE.chance) return null;
  const pool = Object.keys(SALE_ITEMS).filter(k => !rec.own.includes(k) && (rec.open || []).includes(k));
  if (!pool.length) return null;
  const h = fnv(`${rec.sub.endpoint}|${day}|sale`);
  const k = pool[h % pool.length];
  return { k, pct: SALE.pct[h % SALE.pct.length], hours: SALE.hours[(h >>> 8) % SALE.hours.length] };
}

// Each returns { key, msg } when the type applies to this phone today, else null.
const TYPES = {
  xmas(rec, day) {
    const d = new Date(day * DAY_MS);
    if (d.getUTCMonth() !== 11 || d.getUTCDate() !== 25 || rec.sent.xmas === day) return null;
    return { key: day, msg: { title: 'Merry Christmas from the house! 🎄', body: 'The floor manager\'s had three sherries. Play nice.' } };
  },
  streak(rec, day) {
    if (rec.last !== day - 1 || rec.streak < 1 || rec.sent.streak === day) return null;
    return { key: day, msg: { title: 'Midnight\'s coming', body: `Your ${streakText(rec.streak)} is on the line. One warm-up and it's safe.` } };
  },
  lost(rec, day) {
    if (!rec.last || rec.last !== day - 2 || rec.streak < 1 || rec.sent.lost === rec.last) return null;
    return { key: rec.last, msg: { title: 'Streak lost', body: `Your ${streakText(rec.streak)} slipped away. I can fix it today for ${50 * 2 ** rec.rep} coins.` } };
  },
  milestone(rec, day) {
    if (rec.last !== day || !isMilestone(rec.streak + 1) || rec.sent.milestone === day) return null;
    return { key: day, msg: { title: 'Big day tomorrow', body: `Day ${rec.streak + 1} tomorrow, and I've put ${prize(rec.streak + 1)} aside for you.` } };
  },
  sale(rec, day, now) {
    const p = salePick(rec, day, now);
    if (!p) return null;
    const h = p.hours === 1 ? '1 hour' : `${p.hours} hours`;
    return { key: day, sale: p, msg: { title: 'Flash sale', body: `Between us: ${SALE_ITEMS[p.k]} is ${p.pct}% off for ${h}.` } };
  },
  coins(rec, day, now) {
    if (!rec.coinExp || !rec.coinN || rec.coinExp <= now || rec.coinExp - now > DAY_MS || rec.sent.coins === rec.coinExp) return null;
    const n = rec.coinN === 1 ? '1 uncollected coin expires' : `${rec.coinN} uncollected coins expire`;
    return { key: rec.coinExp, msg: { title: 'Coins on the floor', body: `${n} soon. I can't hold them forever.` } };
  },
  warmup(rec, day) {
    const fresh = !rec.last && day - rec.first < 3;
    if (rec.last === day || (rec.last < day - 1 && !fresh) || rec.sent.warmup === day) return null;
    const keep = rec.last === day - 1 && rec.streak > 0 ? ` Your ${streakText(rec.streak)} is waiting.` : '';
    return { key: day, msg: { title: 'Daily warm-up', body: `Table's open. Ten hands, three payouts, two minutes.${keep}` } };
  },
  comeback(rec, day) {
    const missed = day - rec.last - 1;
    if (!rec.last || !COMEBACK_DAYS.includes(missed)) return null;
    if (missed === COMEBACK_DAYS[0] && rec.sent.lost === rec.last) return null; // the lost push was this absence's first
    const key = `${rec.last}:${missed}`;
    if (rec.sent.comeback === key) return null;
    return { key, msg: { title: 'Your seat\'s still warm', body: 'A two-minute warm-up and you\'re back on track.' } };
  },
};
const LINK = { sale: 'shop' };

// The floor manager signs every push. Ignored pushes in a row raise the guilt level:
// the 2nd gets a line added, the 3rd is replaced and starts a pause (longer the second time).
const SIGN = '🎩 ';
const GUILT = [
  { title: 'These reminders don\'t seem to be working', body: 'I\'ll stop sending them for a week. Your seat\'s still here.' },
  { title: 'I\'ll stop for now', body: 'I\'ll keep your seat. The table\'s yours whenever you\'re ready.' },
];
function voice(rec, type, msg) {
  if (type === 'xmas') return { type, msg: { ...msg, tag: type, n: type } }; // no guilt at Christmas
  const n = (rec.miss || 0) + 1;
  if (n >= IGNORED_LIMIT) return { type: 'guilt', msg: { ...GUILT[Math.min(rec.paused || 0, GUILT.length - 1)], tag: 'guilt', n: 'warmup' } };
  const body = n === 2 ? `${msg.body} Haven't seen you in a bit.` : msg.body;
  return { type, msg: { ...msg, body, tag: type, n: LINK[type] || type } };
}

// Decide what, if anything, to send now. Returns { msg, rec } with the record
// as it should be saved once the push is accepted, or null.
function plan(rec, now) {
  if (rec.test === true) {
    const { test, ...rest } = rec;
    return { type: 'test', msg: { ...TEST_MSG, title: SIGN + TEST_MSG.title }, rec: rest };
  }
  if (rec.pause > now) return null;
  const { day, min } = clock(rec, now);
  if (quiet(min)) return null;
  const sentToday = rec.sent.day === day ? rec.sent.n : 0;
  let laterHigher = 0;
  for (const type of Object.keys(SCHEDULE)) {
    const hit = TYPES[type](rec, day, now);
    const at = target(rec, type, day);
    if (hit && min < at) laterHigher++;
    if (hit && min >= at && min < mins(SCHEDULE[type].to)) {
      if (sentToday + 1 + laterHigher > DAILY_CAP) return null;
      const v = voice(rec, type, hit.msg);
      const sent = v.type === 'guilt' ? { ...hit, sale: null } : hit;
      return { type: v.type, msg: { ...v.msg, title: SIGN + v.msg.title }, rec: after(rec, type, sent, day, now, sentToday) };
    }
  }
  return null;
}

function after(rec, type, hit, day, now, sentToday) {
  const next = { ...rec, sent: { ...rec.sent, [type]: hit.key, day, n: sentToday + 1 }, miss: (rec.miss || 0) + 1 };
  if (type === 'xmas') return { ...next, miss: rec.miss || 0 }; // and ignoring it doesn't count
  if (hit.sale) {
    const [c, id] = hit.sale.k.split('.');
    next.sale = { c, id, pct: hit.sale.pct, until: now + hit.sale.hours * 3600000 };
    next.sales = [...(rec.sales || []).filter(d => d > day - 7), day];
  }
  if (next.miss >= IGNORED_LIMIT) {
    const p = rec.paused || 0;
    next.pause = now + PAUSE_DAYS[Math.min(p, PAUSE_DAYS.length - 1)] * DAY_MS;
    next.miss = 0;
    next.paused = p + 1;
  }
  return next;
}

// ---------- subscriptions ----------

const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

function validSub(sub) {
  try {
    const u = new URL(sub.endpoint);
    return u.protocol === 'https:' && u.href.length < 600 && (PUSH_HOSTS.has(u.hostname) || u.hostname.endsWith(PUSH_SUFFIX)) &&
      unb64u(sub.keys.p256dh).length === 65 && unb64u(sub.keys.auth).length === 16;
  } catch { return false; }
}

// Returns the cleaned state from a /sync body, or null if anything is off.
function readState(b, now) {
  if (!b?.sub || !validSub(b.sub)) return null;
  const nums = int(b.tz, -840, 840) && int(b.last, 0, 1e6) && int(b.streak, 0, 1e5) && int(b.rep, 0, 30) && int(b.coinN, 0, 1000);
  const exp = b.coinExp === null || int(b.coinExp, now - DAY_MS, now + 8 * DAY_MS);
  const list = a => Array.isArray(a) && a.length <= 100 && a.every(k => typeof k === 'string' && k.length <= 24);
  const own = list(b.own), open = b.open === undefined || list(b.open);
  if (!nums || !exp || !own || !open) return null;
  const items = a => a.filter(k => Object.hasOwn(SALE_ITEMS, k)).sort((x, y) => x.localeCompare(y));
  return {
    sub: { endpoint: b.sub.endpoint, keys: { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } },
    tz: b.tz, last: b.last, streak: b.streak, rep: b.rep, coinExp: b.coinExp, coinN: b.coinN,
    own: items(b.own), open: items(b.open || []),
  };
}

async function countSubs(env, cursor) {
  const r = await env.SUBS.list({ prefix: 's:', cursor });
  return r.keys.length + (r.list_complete ? 0 : await countSubs(env, r.cursor));
}

// The part of an internet address that stays with one home or phone: all of an IPv4 address, the first half of an IPv6 one.
function home(ip) {
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::').map(x => (x ? x.split(':') : []));
  const all = tail ? [...head, ...new Array(8 - head.length - tail.length).fill('0'), ...tail] : head;
  return all.slice(0, 4).join(':');
}

// Counts a new phone against its address. KV is slow to show what was just written, so a burst is caught by this Worker's own count.
// The address is only kept scrambled, under a name that changes every day, and goes after a day.
let joins = { day: 0, by: new Map() };
async function mayJoin(ip, env, now) {
  const day = Math.floor(now / DAY_MS);
  const name = 'n:' + await hash([env.VAPID_PRIVATE, day, home(ip)].join());
  if (joins.day !== day) joins = { day, by: new Map() };
  const here = (joins.by.get(name) || 0) + 1;
  joins.by.set(name, here);
  if (here > JOINS) return false;
  const kept = Number(await env.SUBS.get(name)) || 0;
  if (kept >= JOINS) return false;
  await env.SUBS.put(name, String(Math.max(here, kept + 1)), { expirationTtl: DAY_MS / 1000 });
  return true;
}

const appOrigin = env => env.ALLOWED_ORIGIN || 'https://danielriddell21.github.io';

function cors(req, env) {
  const allowed = appOrigin(env);
  const h = { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', Vary: 'Origin' };
  if (req.headers.get('Origin') === allowed) h['Access-Control-Allow-Origin'] = allowed;
  return h;
}

const STATE_KEYS = ['sub', 'tz', 'last', 'streak', 'rep', 'coinExp', 'coinN', 'own', 'open'];
const same = (a, b) => STATE_KEYS.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));

async function sync(b, env, now, ip) {
  const state = readState(b, now);
  if (!state) return new Response('invalid', { status: 400 });
  const key = 's:' + await hash(state.sub.endpoint);
  const old = await env.SUBS.get(key, 'json');
  if (!old && !await mayJoin(ip, env, now)) return new Response('too many new phones', { status: 429 });
  if (!old && await countSubs(env) >= MAX_SUBS) return new Response('full', { status: 429 });
  const base = { first: old?.first ?? clock(state, now).day, sent: old?.sent || {}, sales: old?.sales || [], sale: old?.sale || null };
  // Opening the app counts as seeing the last pushes: clear the ignore count and any pause.
  const day = clock(state, now).day;
  const rec = { ...base, ...state, miss: 0, pause: 0, paused: 0, fail: 0, seen: day };
  if (!old || !same(old, rec) || old.miss || old.pause || old.paused || old.fail || old.seen !== day || 'test' in old) await env.SUBS.put(key, JSON.stringify(rec));
  const sale = rec.sale && rec.sale.until > now ? rec.sale : null;
  return Response.json({ sale });
}

async function handle(req, env, now = Date.now()) {
  const url = new URL(req.url);
  if (req.method !== 'POST' || (url.pathname !== '/sync' && url.pathname !== '/unsubscribe')) return new Response('Casino Trainer notifications');
  if (req.headers.get('Origin') !== appOrigin(env)) return new Response('only for the app', { status: 403 });
  const text = await req.text();
  if (text.length > MAX_BODY) return new Response('too large', { status: 413 });
  let b;
  try { b = JSON.parse(text); } catch { return new Response('bad json', { status: 400 }); }
  if (url.pathname === '/sync') return sync(b, env, now, req.headers.get('CF-Connecting-IP') || '');
  if (b && typeof b.endpoint === 'string' && b.endpoint.length < 600) await env.SUBS.delete('s:' + await hash(b.endpoint));
  return new Response('ok');
}

// ---------- cron, every 15 minutes ----------

async function runOne(env, name, now) {
  const rec = await env.SUBS.get(name, 'json');
  if (!rec || !Array.isArray(rec.own)) return; // old record: wait for the app to sync
  if (!validSub(rec.sub) || (rec.seen !== undefined && clock(rec, now).day - rec.seen > STALE_DAYS)) { await env.SUBS.delete(name); return; }
  const p = plan(rec, now);
  if (!p) return;
  let res = null;
  try { res = await sendPush(rec.sub, p.msg, env); } catch { res = null; }
  if (res && (res.status === 404 || res.status === 410)) await env.SUBS.delete(name);
  else if (res?.ok) await env.SUBS.put(name, JSON.stringify({ ...p.rec, fail: 0 }));
  else if ((rec.fail || 0) + 1 >= FAIL_LIMIT) await env.SUBS.delete(name);
  else await env.SUBS.put(name, JSON.stringify({ ...rec, fail: (rec.fail || 0) + 1 }));
}

async function run(env, now = Date.now(), cursor = undefined) {
  const r = await env.SUBS.list({ prefix: 's:', cursor });
  await Promise.all(r.keys.map(k => runOne(env, k.name, now)));
  if (!r.list_complete) await run(env, now, r.cursor);
}

export default {
  async fetch(req, env) {
    const c = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: c });
    const res = await handle(req, env);
    return new Response(res.body, { status: res.status, headers: { ...c, 'Content-Type': res.headers.get('Content-Type') || 'text/plain' } });
  },
  scheduled(event, env, ctx) { ctx.waitUntil(run(env)); },
};
