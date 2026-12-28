/* The blackjack tables: three missions in every casino, then the boss. Cards are counted and paid by rules.js, the same as in Play */
import * as Rules from '@casino/rules';
import { gbp, haptic, pace, parts, rnd, Screen, SET, sfx } from '@casino/state';
import { cardBack, cur, failed, hasCard, kk, nextM, P, prize, save, type SEC, secWon, slip, takeCard, TRIES } from './progress.ts';
import { map } from './map.ts';
import { act, later, ph, play, pop, scene, tune } from './stage.ts';
import { bossWins, brokePop, downPop, secretPop, wonPop } from './Popups.svelte';
import { strategy, strategyMove, strategyShut } from './strategy.ts';
import { BT, PRIZE, V, type Venue } from './venues.ts';
import Table from './Table.svelte';

export interface Card {
  r: string;
  s: string;
}
/* a hand and its bet. sp: from a split. ace: a split ace, which gets one card. dd: doubled */
interface Hand {
  c: Card[];
  b: number;
  sp?: boolean;
  ace?: boolean;
  dd?: boolean;
}
/* a table being played. i and k: which casino and table. pot, him: your money and the boss's. n: hands dealt. prog: how far the mission is. right, moves: for the
   stars. ph: bet, play or wait. hs: your hands, and at the one being played. de, bs: the dealer's and the boss's cards. hb: the boss's bet, and hl what they lost
   last. dealt: when the last cards went down. card: the strategy card is out. bd: the boss has played. seen: how many cards were already down */
export interface Game {
  i: number;
  k: number;
  boss: boolean;
  v: Venue;
  pot: number;
  him: number;
  bet: number;
  n: number;
  prog: number;
  right: number;
  moves: number;
  ph: string;
  hs: Hand[];
  at: number;
  de: Card[];
  bs: Card[];
  msg: string;
  note?: string;
  hb: number;
  hl: number;
  dealt: number;
  card: boolean;
  bd?: boolean;
  seen?: { me: number[]; de: number; bs: number } | null;
}
const game = () => play.table as Game;

export const rf = () => rnd(1e6) / 1e6;
export const draw = (): Card => ({ r: 'A23456789TJQK'[Math.trunc(rf() * 13)], s: '♠♥♦♣'[Math.trunc(rf() * 4)] });
/* cards are counted and paid by rules.js, the same as in Play */
export const { info: tot, natural: nat } = Rules;

const { outcome } = Rules;
const val = (c: Card) => Rules.rv(c.r);

export const label = (h: Card[], sp?: boolean) => {
  const x = tot(h);
  if (nat(h) && !sp) return 'Blackjack';
  if (x.t > 21) return `${x.t} bust`;
  return (x.soft && x.t < 21 ? 'Soft ' : '') + x.t;
};

/* the app's own engine, on its default rules, so career mode and the coach never disagree. It weighs the exact cards, and so stands on some 16s of three cards or
   more against a 10. The chart hits them all, and a move the chart calls right is right */
export function best(h: Card[], up: Card, can?: { d?: boolean; p?: boolean }) {
  const o = Rules.legalMoves(h, val(up), Rules.HOUSE_RULES, { dbl: !!can?.d, split: !!can?.p });
  const m = Rules.bestAct(o);
  const chart = strategyMove(h, val(up), can || {});
  return { m: m.toLowerCase(), v: o[m], ok: (a: string) => a === chart || o[m] - o[a.toUpperCase()] < 0.005 };
}

/* career tables deal a little kinder than a real casino, and the felt says so. Only your first two cards and the dealer's first are helped:
   they are dealt twice, and the second set counts if it suits a mission for doubles or soft hands and the first doesn't, or, one hand in four, if it is the
   better one.
   Every card after that is a plain draw, so the coach's advice stays right */
const KIND = 0.25;
const BOTH = { d: true, p: true };

type Deal = { me: Card[]; up: Card };
const SUITS: Record<string, (o: Deal) => boolean> = {
  dbl: o => !nat(o.me) && best(o.me, o.up, BOTH).m === 'd',
  soft: o => !nat(o.me) && tot(o.me).soft,
};

