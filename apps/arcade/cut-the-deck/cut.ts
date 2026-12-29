/* Cut the Deck: which hands and numbers fly up, how they move, and what a swipe cuts. Nothing here touches the page.
   Hands to hit and numbers the bet covers are for slicing, and the rest have to fall. Hands the coach would double or split never come up,
   and nor do the ones too close to call. It speeds up with every right answer in a row, and a wrong one slows it down again. */
import { bestAct, covers, Engine, PAY, RANKS, UPS, type TableRules } from '@casino/rules';

/* a card, as the table draws it */
interface CutCard {
  r: string;
  s: string;
}

/* what is flying: a hand or a number. slice: whether it should be cut. wait: seconds before it goes up */
export interface Flyer {
  id: number;
  cards?: CutCard[];
  n?: number;
  slice: boolean;
  wait: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /* how hard it is pulled back down. Each has its own, so all of them stay up as long */
  pull: number;
  turn: number;
  spin: number;
}

/* a question: the dealer's card or the bet, and what is still to come for it */
export interface CutAsk {
  up?: CutCard;
  bet?: string;
  left: Flyer[];
}

/* one flyer answered. points: what it scored. many: how many this swipe has cut */
export interface CutAnswer {
  flyer: Flyer;
  ask: CutAsk;
  cut: boolean;
  ok: boolean;
  points: number;
  many: number;
}

interface Point {
  x: number;
  y: number;
}

/* what a run starts from. still: Animations is off, so there is one at a time, lying still until it is answered. rnd and card: the room's dice and deck */
interface CutSetup {
  g: string;
  w: number;
  h: number;
  still: boolean;
  rules: TableRules;
  rnd: (n: number) => number;
  card: (worth: number) => CutCard;
}

export interface CutRun extends CutSetup {
  asked: number;
  ask: CutAsk;
  air: Flyer[];
  /* seconds before the next ones go up */
  rest: number;
  row: number;
  score: number;
  lives: number;
  ids: number;
  many: number;
}

export const CUT_LIVES = 3;
/* how far from its middle a flyer can be cut. One that should fall is smaller, so brushing past it is forgiven */
const REACH = 46;
const BRUSH = 26;
/* a flyer this far under the edge is out of sight */
const UNDER = 64;
/* seconds: from the edge and back, to read a question, and between two flyers */
const FLIGHT = 3.4;
const READ = 1.5;
const GAP = 0.35;
const BETS = Object.keys(PAY);

function cutPick<T>(run: CutRun, list: T[]) {
  return list[run.rnd(list.length)];
}

/* every two cards to hit or to stand on against this dealer's card. The easy ones, 18 and up or 8 and under, come up less */
export function cutHands(up: number, rules: TableRules) {
  const out: { values: number[]; slice: boolean; easy: boolean }[] = [];
  RANKS.forEach(a => RANKS.filter(b => b >= a).forEach(b => {
    const moves = Engine(up, rules, rules.peek, [a, b]).options([a, b]);
    const best = bestAct(moves);
    const total = a + b;
    if (a === 1 && b === 10) return;
    if ((best !== 'H' && best !== 'S') || Math.abs(moves.H - moves.S) < 0.005) return;
    out.push({ values: [a, b], slice: best === 'H', easy: total >= 18 || (a > 1 && total <= 8) });
  }));
  return out;
}

function cutFlyer(run: CutRun, what: Partial<Flyer> & { slice: boolean }): Flyer {
  return { id: ++run.ids, wait: 0, x: 0, y: 0, vx: 0, vy: 0, pull: 0, turn: 0, spin: 0, ...what };
}

/* how many go up at once: one to begin with, then two, then three */
export function cutTogether(asked: number) {
  return Math.min(3, Math.ceil(asked / 2));
}

/* which of these are for slicing: at least two of each kind, in any order */
function cutKinds(run: CutRun, count: number) {
  const kinds: boolean[] = [];
  for (let i = 0; i < count; i++) kinds.splice(run.rnd(i + 1), 0, i < 4 ? i % 2 === 0 : run.rnd(2) === 0);
  return kinds;
}

