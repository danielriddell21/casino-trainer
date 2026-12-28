/* The warm-up, the streak, the daily goal, nudges and reminders. */
import { warmUp, warmedUp } from './Popups.svelte';
import { $, app, factYes, haptic, ls, parts, reward, riskToast, toast, xclose, xmod, xq, type Facts } from '@casino/state';
import { evToast, milestone, type Sale } from './events.ts';
import { NAV, PSC, show } from './nav.ts';
import { msPending } from './start.ts';
import { renderSet } from './settings.ts';

/* what is saved about the days. Days are numbered (today() in Practice). last: the last one that counted. streak, best: in a row, now and ever. goal: answers a day.
   cnt, cd: answers so far, and on which day. wu: the last warm-up. dbl: when double coins end. ms: milestones paid. hist: every day that counted. ask: when the
   warm-up last asked. nd, ndd: nudges given, and on which day. rep: streak repairs. dw: the last daily spin. lostSeen: when a lost streak was last told */
interface Day {
  last: number;
  streak: number;
  best: number;
  goal: number;
  cnt: number;
  cd: number;
  wu: number;
  dbl: number;
  ms: Record<string, number>;
  hist: number[];
  ask?: number;
  nd?: Record<string, number>;
  ndd?: number;
  rep?: number;
  dw?: number;
  lostSeen?: number;
}
export let DAY: Day = { last: 0, streak: 0, best: 0, goal: 20, cnt: 0, cd: 0, wu: 0, dbl: 0, ms: {}, hist: [] };
/* the warm-up under way. i: how many are done. day: the day it counts for. p: each answer, 1 or 0 */
export let WARM: { i: number; day: number; p: number[] } | null = null;

export function saveDay() {
  ls('ct_day', DAY);
  pushSoon();
}

export function curStreak() {
  return DAY.last >= parts.practice.today() - 1 ? DAY.streak : 0;
}

export function coinMult() {
  const s = curStreak();
  let m = 1;
  if (s >= 3) m = s >= 7 ? 2 : 1.5;
  if (Date.now() < DAY.dbl) m *= 2;
  return Math.min(3, m);
}

export function pr(a: number) {
  return Math.round(a * coinMult());
}

/* what waits until the warm-up is over */
let WARMQ: (() => void)[] = [];

function afterWarm(f: () => void) {
  if (WARM) {
    WARMQ.push(f);
  } else {
    f();
  }
}

export function creditDay(why: string, day?: number) {
  const td = day || parts.practice.today();
  if (DAY.last >= td) return false;
  DAY.streak = DAY.last === td - 1 ? DAY.streak + 1 : 1;
  if (DAY.streak === 1) {
    DAY.ms = {};
  }
  DAY.last = td;
  DAY.best = Math.max(DAY.best, DAY.streak);
  if (!DAY.hist.includes(td)) {
    DAY.hist.push(td);
  }
  DAY.hist = DAY.hist.slice(-400);
  saveDay();
  dayUI();
  const s = DAY.streak;
  const mk = [3, 7, 14, 30].includes(s) || (s > 30 && s % 30 === 0);
  setTimeout(
    () => {
      if (mk && !DAY.ms[s]) {
        afterWarm(() => {
          xq(() => {
            milestone(s);
          });
        });
      } else if (why !== 'warm') toastDay(why);
    },
    why === 'warm' ? 0 : 700,
  );
  return true;
}

export function goalTick() {
  const td = parts.practice.today();
  if (DAY.cd !== td) {
    DAY.cd = td;
    DAY.cnt = 0;
  }
  DAY.cnt++;
  saveDay();
  dayUI();
  if (DAY.cnt >= DAY.goal) creditDay('goal');
}

function toastDay(why: string) {
  toast(`${why === 'goal' ? 'Daily goal hit!' : 'Warm-up done!'} 🔥 ${DAY.streak}${DAY.streak === 1 ? ' day' : ' days'}`, {
    mood: 'wow',
    gold: false,
    ms: 2600,
  });
}

export function dayUI() {
  parts.practice.pracUI();
  parts.practice.badgeCheck();
}

export function warmAsk(force?: boolean) {
  if (DAY.wu >= parts.practice.today() || WARM || WARMASK || (!force && DAY.ask === parts.practice.today())) return;
  WARMASK = true;
  xq(() => {
    WARMASK = false;
    if (DAY.wu >= parts.practice.today() || WARM) return;
    DAY.ask = parts.practice.today();
    saveDay();
    xmod(warmUp, { streak: curStreak() });
  });
}

let WARMASK = false;

export function warmStart() {
  xclose();
  parts.practice.runClear();
  WARM = { i: 0, day: parts.practice.today(), p: [] };
  NAV.g = 'bj';
  NAV.v = 'prac';
  show();
  parts.practice.newDrill();
  parts.practice.drShow();
  parts.practice.ptWaitSet(false);
  dayUI();
}

export function warmStep(ok: boolean) {
  if (!WARM) return;
  WARM.i++;
  WARM.p.push(ok ? 1 : 0);
  dayUI();
}

