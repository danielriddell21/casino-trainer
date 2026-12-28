/* History: rounds, weeks and the charts. */
import { info, retFor } from '@casino/rules';
import { $, app, counted, csAt, csDraw, faces, gbp, haptic, ls, motionOff, NAME, parts, Screen, SET, spd, upName } from '@casino/state';
import type { TableCard } from '@casino/state';

/* play history: every hand and spin in Play for 30 days (HMAX at most), newest first, in ct_hist. Practice and career mode are not saved.
   Hand: ['b',seconds,net,[[cards,bet,result,doubled]],dealer cards,[[move,your hand,dealer up,best move or 0,cost]],side and behind results]. Hands saved long
   ago may have an eighth item, what insurance won or lost
   Spin: ['r',seconds,net,number,{bet:stake},half back on zero (1/0),edge cost] */
type Played = [cards: string, bet: number, result: string, doubled: number];
type Move = [move: string, hand: string, up: number, best: string | 0, cost: number];
export type Hand = ['b', seconds: number, net: number, hands: Played[], dealer: string, moves: Move[], side: string, insurance?: number];
export type Spin = ['r', seconds: number, net: number, number: number, bets: Record<string, number>, half: number, edge: number];
type Round = Hand | Spin;
/* a day and its rounds */
interface Day {
  d: number;
  r: Round[];
}

let HS: Round[] = (ls('ct_hist') || []).filter((r: unknown) => Array.isArray(r) && r.length > 6 && Number.isFinite(r[1]) && Number.isFinite(r[2]));

const HMAX = 3000;
const HGAP = 1800;
export let HW = 0;
let HD: number | null = null;

/* H0: the day rounds started being saved (ct_h0). Before it only daily totals exist (ct_dh): right moves, Practice included, and roulette's edge cost. No
   rounds and no net, so those days show as unknown, never as zero */
let H0 = 0;

export function init() {
  H0 = ls('ct_h0');
  if (!H0) {
    H0 = parts.practice.today();
    ls('ct_h0', H0);
  }
  HS.forEach(r => {
    H0 = Math.min(H0, hDay(r[1]));
  });
}

function hOld(d: number) {
  return !app.HX && d < H0;
}

function hFrom() {
  return H0 === parts.practice.today() ? 'today' : hDm(H0);
}

const movesOf = (r: Round) => (r[0] === 'b' ? r[5] : []);

/* one day's right moves or edge cost as [sum, count]: from its rounds, or the old totals before H0 */
function hStat(x: Day, bj: boolean) {
  if (hOld(x.d)) {
    if (!app.DH) {
      app.DH = ls('ct_dh') || {};
    }
    const e = app.DH[x.d] || {};
    return bj ? [+e.bc || 0, +e.bn || 0] : [+e.sx || 0, +e.sp || 0];
  }
  if (!bj) return [x.r.reduce((m, r) => m + (Number(r[6]) || 0), 0), x.r.length];
  const m = x.r.flatMap(movesOf);
  return [m.filter(q => !q[3]).length, m.length];
}

function hAvg(q: number[], bj: boolean) {
  if (!q[1]) return null;
  return ((bj ? 100 : 1) * q[0]) / q[1];
}

/* what each letter of the made-up rounds stands for: won, lost, pushed, or a mistake (12 stood against a 2). Two of each, to take in turn */
type DemoHand = [net: number, cards: string, result: string, dealer: string, move: Move];
const MISTAKE: DemoHand = [-10, 'T♣2♦', 'Lose', '2♥T♠8♣', ['S', '12', 2, 'H', 0.4]];
const PUSH: DemoHand = [0, '9♥9♠', 'Push', '7♠A♦', ['S', '18', 7, 0, 0]];
const DEMO: Record<string, [DemoHand, DemoHand]> = {
  W: [
    [10, 'T♣8♦', 'Win', '7♥T♠', ['S', '18', 7, 0, 0]],
    [10, 'T♥9♠', 'Win', '6♣T♦9♥', ['S', '19', 6, 0, 0]],
  ],
  L: [
    [-10, '9♦9♣', 'Lose', 'T♠9♥', ['S', '18', 10, 0, 0]],
    [-10, 'T♠7♣', 'Lose', 'T♦9♥', ['S', '17', 10, 0, 0]],
  ],
  P: [PUSH, PUSH],
  M: [MISTAKE, MISTAKE],
};