const first = (): Deal => ({ me: [draw(), draw()], up: draw() });
const worth = (o: Deal) => (nat(o.me) ? 1.5 : best(o.me, o.up, BOTH).v);

export function opening(goal: string) {
  const a = first();
  const suits = SUITS[goal];
  if (!suits && rf() >= KIND) return a;
  const b = first();
  if (suits) {
    if (suits(a) !== suits(b)) return suits(a) ? a : b;
    if (rf() >= KIND) return a;
  }
  return worth(b) > worth(a) ? b : a;
}

export function pay(h: Card[], d: Card[], bet: number, sp?: boolean) {
  return bet * outcome(h, d, sp);
}

/* each boss bets in their own way */
export function hisBet(g: Game) {
  const m = g.v.min;
  const ahead = g.him > g.pot;
  const x = [m, ahead ? m * 5 : m, m * 2, m * 3, g.hl ? g.hl * 2 : m, Math.round((g.him * 0.1) / m) * m, m * 4][g.i];
  return Math.min(g.him, Math.max(m, x));
}

export const felt = new Screen();

function table(i: number, k: number) {
  const v = V[i];
  const boss = k === 3;
  scene('table', Table);
  play.table = {
    i,
    k,
    boss,
    v,
    pot: v.min * 20,
    him: v.min * 20,
    bet: v.min,
    n: 0,
    prog: 0,
    right: 0,
    moves: 0,
    ph: 'bet',
    hs: [],
    at: 0,
    de: [],
    bs: [],
    msg: '',
    hb: 0,
    hl: 0,
    dealt: 0,
    card: hasCard(i, k),
  };
  strategyShut();
  drawT();
  tune((boss ? 'boss' : 'venue') + i);
}

act.play = v => {
  const [i, k] = v.split(',').map(Number);
  table(i, k);
};

/* what the table shows. Only cards that were not down yet are dealt in */
let SHOWS: ReturnType<typeof look> | null = null;

export function feltNow() {
  return SHOWS;
}

function look(g: Game) {
  const v = g.v;
  const m = v.ms[g.k];
  const min = v.min;
  const on = g.ph === 'play';
  const can = on ? cando(g) : null;
  const up = m?.[0] === 'up' ? Math.max(0, g.pot - min * 20) / min : g.prog;
  const o = g.seen || { me: [], de: 0, bs: 0 };
  const kind = g.boss ? 'Boss table' : `Mission ${g.k + 1}`;
  return {
    i: g.i,
    boss: g.boss ? v.boss : null,
    look: g.boss ? BT[g.i] : v,
    venue: v.n,
    what: `${kind} · ${kk(min)} min`,
    pot: gbp(g.pot),
    him: gbp(g.him),
    hand: Math.min(10, g.n + (g.ph === 'bet' ? 1 : 0)),
    goal: g.boss
      ? null
      : { text: m[2], part: Math.min(100, (up / m[1]) * 100), far: m[0] === 'up' ? gbp(up * min) : `${Math.min(up, m[1])}/${m[1]}` },
    card: g.card,
    small: ph.clientHeight < 600,
    dealer: { cards: g.de, old: o.de, label: g.de.length ? label(g.de) : '' },
    rival: { cards: g.bs, old: o.bs, label: g.bs.length ? label(g.bs) : 'Waiting', bet: g.hb ? gbp(g.hb) : 'No bet' },
    on,
    hands: g.hs.map((h, n) => ({
      cards: h.c,
      old: o.me[n] || 0,
      label: label(h.c, h.sp),
      bet: gbp(h.b),
      on: on && g.hs.length > 1 && n === g.at,
    })),
    bet: gbp(g.bet),
    note: g.note,
    msg: g.msg,
    chips: [1, 2, 5, 10].map((x, j) => ({
      n: x * min,
      text: kk(x * min),
      on: g.bet === x * min,
      off: g.ph !== 'bet' || x * min > g.pot,
      colour: ['#b8323c', '#2a5fa8', '#2f7d4a', '#1c1c21'][j],
    })),
    moves: [
      { a: 'h', name: 'Hit', ok: true },
      { a: 's', name: 'Stand', ok: true },
      { a: 'd', name: 'Double', ok: can?.d },
      { a: 'p', name: 'Split', ok: can?.p },
    ],
    wait: g.ph === 'wait' || g.bet > g.pot,
  };
}