export function warmDone() {
  const wd = WARM?.day || parts.practice.today();
  WARM = null;
  DAY.wu = Math.max(DAY.wu || 0, wd);
  saveDay();
  const cr = creditDay('warm', wd);
  DAY.dbl = Date.now() + 15 * 60000;
  saveDay();
  const s = DAY.streak;
  const mk = [3, 7, 14, 30].includes(s) || (s > 30 && s % 30 === 0);
  if (!(cr && mk)) xmod(warmedUp, { streak: s });
  const q = WARMQ;
  WARMQ = [];
  q.forEach(f => {
    xq(f);
  });
  if (!q.length) {
    msPending();
  }
  setTimeout(() => {
    reward(10, 'Warm-up', document.querySelector('#xmod .xb') || $('wal'));
  }, 300);
  dayUI();
}

/* ---------- nudges ---------- */
function badgeNear() {
  const out: [string, number][] = [];
  function w(pre: string[]) {
    return parts.practice.wkStat(pre);
  }
  const s1 = w(['H12', 'H13', 'H14', 'H15', 'H16']);
  const s2 = w(['S13', 'S14', 'S15', 'S16', 'S17', 'S18', 'S19', 'S20']);
  const s3 = w(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10']);
  out.push(
    ['🌱 First steps', 10 - parts.practice.DS.c],
    ['🪨 Stiff upper lip', s1[1] >= 0.9 ? 100 - s1[0] : 99],
    ['🂡 Soft touch', s2[1] >= 0.9 ? 50 - s2[0] : 99],
    ['✂️ Pair master', s3[1] >= 0.9 ? 50 - s3[0] : 99],
    ['🎯 Payout pro', parts.practice.RQ.st >= 6 ? 10 - parts.practice.RQ.st : 99],
  );
  return out.filter(x => x[1] > 0 && x[1] <= 3);
}

export function nudge() {
  const td = parts.practice.today();
  DAY.nd = DAY.nd || {};
  if (DAY.ndd !== td) {
    DAY.nd = {};
    DAY.ndd = td;
  }
  const left = DAY.goal - (DAY.cd === td ? DAY.cnt : 0);
  if ((left === 3 || left === 1) && !DAY.nd[`g${left}`]) {
    DAY.nd[`g${left}`] = 1;
    evToast(left === 1 ? "1 more for today's goal!" : "3 more for today's goal");
    saveDay();
    return;
  }
  const b = badgeNear()[0];
  if (b && !DAY.nd[b[0]]) {
    DAY.nd[b[0]] = 1;
    saveDay();
    evToast(`${b[1]} to go for ${b[0]}`);
  }
}

export function riskBanner() {
  const h = new Date().getHours();
  const td = parts.practice.today();
  if (WARM || h < 18 || DAY.last !== td - 1 || curStreak() < 1) return;
  const left = Math.max(0, DAY.goal - (DAY.cd === td ? DAY.cnt : 0));
  if (!left) return;
  riskToast(DAY.streak, left);
}

/* ---------- reminders (installed app only, needs the push service) ---------- */
const PUSHCFG = {
  url: 'https://casino-trainer-push.cloudflare-vu79m.workers.dev',
  key: 'BCAeZ1YndbjaqxZHt0taPuyGuP7CCcNH1bWw-N7nuN8q8LSRiX20SsEbjCgIE-3p-YBJpFdgMoyyjk9Pnb0lDNc',
};

export let PSUB: boolean | null = null;
let PLAST: string | null = null;
let PT = 0;
const PUSHN = new Set(['warmup', 'streak', 'comeback', 'lost', 'milestone', 'shop', 'coins']);
export const NH = pushHint();

export function pushOK() {
  return !!(
    PUSHCFG.url &&
    PUSHCFG.key &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window &&
    (navigator.standalone || window.matchMedia?.('(display-mode: standalone)').matches)
  );
}

function pushShow() {
  return !!PUSHCFG.url && !!PUSHCFG.key;
}

function pkey(s: string) {
  const p = '='.repeat((4 - (s.length % 4)) % 4);
  const b = atob((s + p).replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(b, c => c.codePointAt(0) as number);
}

function pint(v: unknown) {
  return Math.trunc(Number(v)) || 0;
}

function pushState() {
  if (!pushOK()) return Promise.resolve(null);
  return navigator.serviceWorker.ready.then(r => r.pushManager.getSubscription()).catch(() => null);
}

function pushPost(path: string, body: object) {
  return fetch(PUSHCFG.url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
}

function pushBody(sub: PushSubscription) {
  const now = Date.now();
  const wk = 7 * 864e5;
  const exp = app.PCOINS.map(c => (c.ts || now) + wk)
    .filter(t => t > now)
    .sort((a, b) => a - b);
  return {
    sub: sub.toJSON(),
    tz: new Date().getTimezoneOffset(),
    last: pint(DAY.last),
    streak: pint(DAY.streak),
    rep: pint(DAY.rep),
    coinExp: exp.length ? exp[0] : null,
    coinN: exp.filter(t => t < exp[0] + 864e5).length,
    own: Object.keys(parts.shop.SHOP.own).filter(k => parts.shop.SHOP.own[k]),
    open: shopOpenItems(),
  };
}

function shopOpenItems() {
  const o: string[] = [];
  Object.keys(parts.shop.SHOPI).forEach(c => {
    parts.shop.SHOPI[c].it.forEach(x => {
      if (x[2] > 0 && !parts.shop.SHOP.own[`${c}.${x[0]}`] && parts.shop.uOpen(c, x[0])) o.push(`${c}.${x[0]}`);
    });
  });
  return o;
}

function saleSet(s: Sale | null | undefined) {
  if (
    !s ||
    !parts.shop.SHOPI[s.c] ||
    typeof s.id !== 'string' ||
    !Number.isInteger(s.pct) ||
    s.pct < 30 ||
    s.pct > 50 ||
    !(s.until > Date.now() && s.until < Date.now() + 4 * 3600000)
  ) {
    return;
  }
  const it = parts.shop.SHOPI[s.c].it.find(x => x[0] === s.id);
  if (!it || it[2] <= 0 || parts.shop.owned(s.c, s.id) || !parts.shop.uOpen(s.c, s.id)) return;
  ls('ct_sale', { c: s.c, id: s.id, pct: s.pct, until: s.until });
  if (!$('shop').hidden) {
    parts.shop.shAll();
  }
}

export function pushSync(force?: boolean) {
  if (!pushOK()) return;
  pushState()
    .then(sub => {
      PSUB = !!sub;
      if (!sub) return null;
      const b = pushBody(sub);
      const sig = JSON.stringify(b);
      if (!force && sig === PLAST) return null;
      PLAST = sig;
      return pushPost('/sync', b);
    })
    .then(r => {
      if (!r) return null;
      if (!r.ok) {
        throw new Error('sync');
      }
      return r.json();
    })
    .then(d => {
      if (d) {
        saleSet(d.sale);
      }
    })
    .catch(() => {
      PLAST = null;
    });
}

export function pushSoon() {
  if (!pushShow()) return;
  clearTimeout(PT);
  PT = setTimeout(pushSync, 1500);
}

export function pushOn() {
  if (!pushOK()) return;
  Notification.requestPermission()
    .then(p => {
      if (p !== 'granted') {
        throw new Error('denied');
      }
      return navigator.serviceWorker.ready;
    })
    .then(r => r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pkey(PUSHCFG.key) }))
    .then(() => {
      PSUB = true;
      PLAST = null;
      pushSync(true);
      renderSet();
      haptic('good');
    })
    .catch(e => {
      evToast(e?.message === 'denied' ? 'Reminders need notifications allowed in iPhone Settings' : 'Could not turn on reminders');
    });
}

export function pushOff() {
  let s: PushSubscription | null = null;
  return pushState()
    .then(sub => {
      s = sub;
      return sub ? pushPost('/unsubscribe', { endpoint: sub.endpoint }) : null;
    })
    .catch(() => null)
    .then(() => (s ? s.unsubscribe() : null))
    .catch(() => null)
    .then(() => {
      PSUB = false;
      PLAST = null;
    });
}

/* what the Reminders row in Settings shows: '' when this phone can't have them, 'home' when it could from the Home Screen */
export function pushRow() {
  if (!pushShow()) return '';
  if (!pushOK()) return 'home';
  if (PSUB === null) {
    void pushState().then(s => {
      PSUB = !!s;
      renderSet();
    });
  }
  return PSUB ? 'on' : 'off';
}

/* for the debug screen. The phone's own address for its notifications stays out of it */
export async function pushReport() {
  const allowed = 'Notification' in window ? Notification.permission : 'not on this phone';
  const sub = await pushState();
  const server = await fetch(PUSHCFG.url).then(r => `status ${r.status}`, e => `failed: ${e}`);
  const facts: Facts = [['Can have them', factYes(pushOK())], ['Allowed', allowed], ['Signed up', factYes(!!sub)], ['Told the server this visit', factYes(!!PLAST)], ['Server', server]];
  return facts;
}

/* notification taps open ./?n=<type> */
function pushHint() {
  let n = null;
  try {
    const u = new URL(location.href);
    n = u.searchParams.get('n');
    if (n !== null) {
      u.searchParams.delete('n');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    }
  } catch (e) {
    n = null;
    console.warn('Notification link ignored', e);
  }
  return n !== null && PUSHN.has(n) ? n : null;
}

export function pushWarm(n: string | null) {
  return n === 'warmup' || n === 'streak' || n === 'comeback';
}

export function pushGo(n: string | null) {
  if (n === 'shop') {
    parts.shop.shOpen();
  } else if (n === 'coins') {
    NAV.v = 'prac';
    show();
  } else if (n === 'milestone') {
    PSC.open();
  } else if (pushWarm(n)) {
    warmAsk(true);
  }
}

/* what this area listens for, once the page is there */
export function init() {
  (function () {
    try {
      localStorage.removeItem('ct_push');
    } catch (e) {}
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        pushSync(true);
      }
    });
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', e => {
        const n = e.data?.n;
        if (PUSHN.has(n)) {
          pushSync(true);
          xq(() => {
            pushGo(n);
          });
        }
      });
    }
  })();
}