/* HX: made-up rounds shown on the welcome tour instead of HS. Never saved or counted */
export function hDemo() {
  const n = Math.floor(Date.now() / 1000);
  const o: Round[] = [];
  '0WLLWP 1LWLW 3WWLW 4LMLW 6WLWL 8WMWLW 9LLW 11WLWMW 13LWLL 15WWLWP 16MLWL 18WLWW 20LMW 22WMPWL 24LMWL 26MLWP 27WLL 29LWM'
    .split(' ')
    .forEach((s, j) => {
      const d = Number.parseInt(s, 10);
      s.replace(/\d/g, '')
        .split('')
        .forEach((c, i) => {
          const t = n - d * 86400 - 300 - ((j * 1700) % 9e3) - i * 70;
          const [v, ...hand] = DEMO[c][i % 2];
          const [cards, result, dealer, move] = hand;
          let landed = v ? 17 : 0;
          if (v > 0) landed = 32;
          o.push(['b', t, v, [[cards, 10, result, 0]], dealer, [move], '', 0], ['r', t, v || -5, landed, { red: 10 }, 0, 0.14]);
        });
    });
  return o;
}

function hDay(t: number) {
  const d = new Date(t * 1000);
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}

function hDate(n: number) {
  return new Date(n * 86400000);
}