function cutAskHands(run: CutRun, kinds: boolean[]): CutAsk {
  const value = cutPick(run, UPS);
  const all = cutHands(value, run.rules);
  const left = kinds.map(slice => {
    const kind = all.filter(x => x.slice === slice);
    const hard = kind.filter(x => !x.easy);
    const hand = cutPick(run, hard.length && run.rnd(4) ? hard : kind);
    const cards = hand.values.map(v => run.card(v));
    return cutFlyer(run, { cards: run.rnd(2) ? cards : cards.reverse(), slice });
  });
  return { up: run.card(value), left };
}

function cutAskNumbers(run: CutRun, kinds: boolean[]): CutAsk {
  const bet = cutPick(run, BETS.filter(b => b !== run.ask.bet));
  const used = new Set<number>();
  const left = kinds.map(slice => {
    const free = Array.from({ length: 37 }, (_, n) => n).filter(n => covers(bet, n) === slice && !used.has(n));
    /* zero belongs to none of these bets, which is what people forget */
    const n = !slice && !used.has(0) && run.rnd(5) === 0 ? 0 : cutPick(run, free);
    used.add(n);
    return cutFlyer(run, { n, slice });
  });
  return { bet, left };
}

function cutNext(run: CutRun) {
  run.asked++;
  const kinds = cutKinds(run, 3 + cutTogether(run.asked));
  run.ask = run.g === 'bj' ? cutAskHands(run, kinds) : cutAskNumbers(run, kinds);
  run.rest = READ;
}

export function cutStart(o: CutSetup): CutRun {
  const run: CutRun = { ...o, asked: 0, ask: { left: [] }, air: [], rest: 0, row: 0, score: 0, lives: CUT_LIVES, ids: 0, many: 0 };
  cutNext(run);
  if (run.still) cutUp(run);
  return run;
}

/* 1 at the start, and up to 1.6 after twenty right in a row */
export function cutSpeed(run: CutRun) {
  return 1 + Math.min(20, run.row) * 0.03;
}

/* throws one up from under the edge. The highest point is in the upper half, and it drifts towards the middle */
function cutThrow(run: CutRun, f: Flyer, i: number, count: number) {
  const lane = run.w / count;
  const high = run.h * (0.1 + run.rnd(25) / 100);
  const climb = run.h + UNDER - Math.max(REACH, high);
  f.x = lane * (i + 0.5) + ((run.rnd(41) - 20) / 100) * Math.min(lane, 200);
  f.x = Math.min(run.w - REACH, Math.max(REACH, f.x));
  f.y = run.h + UNDER;
  f.vy = (-4 * climb) / FLIGHT;
  f.pull = (8 * climb) / FLIGHT ** 2;
  f.vx = ((run.w / 2 - f.x) / FLIGHT) * (run.rnd(50) / 100);
  f.spin = run.rnd(41) - 20;
  f.turn = -f.spin;
  f.wait = i * GAP;
}

function cutUp(run: CutRun) {
  const go = run.ask.left.splice(0, run.still ? 1 : cutTogether(run.asked));
  go.forEach((f, i) => {
    if (run.still) {
      f.x = run.w / 2;
      f.y = run.h / 2;
    } else cutThrow(run, f, i, go.length);
  });
  run.air = go;
}

/* the phone was turned: everything keeps its place on the new page */
export function cutSize(run: CutRun, w: number, h: number) {
  const across = w / run.w;
  const down = (h + UNDER) / (run.h + UNDER);
  run.air.forEach(f => {
    f.x *= across;
    f.vx *= across;
    f.y *= down;
    f.vy *= down;
    f.pull *= down;
  });
  run.w = w;
  run.h = h;
  if (run.still) {
    run.air.forEach(f => {
      f.x = w / 2;
      f.y = h / 2;
    });
  }
}