function drawT() {
  const g = game();
  SHOWS = look(g);
  felt.redraw();
  strategy.redraw();
  g.seen = { me: g.hs.map(h => h.c.length), de: g.de.length, bs: g.bs.length };
}

act.leave = () => {
  const g = play.table;
  let tries = 0;
  if (g?.n) {
    const down = g.pot < g.v.min * 20;
    if (down || (g.boss && g.pot < g.him)) {
      slip(g.i, down);
      tries = failed(g.i, g.k);
    }
  }
  map();
  /* the other two popups are there anyway. This one only comes for the offer, so it asks every third time */
  if (g && tries && tries % TRIES === 0 && !g.card) pop(downPop, { i: g.i, k: g.k });
};

act.take = v => {
  const [i, k] = v.split(',').map(Number);
  takeCard(i, k);
  sfx('deal');
  table(i, k);
};

act.chip = v => {
  sfx('chip');
  game().bet = +v;
  drawT();
};

const cando = (g: Game) => {
  const h = g.hs[g.at];
  const two = h.c.length === 2 && g.pot >= h.b;
  return { d: two && !h.ace, p: two && g.hs.length < 2 && val(h.c[0]) === val(h.c[1]) };
};

/* the move buttons come up where Deal was, and the next choice where the last one was, so a double tap would play a move nobody chose. A tap before the new card
   has landed (.28s, career.css) is not a move */
const LANDED = 300;

act.deal = () => {
  const g = game();
  if (g.ph !== 'bet' || g.bet > g.pot) return;
  strategyShut();
  sfx('deal');
  g.n++;
  g.seen = null;
  g.msg = g.note = '';
  const o = opening(g.boss ? '' : g.v.ms[g.k][0]);
  g.hs = [{ c: o.me, b: g.bet }];
  g.at = 0;
  g.de = [o.up];
  g.pot -= g.bet;
  if (g.boss) {
    g.hb = hisBet(g);
    g.him -= g.hb;
    g.bs = [draw(), draw()];
  } else g.bs = [];
  g.ph = 'play';
  g.dealt = Date.now();
  if (nat(g.hs[0].c)) g.ph = 'wait';
  drawT();
  if (g.ph === 'wait') later(finish, pace(700));
};

act.mv1 = a => {
  const g = game();
  if (g.ph !== 'play' || Date.now() - g.dealt < LANDED) return;
  const h = g.hs[g.at];
  const can = cando(g);
  if ((a === 'd' && !can.d) || (a === 'p' && !can.p)) return;
  const b = best(h.c, g.de[0], can);
  const ok = b.ok(a);
  strategyShut();
  g.dealt = Date.now();
  g.moves++;
  if (ok) g.right++;
  g.note = ok || SET.level !== 'coach' ? '' : `Coach: ${{ h: 'hit', s: 'stand', d: 'double', p: 'split' }[b.m]} was the move`;
  const m = g.v.ms[g.k];
  /* a wrong move starts the count again, unless it is already there: the mission is won when the hand ends */
  if (!g.boss && m[0] === 'right' && (ok || g.prog < m[1])) g.prog = ok ? g.prog + 1 : 0;
  if (a !== 's') sfx('deal');
  if (a === 'p') {
    const c = h.c.pop() as Card;
    const ace = c.r === 'A';
    g.pot -= h.b;
    h.sp = true;
    h.ace = ace;
    h.c.push(draw());
    g.hs.push({ c: [c, draw()], b: h.b, sp: true, ace });
    if (g.seen) g.seen.me = [1, 1];
    if (ace) g.at = 2;
  } else if (a !== 's') {
    if (a === 'd') {
      g.pot -= h.b;
      h.b *= 2;
      h.dd = true;
    }
    h.c.push(draw());
  }
  if (a === 's' || a === 'd') g.at++;
  while (g.at < g.hs.length && tot(g.hs[g.at].c).t >= 21) g.at++;
  if (g.at >= g.hs.length) {
    g.ph = 'wait';
    drawT();
    later(finish, pace(600));
  } else drawT();
};