function hTime(t: number) {
  return new Date(t * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function hFmt(n: number, o: Intl.DateTimeFormatOptions) {
  return hDate(n).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
}

function hName(n: number) {
  const a = parts.practice.today() - n;
  if (a === 0) return 'Today';
  return a === 1 ? 'Yesterday' : hFmt(n, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function hNet(x: number) {
  if (!x) return 'Even';
  return (x > 0 ? '+' : '-') + gbp(Math.abs(x));
}

function hSum(a: Round[]) {
  return a.reduce((m, r) => m + r[2], 0);
}

function hAdd(r: Round) {
  const lo = parts.practice.today() - 29;
  HS.unshift(r);
  HS = HS.filter(x => hDay(x[1]) >= lo).slice(0, HMAX);
  ls('ct_hist', HS);
}

export function hCards(cs: TableCard[]) {
  return cs.map(c => (c.r === '10' ? 'T' : c.r) + c.s).join('');
}

export function hDeck(x: string) {
  return (String(x).match(/[A2-9TJQK][♠♥♦♣]/g) || []).map(c => ({ r: c.startsWith('T') ? '10' : c[0], s: c[1], shown: true }));
}

/* a hand that has been paid out. y: your seat, or sit when you only bet behind */
interface Paid {
  sit?: boolean | number;
  hands: { cards: TableCard[]; bet: number; res?: string; dbl?: boolean | number }[];
}
export function histBj(y: Paid, net: number) {
  hAdd([
    'b',
    Math.floor(Date.now() / 1000),
    net,
    y.sit ? [] : y.hands.map((h): Played => [hCards(h.cards), h.bet, h.res || '', h.dbl ? 1 : 0]),
    hCards(parts.blackjack.G.dealer),
    (parts.blackjack.G.log as any[]).filter(d => d.a).map((d): Move => [d.a, d.cards, d.up, d.ok ? 0 : d.bst, Math.round(d.loss * 100) / 100]),
    (parts.blackjack.G.sideMsg || '').replace(/<[^<>]*>/g, ''),
  ]);
}

export function histRl(n: number, net: number, ex: number) {
  hAdd(['r', Math.floor(Date.now() / 1000), net, n, { ...app.RB }, SET.partage ? 1 : 0, Math.round(ex * 100) / 100]);
}

/* sessions: a new one starts after a 30-minute gap or at midnight. Each is {id,day,r:[rounds, newest first]}; id is the time of its first round */
export interface Session {
  id: number;
  day: number;
  r: Round[];
}
function hSes() {
  const out: Session[] = [];
  let cur: Session | null = null;
  let last = 0;
  ((app.HX || HS) as Round[]).forEach(r => {
    const d = hDay(r[1]);
    if (cur?.day !== d || last - r[1] > HGAP) {
      cur = { id: 0, day: d, r: [] };
      out.push(cur);
    }
    cur.r.push(r);
    cur.id = r[1];
    last = r[1];
  });
  return out;
}

function hPick() {
  const g = parts.shell.NAV.g === 'bj' ? 'b' : 'r';
  const lo = parts.practice.today() - 29;
  return hSes()
    .filter(s => s.day >= lo)
    .map(s => ({
      id: s.id,
      day: s.day,
      r: s.r.filter(r => r[0] === g),
    }))
    .filter(s => s.r.length);
}

function hCount(a: Round[]) {
  const h = a.filter(r => r[0] === 'b').length;
  const s = a.length - h;
  const o = [];
  if (h) {
    o.push(counted(h, 'hand'));
  }
  if (s) {
    o.push(counted(s, 'spin'));
  }
  return o.join(', ') || 'No rounds';
}

function hBad(r: Round) {
  return r[0] === 'b' && SET.level !== 'clean' ? r[5].filter(m => m[3]) : [];
}

function hTot(cs: string) {
  const c = hDeck(cs);
  const t = info(c).t;
  return c.length === 2 && t === 21 ? 'blackjack' : String(t);
}

function hHead(r: Round) {
  if (r[0] === 'r') return r[3] === 0 ? '0 green' : `${r[3]} ${parts.roulette.colName(r[3])}`;
  const h = r[3];
  if (!h.length) return 'Bet behind';
  if (h.length > 1) return `Split, won ${h.filter(x => x[2] === 'Win').length} of ${h.length}`;
  const result: Record<string, string> = { Win: 'Won', Lose: 'Lost' };
  return (result[h[0][2]] || h[0][2]) + (h[0][3] ? ', doubled' : '');
}

function hSub(r: Round) {
  if (r[0] === 'r') {
    return Object.keys(r[4])
      .map(b => `${gbp(+r[4][b])} on ${parts.roulette.bName(b)}`)
      .join(', ');
  }
  const dl = `dealer ${hTot(r[4])}`;
  if (!r[3].length) return `Sat out, ${dl}`;
  return `${r[3].map(h => hTot(h[0])).join(' and ')} vs ${dl}`;
}

function hShort(v: number) {
  const a = Math.abs(v);
  if (!v) return 'Even';
  const places = a < 9950 ? 1 : 0;
  return (v > 0 ? '+£' : '-£') + (a < 1000 ? Math.round(a) : `${(a / 1000).toFixed(places)}k`);
}

/* Rounds: HW is the week shown, 0 for the last 7 days back to -3; HD is the day picked, or null. The oldest week also lists the 2 days before it, so all 30 can
   be reached */
function hWeek() {
  const b = parts.practice.today() + HW * 7;
  return { a: b - 6, b, lo: HW === -3 ? parts.practice.today() - 29 : b - 6 };
}

function hDays(n: number) {
  const P = hPick();
  const o: Day[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = parts.practice.today() - i;
    o.push({
      d,
      r: P.filter(s => s.day === d).flatMap(s => s.r),
    });
  }
  return o;
}

function hDm(d: number) {
  return hFmt(d, { day: 'numeric', month: 'short' });
}

/* the bar over the days: the week shown, what was played in it and which way it can still go */
export function weekBar() {
  const k = hWeek();
  const A = hPick()
    .filter(s => s.day >= k.lo && s.day <= k.b)
    .flatMap(s => s.r);
  return {
    title: HW ? `${hDm(k.a)} to ${hDm(k.b)}` : 'Last 7 days',
    count: hCount(A),
    played: A.length > 0,
    net: hSum(A),
    first: HW <= -3,
    last: HW >= 0,
  };
}

/* the dot under a day: u up, d down, e even, q not recorded */
function hDot(n: number, no: boolean, old: boolean) {
  if (no) return old ? 'q' : '';
  if (n > 0) return 'u';
  return n < 0 ? 'd' : 'e';
}

/* the last 28 days as four weeks of seven, one after the other in the strip */
export function weeks() {
  const D = hDays(28).map(x => {
    const n = hSum(x.r);
    const no = !x.r.length;
    const old = no && hOld(x.d);
    const unplayed = old ? 'not recorded' : 'no play';
    const pr = parts.shell.DAY.hist.includes(x.d);
    return {
      d: x.d,
      name: `${hName(x.d)}, ${no ? unplayed : hNet(n)}${pr ? ', practised' : ''}`,
      on: HD === x.d,
      none: no,
      wd: hFmt(x.d, { weekday: 'short' }),
      n: hDate(x.d).getUTCDate(),
      dot: hDot(n, no, old),
      practised: pr,
    };
  });
  return [0, 7, 14, 21].map(w => D.slice(w, w + 7));
}

/* the sessions of the day or week shown. With none, `none` says why: nothing played that week, or nothing recorded yet */
export function sessions() {
  const k = hWeek();
  const P = hPick();
  const list = P.filter(s => (HD ? s.day === HD : s.day >= k.lo && s.day <= k.b));
  const g = parts.shell.NAV.g === 'bj' ? 'hand' : 'spin';
  const old = hOld(k.b);
  if (list.length) return { list, none: null };
  if (P.length && !old) return { list, none: { played: true } };
  const why = old ? 'This week was before that.' : `Play a ${g} and it lands here.`;
  return { list, none: { played: false, from: `Your ${g}s are recorded from ${hFrom()}`, why } };
}

export function when(s: Session) {
  return { day: hName(s.day), time: `${hTime((s.r.at(-1) as Round)[1])} to ${hTime(s.r[0][1])}`, count: hCount(s.r), net: hSum(s.r) };
}

/* the three figures at the top of an open session */
export function tiles(a: Round[]) {
  const n = a.map(r => r[2]);
  let v;
  let l = 'mistakes';
  if (!a.some(r => r[0] === 'b')) {
    l = 'house edge';
    v = gbp(Math.round(a.reduce((m, r) => m + (Number(r[6]) || 0), 0) * 100) / 100);
  } else if (SET.level === 'clean') {
    v = '-';
  } else {
    const bad = a.flatMap(hBad);
    const c = bad.reduce((m, x) => m + (+x[4] || 0), 0);
    v = bad.length ? `${bad.length} (${gbp(Math.round(c * 100) / 100)})` : 'None';
  }
  return { best: Math.max.apply(null, n), worst: Math.min.apply(null, n), v, l };
}

/* how a session went, as the two lines of its little graph: even, and the running total */
export function trend(a: Round[]) {
  const c = [0];
  for (let i = a.length - 1; i >= 0; i--) {
    c.push((c.at(-1) as number) + a[i][2]);
  }
  const hi = Math.max.apply(null, c);
  const lo = Math.min.apply(null, c);
  const y = (v: number) => (4 + ((hi - v) / Math.max(1, hi - lo)) * 28).toFixed(1);
  const points = c.map((v, k) => `${(2 + (k / (c.length - 1)) * 72).toFixed(1)} ${y(v)}`);
  return {
    even: `M0 ${y(0)}H76`,
    path: `M${points.join('L')}`,
  };
}

export function row(r: Round) {
  let cards = null;
  if (r[0] === 'b') {
    const first = r[3].length ? r[3][0][0] : r[4];
    cards = faces(hDeck(first).slice(0, 2));
  }
  return {
    n: r[0] === 'r' ? r[3] : 0,
    i: (app.HX || HS).indexOf(r),
    cards,
    head: hHead(r),
    bad: hBad(r).length,
    sub: hSub(r),
    net: r[2],
    time: hTime(r[1]),
  };
}

/* the shapes of a chart: where each goes, and t, what is written there. old: from before rounds were saved */
export interface ChartShapes {
  w: number;
  h: number;
  zero: string;
  scale: { d: string; y: string; t: string }[];
  bars: { old?: boolean; x: string; y: string; w: number; h: number | string; r: number; fill?: string }[];
  notes: { x: string; y: string; t: string }[];
  points: { x: string; y: string; old: boolean }[];
  lines: { old: boolean; d: string }[];
  days: { x: string; y: number; a: 'start' | 'middle' | 'end'; t: string }[];
}

/* one 30-day chart as shapes to draw: net as bars, right moves or house edge as a line */
export function chart(D: Day[], kind: 'net' | 'right' | 'edge'): ChartShapes {
  const W = 340;
  const H = kind === 'net' ? 140 : 118;
  const n = D.length;
  const net = kind === 'net';
  const pct = kind === 'right';
  const v = D.map(x => {
    if (!net) return hAvg(hStat(x, pct), pct);
    return x.r.length ? hSum(x.r) : null;
  });
  const nn = v.filter(x => x !== null);
  const mx = Math.max.apply(null, nn);
  const mn = Math.min.apply(null, nn);
  const least = net ? 1 : 0.01;
  const hi = pct ? 100 : Math.max(mx, least);
  let lo = 0;
  if (pct) lo = Math.min(80, Math.floor(mn / 10) * 10);
  if (net) lo = nn.length ? Math.min(mn, 0) : -1;
  const top = net ? 16 : 8;
  const bot = H - (net && lo < 0 ? 16 : 4);
  const y = (q: number) => top + ((hi - q) / (hi - lo)) * (bot - top);
  const x = (i: number) => net ? ((i + 0.5) * W) / n : 40 + (i * (W - 46)) / (n - 1);
  const f = (q: number) => q.toFixed(1);
  const bi = v.indexOf(mx);
  const wi = v.indexOf(mn);
  const o: ChartShapes = { w: W, h: H + 18, zero: net ? `M0 ${f(y(0))}H${W}` : '', scale: [], bars: [], notes: [], points: [], lines: [], days: [] };
  if (!net) {
    o.scale = [hi, lo].map(q => ({ d: `M34 ${f(y(q))}H${W}`, y: f(y(q) + 3.5), t: pct ? `${q}%` : `£${q.toFixed(2)}` }));
  }
  v.forEach((q, i) => {
    if (q === null) {
      if (net) {
        o.bars.push(
          hOld(D[i].d)
            ? { old: true, x: f(x(i) - 2.7), y: f(y(0) - 6), w: 5.4, h: 12, r: 2 }
            : { x: f(x(i) - 3.8), y: f(y(0) - 1), w: 7.6, h: 2, r: 1, fill: 'var(--mut)' },
        );
      }
      return;
    }
    if (!net) {
      o.points.push({ x: f(x(i)), y: f(y(q)), old: hOld(D[i].d) });
      return;
    }
    const z = y(0);
    const Y = y(q);
    o.bars.push({
      x: f(x(i) - 3.8),
      y: f(Math.min(z, Y)),
      w: 7.6,
      h: f(Math.max(1.5, Math.abs(Y - z))),
      r: 2,
      fill: `var(--${q >= 0 ? 'ok' : 'red'})`,
    });
    if ((i === bi && q > 0) || (i === wi && q < 0)) {
      o.notes.push({ x: f(Math.max(16, Math.min(W - 16, x(i)))), y: f(q < 0 ? Y + 12 : Y - 5), t: hShort(q) });
    }
  });
  /* days from before rounds were saved are a dashed line: they come from the old daily totals */
  const no = o.points.filter(q => q.old).length;
  o.lines = [
    { old: true, p: o.points.slice(0, no + 1) },
    { old: false, p: o.points.slice(no) },
  ]
    .filter(a => a.p.length > 1)
    .map(a => {
      const points = a.p.map(q => `${q.x} ${q.y}`);
      return { old: a.old, d: `M${points.join('L')}` };
    });
  if (net) {
    const u = D.filter(x => hOld(x.d)).length;
    if (u > 11) {
      o.notes.push({ x: f((u * W) / n / 2), y: f(y(0) - 16), t: `Recorded from ${hFrom()}` });
    }
  }
  o.days = [0, 8, 15, 22, 29].map(i => {
    let a: 'start' | 'middle' | 'end' = 'middle';
    let X = x(i);
    if (!i) {
      a = 'start';
      X = net ? 0 : 40;
    }
    if (i === 29) {
      a = 'end';
      X = W;
    }
    return { x: f(X), y: H + 13, a, t: i === 29 ? 'Today' : hDm(D[i].d) };
  });
  return o;
}

/* Over time: the last 30 days, their average and the best and worst of them */
export function overTime() {
  const D = hDays(30);
  const bj = parts.shell.NAV.g === 'bj';
  const A = D.flatMap(x => x.r);
  const P = D.filter(x => x.r.length).sort((a, b) => hSum(b.r) - hSum(a.r));
  const t = D.map(x => hStat(x, bj)).reduce((m, q) => [m[0] + q[0], m[1] + q[1]], [0, 0]);
  const q = hAvg(t, bj);
  const day = (x: Day | undefined, t: string) => (x ? { d: x.d, net: hSum(x.r), t: `${t} day, ${hDm(x.d)}` } : { net: 0, t: `${t} day` });
  let avg = null;
  if (q !== null && !(bj && SET.level === 'clean')) {
    avg = {
      h: bj ? 'Right moves' : 'House edge a spin',
      v: bj ? `${Math.round(q)}%` : `£${q.toFixed(2)}`,
      line: chart(D, bj ? 'right' : 'edge'),
      estimate: D.some(x => hOld(x.d) && hStat(x, bj)[1]),
    };
  }
  return {
    net: P.length ? hSum(A) : null,
    bars: chart(D, 'net'),
    avg,
    days: [day(P[0], 'Best'), day(P.at(-1), 'Worst')],
  };
}

export function hTurn() {
  const t = $('hwks');
  if (t) {
    t.scrollTo({ left: (HW + 3) * t.clientWidth, behavior: 'instant' });
  }
}

/* the week bar follows the finger by itself, heading and days alike. It never leaves the swipe to the browser: iPhone doesn't scroll a strip that lies under
   the tour's cover, even through the gap */
export let HWT: number | null = null;
let HRAF = 0;

export function hwkTo(w: number) {
  const t = $('hwks');
  cancelAnimationFrame(HRAF);
  HWT = null;
  if (!t) return;
  w = Math.max(-3, Math.min(0, w));
  const a = t.scrollLeft;
  const to = (w + 3) * t.clientWidth;
  const s = performance.now();
  const d = 260 * spd();
  if (motionOff()) {
    t.scrollLeft = to;
    return;
  }
  HWT = w;
  (function f(n: number) {
    if (!t.isConnected) {
      HWT = null;
      return;
    }
    const k = Math.max(0, Math.min(1, (n - s) / d));
    t.scrollLeft = a + (to - a) * (1 - Math.pow(1 - k, 3));
    if (k < 1) {
      HRAF = requestAnimationFrame(f);
    } else {
      HWT = null;
    }
  })(s);
}

export function hwkSwipe(b: HTMLElement) {
  /* the finger: where it came down (x, y) and was last (lx), the week it started on (w), where the strip was (l), and whether it has moved */
  let m: { id: number; x: number; y: number; lx: number; w: number; l: number; mv: boolean } | null = null;
  b.addEventListener('pointerdown', e => {
    if (e.button || e.isPrimary === false || !(e.target as Element).closest('.hscard')) return;
    m = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, w: HWT ?? HW, l: 0, mv: false };
  });
  b.addEventListener('pointermove', e => {
    if (e.pointerId !== m?.id) return;
    const dx = e.clientX - m.x;
    const dy = e.clientY - m.y;
    const t = $('hwks');
    if (!t) {
      m = null;
      return;
    }
    m.lx = e.clientX;
    if (!m.mv) {
      if (Math.abs(dx) < 14 && Math.abs(dy) < 14) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        m = null;
        return;
      }
      m.mv = true;
      cancelAnimationFrame(HRAF);
      HWT = null;
      m.l = t.scrollLeft + dx;
      try {
        (e.target as Element).closest('.hscard')?.setPointerCapture(e.pointerId);
      } catch {
        /* the finger has gone already */
      }
    }
    if (!motionOff()) {
      t.scrollLeft = m.l - dx;
    }
  });
  function up(e: PointerEvent) {
    if (e.pointerId !== m?.id) return;
    const q = m;
    const d = (e.type === 'pointerup' ? e.clientX : q.lx) - q.x;
    m = null;
    if (!q.mv) return;
    app.SWIPED = Date.now();
    const step = d > 0 ? -1 : 1;
    hwkTo(Math.abs(d) < 30 ? q.w : q.w + step);
  }
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}

/* a swipe or an arrow ends here once the strip is past halfway.
   The strip may have gone by the time its scroll settles: Rounds was left for Over time */
export function hTurned() {
  const t = $('hwks');
  const w = t?.clientWidth ? Math.max(-3, Math.min(0, Math.round(t.scrollLeft / t.clientWidth) - 3)) : HW;
  if (w === HW) return;
  HW = w;
  HD = app.HO = null;
  haptic('tick');
  screen.redraw();
  $('histbody').scrollTop = 0;
}

export const screen = new Screen();

export function histRender() {
  const b = $('histbody');
  const y = b.scrollTop;
  cancelAnimationFrame(HRAF);
  HWT = null;
  csDraw($('hsec'), csAt($('hsec')));
  screen.redraw();
  if (app.HSEC !== 'time') {
    hTurn();
  }
  b.scrollTop = y;
}

/* a tapped day shows only its sessions, opened if there is one; tapped again, the week is back */
export function histDay(d: number) {
  HD = HD === d ? null : d;
  const S = hPick().filter(x => x.day === d);
  app.HO = HD && S.length === 1 ? S[0].id : null;
  histRender();
  $('histbody').scrollTop = 0;
}

/* Best or Worst day in Over time opens that day in Rounds. The 2 oldest days are not on the strip, so their session opens in the oldest week's list */
export function histGo(d: number) {
  app.HSEC = 'rounds';
  HW = Math.max(-3, -Math.floor((parts.practice.today() - d) / 7));
  HD = null;
  if (d > parts.practice.today() - 28) {
    histDay(d);
    return;
  }
  app.HO = hPick().find(x => x.day === d)?.id;
  histRender();
  document.querySelector(`#hlist [data-v="${app.HO}"]`)?.scrollIntoView({ block: 'center' });
}

export function histOpen() {
  HW = 0;
  HD = app.HO = null;
  $('hist').hidden = false;
  histRender();
  $('histbody').scrollTop = 0;
}

/* one round in full, on its own sheet */
export const sheet = new Screen();
let HR: Round | null = null;

export function openRound() {
  const r = HR;
  return (
    r && {
      r,
      head: hHead(r),
      net: r[2],
      when: `${hName(hDay(r[1]))} ${hTime(r[1])} · ${r[0] === 'b' ? 'Blackjack' : 'Roulette'}`,
    }
  );
}

export function openHand(r: Hand) {
  const bets = r[3].map(h => gbp(+h[1]) + (h[3] ? ' (doubled)' : ''));
  return {
    dealer: { cards: faces(hDeck(r[4])), t: hTot(r[4]) },
    hands: r[3].map(h => ({ cards: faces(hDeck(h[0])), t: hTot(h[0]) })),
    moves: r[5].map(move),
    bets: bets.join(' and '),
    side: r[6] ? String(r[6]).split(' · ').map(side) : [],
    insurance: Number(r[7]) || 0,
  };
}

function move(m: Move) {
  return {
    t: `${NAME[m[0]] || ''} on ${m[1]} vs ${upName(+m[2])}`,
    graded: SET.level !== 'clean',
    ok: !m[3],
    why: m[3] ? `Best was ${NAME[m[3]]}. Costs about ${gbp(+m[4] || 0)}` : 'Right move',
  };
}

function side(x: string) {
  const i = x.indexOf(': ');
  const v = x.slice(i + 2);
  let c = '';
  if (v.includes('+£')) {
    c = 'g';
  } else if (/lost|-£/.test(v)) {
    c = 'b';
  }
  return { t: x.slice(0, i), v, c };
}

export function spin(r: Spin) {
  return {
    n: r[3],
    edge: gbp(+r[6] || 0),
    bets: Object.keys(r[4])
      .map(b => {
        const o = { [b]: +r[4][b] };
        const ret = retFor(o, r[3], Boolean(r[5]));
        return { t: `${gbp(o[b])} on ${parts.roulette.bName(b)}`, half: ret > 0 && ret < o[b], net: ret - o[b] };
      })
      .sort((a, b) => b.net - a.net),
  };
}

export function histRound(i: number) {
  const r = (app.HX || HS)[i];
  if (!r) return;
  HR = r;
  sheet.redraw();
  ($('hround').querySelector('.sh') as HTMLElement).scrollTop = 0;
  $('hround').hidden = false;
}