export function cutOver(run: CutRun) {
  return run.lives <= 0;
}

/* counts one flyer, cut or fallen */
function cutCount(run: CutRun, flyer: Flyer, cut: boolean): CutAnswer {
  const ok = cut === flyer.slice;
  run.air = run.air.filter(f => f !== flyer);
  let points = 0;
  if (cut && ok) run.many++;
  if (ok) {
    run.row++;
    points = cut ? 100 * run.many : 100;
    run.score += points;
  } else {
    run.row = 0;
    run.lives--;
  }
  if (!run.air.length) run.rest = GAP;
  return { flyer, ask: run.ask, cut, ok, points, many: cut ? run.many : 0 };
}

/* once the air is clear: the next ones go up, or the next question is asked */
function cutRefill(run: CutRun, time: number) {
  if (run.air.length || cutOver(run)) return;
  if (!run.ask.left.length) {
    cutNext(run);
  }
  run.rest -= time;
  if (run.still || run.rest <= 0) cutUp(run);
}

/* moves what is in the air, without asking what it means. All that is left to do once the run is over */
export function cutDrift(run: CutRun, seconds: number) {
  const time = seconds * cutSpeed(run);
  run.air.forEach(f => {
    if (f.wait > 0) {
      f.wait -= time;
      return;
    }
    f.x += f.vx * time;
    f.turn += f.spin * time;
    f.y += f.vy * time;
    f.vy += f.pull * time;
  });
  return time;
}

/* moves everything on by `seconds`, and answers with what fell */
export function cutStep(run: CutRun, seconds: number): CutAnswer[] {
  if (run.still || cutOver(run)) return [];
  const time = cutDrift(run, seconds);
  const fell = run.air
    .filter(f => f.vy > 0 && f.y >= run.h + UNDER)
    .flatMap(f => (cutOver(run) ? [] : [cutCount(run, f, false)]));
  cutRefill(run, time);
  return fell;
}

/* how near a point comes to the line from a to b */
function cutNear(p: Flyer, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const long = dx * dx + dy * dy;
  const at = long ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / long)) : 0;
  return Math.hypot(p.x - a.x - at * dx, p.y - a.y - at * dy);
}

/* a new swipe: the next cuts are counted from one again */
export function cutSwipe(run: CutRun) {
  run.many = 0;
}

/* the finger moved from a to b: everything on its way is cut */
export function cutThrough(run: CutRun, a: Point, b: Point): CutAnswer[] {
  const hit = run.air.filter(f => f.wait <= 0 && cutNear(f, a, b) <= (f.slice ? REACH : BRUSH));
  const done = hit.flatMap(f => (cutOver(run) ? [] : [cutCount(run, f, true)]));
  if (run.still) cutRefill(run, 0);
  return done;
}

/* what the bet covers, where a few words can say it */
export function cutCovers(bet: string) {
  const n = +bet[1];
  if (bet.startsWith('d')) return `${n * 12 - 11} to ${n * 12} win`;
  if (/^c\d/.test(bet)) return `${n}, ${n + 3}, ${n + 6} and on to ${n + 33} win`;
  return { low: '1 to 18 win', high: '19 to 36 win' }[bet] ?? '';
}

/* the two buttons with Animations off: slice it, or let it fall */
export function cutSay(run: CutRun, cut: boolean): CutAnswer[] {
  const f = run.air[0];
  if (!run.still || !f || cutOver(run)) return [];
  run.many = 0;
  const done = [cutCount(run, f, cut)];
  cutRefill(run, 0);
  return done;
}

/* the question in Practice a wrong number belongs with. A right one says nothing about that question, so only mistakes go there */
export function cutKey(bet: string) {
  if (bet.startsWith('d')) return 'A dozen chance';
  if (/^c\d/.test(bet)) return 'A column chance';
  return { red: 'Red chance', black: 'Black payout', odd: 'Odd chance', even: 'Odd chance' }[bet] ?? '19-36 chance';
}