function finish() {
  const g = game();
  if (g.boss && !g.bd) {
    g.bd = true;
    while (!nat(g.bs) && tot(g.bs).t < 21 && best(g.bs, g.de[0]).m === 'h') g.bs.push(draw());
  }
  const live = g.hs.some(h => tot(h.c).t <= 21) || (g.boss && tot(g.bs).t <= 21);
  if (live && tot(g.de).t < 17) {
    g.de.push(draw());
    sfx('deal');
    drawT();
    later(finish, pace(520));
    return;
  }
  g.bd = false;
  let r = 0;
  const m = g.v.ms[g.k];
  const t = g.boss ? '' : m[0];
  g.hs.forEach(h => {
    const x = pay(h.c, g.de, h.b, h.sp);
    g.pot += h.b + x;
    r += x;
    if (x > 0 && (t === 'win' || (t === 'dbl' && h.dd) || (t === 'soft' && tot(h.c).soft && (h.sp || !nat(h.c))))) g.prog++;
  });
  if (g.boss) {
    const z = pay(g.bs, g.de, g.hb);
    g.him += g.hb + z;
    g.hl = z < 0 ? g.hb : 0;
  }
  if (t === 'row' && r) g.prog = r > 0 ? g.prog + 1 : 0;
  g.msg = 'Push';
  if (r) g.msg = r > 0 ? `You win ${gbp(r)}` : `You lose ${gbp(-r)}`;
  g.ph = 'bet';
  drawT();
  haptic(parts.shell.hapNet(r, g.v.min * 6));
  if (r > 0) sfx('chip');
  const won = !g.boss && (t === 'up' ? g.pot - g.v.min * 20 >= m[1] * g.v.min : g.prog >= m[1]);
  if (won) {
    g.ph = 'wait';
    later(won1, pace(900));
  } else if (g.pot < g.v.min) {
    g.ph = 'wait';
    later(broke, pace(900));
  } else if (g.boss && (g.n >= 10 || g.him < g.v.min)) {
    g.ph = 'wait';
    later(() => (g.pot > g.him ? won1() : lost()), pace(900));
  } else if (g.bet > g.pot) g.bet = g.v.min;
  drawT();
}

/* secret rewards just earned. They get a popup of their own, after the one for the win */
let SB: typeof SEC = [];

function won1() {
  const g = game();
  const p = g.moves ? g.right / g.moves : 1;
  const close = p >= 0.9 ? 2 : 1;
  const earned = p === 1 ? 3 : close;
  const s = g.card ? 1 : earned;
  const first = !P[g.i][g.k];
  const i = g.i;
  P[i][g.k] = Math.max(P[i][g.k], s);
  SB = secWon(g);
  cardBack(i, g.k);
  save();
  if (g.boss) prize(i, PRIZE[i]);
  haptic('big');
  sfx('big');
  const done = first && nextM(i) === 3 ? 'The boss will see you' : 'Mission complete';
  pop(wonPop, {
    i,
    k: g.k,
    boss: g.boss ? g.v.boss : null,
    title: g.boss ? `${g.v.boss[1]} is beaten` : done,
    stars: s,
    part: Math.round(p * 100),
    first,
    card: g.card,
    more: SB.length > 0,
  });
}

function lost() {
  const g = game();
  slip(g.i);
  const offer = failed(g.i, 3) >= TRIES && !g.card;
  pop(bossWins, { i: g.i, boss: g.v.boss, him: gbp(g.him), me: gbp(g.pot), offer });
}

function broke() {
  const g = game();
  slip(g.i, true);
  const offer = failed(g.i, g.k) >= TRIES && !g.card;
  pop(brokePop, { i: g.i, k: g.k, city: g.v.c, start: gbp(g.v.min * 20), offer });
}

function secret() {
  const l = SB;
  SB = [];
  haptic('big');
  sfx('win');
  const t = l.filter(b => !b[0]).length;
  const one = l.length === 1;
  let h = one ? 'reward' : 'rewards';
  if (!t) {
    h = one ? 'badge' : 'badges';
  }
  if (t === l.length) {
    h = one ? 'trophy' : 'trophies';
  }
  pop(secretPop, { title: `Secret ${h}`, list: l });
}

act.map = () => {
  if (SB.length) return secret();
  play.map = cur() > 3 ? 'intl' : 'uk';
  map();
};
