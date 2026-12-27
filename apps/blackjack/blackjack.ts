/* The blackjack table: shoe, seats, bets, the hand and what the coach says about it. */
import type { Snippet } from 'svelte';
import {
  bestAct, BOTN, botPlay, dealerStops, HOUSE_RULES, info, isPair, legalMoves, natural, outcome, ppResult, rv, SEATS, shoeOf, SIDE_NAMES, sideRes,
  type Card, type Moves,
} from '@casino/rules';
import {
  $, app, chipFly, chipThatFits, faces, fire, FMD, gbp, haptic, input, ls, motionOff, NAME, parts, pieces, pTxt, rnd, saveSet, saveW, Screen, SET, sfx,
  sgn, sideBetsClear, spd, type TableCard, tipMood, upName, VERB, wait, winSnd,
} from '@casino/state';
import { offCards, offLost, offTake } from './clearing.ts';
import { chartBest, evMaybe, why } from './coach-words.ts';
import { free, player } from './Sheets.svelte';

/* the side bets in the order they lie on the felt, with the short names there */
const SIDE_SPOTS = [
  ['pp', 'Pairs'],
  ['top', SIDE_NAMES.top],
  ['t3', SIDE_NAMES.t3],
];

/* one hand. aces: split aces, which get one card each. net: what it won, once the round is over */
export interface Hand {
  cards: TableCard[];
  bet: number;
  split?: boolean;
  aces?: boolean;
  dbl?: boolean;
  done?: boolean;
  res?: string;
  net?: number;
}
/* somebody at the table. at: their place in SET.bots. sit: no bet this round. c2: the £2 colour. lbl: what they just did. tag: what a friend is doing.
   p: a friend's own card and pins. bres: how your bet behind them went */
export interface Seat {
  name: string;
  hands: Hand[];
  you?: boolean;
  at?: any;
  type?: any;
  sit?: boolean;
  c2?: any;
  lbl?: string | null;
  tag?: string;
  p?: any;
  bres?: string;
}
/* chips as they went down, for Undo: on which kind of spot, whose or which, how much, and the side bet if it is behind someone */
type Placed = [on: string, whose: string, amount: number, side: string];

// ---------- hand helpers
export function tl(cards: TableCard[]) {
  if (!cards.length) return '';
  const i = info(cards);
  if (i.t > 21) return `Bust ${i.t}`;
  if (i.t === 21) return '21';
  if (isPair(cards)) {
    const v = rv(cards[0].r);
    return `Pair of ${v === 1 ? 'Aces' : `${v}s`}`;
  }
  return (i.soft ? 'Soft ' : '') + i.t;
}

// ---------- shoe
let SHOE: TableCard[] = [];
let CUT = 0;
let SHOEDK = 0;

function newShoe() {
  SHOE = shoeOf(app.RULES.decks, rnd) as TableCard[];
  CUT = Math.floor(SHOE.length * 0.25);
  SHOEDK = app.RULES.decks;
}

export function draw() {
  if (!SHOE.length) newShoe();
  const c = SHOE.pop() as TableCard;
  return { r: c.r, s: c.s };
}

// ---------- blackjack game
export const BOTT: Record<string, string> = { pro: 'Pro', avg: 'Casual', bad: 'Hunch player' };

export const GS = Object.assign({ hands: 0, net: 0, dec: 0, ok: 0, cost: 0 }, ls('ct_gs') || {});

export function saveGS() {
  ls('ct_gs', GS);
}

export function coolTick(st: number) {
  GS.cool = st <= app.WALLET * 0.075 ? (GS.cool || 0) + 1 : 0;
  GS.coolb = Math.max(GS.coolb || 0, GS.cool);
  saveGS();
}

function bsT() {
  let t = 0;
  for (const n in app.BEHSIDE) for (const k in app.BEHSIDE[n]) t += app.BEHSIDE[n][k];
  return t;
}

export let G: any = { phase: 'bet', bet: 10, lastBet: 10, seats: [], dealer: [], hole: null, coach: null, active: null, mythShown: false };

export function tbT() {
  let t = G.bet + app.SIDE.pp + app.SIDE.top + app.SIDE.t3 + bsT();
  for (const k in app.BEHIND) {
    t += app.BEHIND[k];
  }
  return t;
}

export function canDeal() {
  const side = app.SIDE.pp + app.SIDE.top + app.SIDE.t3;
  let bt = 0;
  let ok = true;
  for (const k in app.BEHIND) {
    bt += app.BEHIND[k];
    if (app.BEHIND[k] < 10) ok = false;
  }
  const bs = bsT();
  const tot = G.bet + side + bt + bs;
  if (!ok || tot <= 0 || tot > app.WALLET) return false;
  if (G.bet > 0) return G.bet >= 10;
  return side === 0 && (bt >= 10 || bs > 0);
}

/* a hand in progress is saved at every step (ct_stake), shoe included, so closing the app neither loses it nor undoes it: it carries on with the same cards.
   at: 'deal' before the first card, 'play' once the side bets are settled. h.done marks the hands already played */
function bjStk(a: number, at?: string) {
  G.stkA = a;
  if (at) {
    G.at = at;
  }
  ls('ct_stake', a > 0 ? { g: 'bj', a, at: G.at, r: bjPack() } : 0);
}

const HOLD = ['seats', 'dealer', 'hole', 'log', 'wk', 'sideNet', 'sideMsg', 'bsRes', 'stk', 'bet', 'lastBet', 'mythShown'];

function bjPack() {
  const r: Record<string, unknown> = { side: app.SIDE, behind: app.BEHIND, behside: app.BEHSIDE, shoe: parts.history.hCards(SHOE), cut: CUT, dk: SHOEDK };
  HOLD.forEach(k => {
    r[k] = G[k];
  });
  return r;
}

function bjUnpack(t: any) {
  const r = t.r;
  const sh = parts.history.hDeck(r.shoe);
  if (
    sh.length < 20 ||
    !Array.isArray(r.log) ||
    !r.seats.some((x: Seat) => x.you && x.hands.length) ||
    !Array.isArray(r.dealer) ||
    (t.at === 'play' && !r.dealer.length)
  ) {
    throw new Error('not a hand');
  }
  HOLD.forEach(k => {
    G[k] = r[k];
  });
  app.SIDE = r.side;
  app.BEHIND = r.behind;
  app.BEHSIDE = r.behside;
  SHOE = sh;
  CUT = r.cut;
  SHOEDK = r.dk;
  G.stkA = t.a;
  G.at = t.at;
  G.bsDone = t.at === 'play';
  G.phase = 'busy';
  G.coach = G.active = null;
  G.seats.forEach((x: Seat) => {
    x.lbl = null;
  });
}

/* on opening: a saved spin pays what it landed on, a saved hand is put back on the table. Anything unreadable gives the stake back. Answers with where to carry
   on from */
export function stkBack(t: any): string {
  if (!t || !(t.a > 0)) return '';
  if (t.g === 'rl' && Number.isInteger(t.n) && t.b) {
    app.RB = t.b;
    const net = parts.roulette.rlBook(t.n);
    app.RB = {};
    setTimeout(() => {
      parts.shell.evToast(`◎ Your last spin landed on ${t.n}: ${net ? sgn(net) : 'break even'}`);
    }, 1500);
    return '';
  }
  if (t.r && (t.at === 'deal' || t.at === 'play')) {
    try {
      bjUnpack(t);
      setTimeout(() => {
        parts.shell.evToast('♠ Your blackjack hand is still on the table');
      }, 1500);
      return t.at;
    } catch {
      /* not a hand we can read: give the stake back */ bjClear();
    }
  }
  app.WALLET += t.a;
  saveW();
  ls('ct_stake', 0);
  setTimeout(() => {
    parts.shell.evToast(`↩️ ${gbp(t.a)} back: the last ${t.g === 'rl' ? 'spin' : 'hand'} never finished`);
  }, 1500);
  return '';
}

function bjClear() {
  sideBetsClear();
  SHOE = [];
  G.log = [];
  G.hole = null;
  G.dealer = [];
}

export function extras() {
  let t = app.SIDE.pp + app.SIDE.top + app.SIDE.t3 + bsT();
  for (const k in app.BEHIND) t += app.BEHIND[k];
  return t;
}

/* a side bet's house edge (e) and how often it wins (w), worked out once for each number of decks */
const SEC: Record<string, { e: number; w: number }> = {};

function sideDeck() {
  return shoeOf(1, () => 0);
}

function ppEdge(D: number, cs: Card[]) {
  let ev = 0;
  let tot = 0;
  for (let i = 0; i < 52; i++) {
    for (let j = 0; j < 52; j++) {
      const w = D * (D - (i === j ? 1 : 0));
      const x = ppResult(cs[i], cs[j]);
      ev += w * (x ? x[1] : -1);
      tot += w;
    }
  }
  return { e: -ev / tot, w: 0 };
}

function triRow(k: string, D: number, cs: Card[], i: number, j: number, A: { ev: number; win: number; tot: number }) {
  const w2 = D * (D - (i === j ? 1 : 0));
  for (let l = 0; l < 52; l++) {
    const w = w2 * (D - (l === i ? 1 : 0) - (l === j ? 1 : 0));
    if (w <= 0) continue;
    const x = sideRes(k, cs[i], cs[j], cs[l]);
    A.ev += w * (x ? x[1] : -1);
    A.win += x ? w : 0;
    A.tot += w;
  }
}

function triEdge(k: string, D: number, cs: Card[]) {
  const A = { ev: 0, win: 0, tot: 0 };
  for (let i = 0; i < 52; i++) {
    for (let j = 0; j < 52; j++) {
      triRow(k, D, cs, i, j, A);
    }
  }
  return { e: -A.ev / A.tot, w: A.win / A.tot };
}

export function sideEdge(k: string) {
  const D = app.RULES.decks;
  const key = k + D;
  if (!SEC[key]) {
    SEC[key] = k === 'pp' ? ppEdge(D, sideDeck()) : triEdge(k, D, sideDeck());
  }
  return SEC[key];
}

export function edgePct(x: number) {
  return `${Math.round(x * 1000) / 10}%`;
}

/* the other players from left to right, the same at both games (at roulette only their chips show). at: their place in SET.bots; the name and £2 colour go with
   the seat, so nobody changes when someone else sits down or leaves */
export function others(): Seat[] {
  if (parts.shell.frOn()) return app.Friends.others();
  const C = parts.shell.c2All();
  return SEATS.filter(i => SET.bots[i]).map(i => {
    const t = SET.bots[i];
    return { you: false, hands: [], type: t, name: (BOTN as Record<string, string[]>)[t][i], at: i, c2: C[i + 1] };
  });
}

/* you are dealt first and act first, then the others from left to right */
function buildSeats(): Seat[] {
  const mine: Seat = { you: true, name: 'You', hands: [{ cards: [], bet: G.bet }] };
  return [mine, ...others().map(o => Object.assign(o, { hands: [{ cards: [], bet: 10 }] }))];
}

export function you(): Seat {
  return G.seats.find((s: Seat) => s.you);
}

export function bhPrune() {
  const nm: Record<string, number> = {};
  let back = 0;
  buildSeats().forEach(x => {
    nm[x.name] = 1;
  });
  Object.keys(app.BEHIND).forEach(n => {
    if (!nm[n]) {
      back += app.BEHIND[n];
      delete app.BEHIND[n];
    }
  });
  Object.keys(app.BEHSIDE).forEach(n => {
    if (!nm[n]) {
      for (const kd in app.BEHSIDE[n]) {
        back += app.BEHSIDE[n][kd];
      }
      delete app.BEHSIDE[n];
    }
  });
  if (back) {
    app.BSTK = app.BSTK.filter(u => (u[0] !== 'behind' && u[0] !== 'bside') || nm[u[1]]);
    parts.shell.evToast(`↩️ ${gbp(back)} behind a player who left came off the table`);
  }
  return back;
}

export function seatOpen() {
  return ['bet', 'done', 'broke'].includes(G.phase);
}

/* a change of players or order clears a finished hand off the table first */
function seatSync() {
  saveSet();
  parts.shell.syncUI();
  parts.roulette.rbSync();
  parts.roulette.renderR();
  if (!seatOpen()) return;
  if (G.phase === 'done') {
    bjKeep();
  } else {
    bhPrune();
    previewSeats();
  }
  render();
}

export function botN() {
  return SET.bots.filter(Boolean).length;
}

/* from Settings, a number: fills the lowest empty seats, empties the highest */
export function seatCount(n: number) {
  while (botN() < n) {
    const i = SET.bots.indexOf('');
    SET.bots[i] = ['pro', 'bad', 'avg', 'avg'][i];
  }
  while (botN() > n) {
    SET.bots[SET.bots.findLastIndex(Boolean)] = '';
  }
  seatSync();
}

export function seatSet(i: number, t: string) {
  if (!seatOpen()) return;
  SET.bots[i] = t;
  $('seatpop').hidden = true;
  haptic('tap');
  seatSync();
}

export function previewSeats() {
  if (parts.shell.frOn()) {
    app.Friends.seats();
    return;
  }
  G.seats = buildSeats();
  G.dealer = [];
  G.hole = null;
  G.active = null;
}

export function isNat(s: Seat, h: Hand) {
  return !h.split && natural(h.cards);
}

export function legal(cards: TableCard[], up: number, ctx: { dbl: boolean; split: boolean }) {
  return legalMoves(cards, up, app.RULES, ctx);
}

function botAct(type: string, cards: TableCard[], o: Moves) {
  return botPlay(type, cards, o, Math.random);
}

function dLabel() {
  const d = info(G.dealer);
  if (G.dealer.length === 1) return G.dealer[0].r === 'A' ? 'A' : String(d.t);
  if (d.t > 21) return `bust ${d.t}`;
  return (d.soft && d.t < 21 && !G.hole ? 'soft ' : '') + d.t;
}

/* renderPlay() works out what is on the table and draws it at once. A free seat shows a + between hands, and only its outline while one is played */
export const play = new Screen();
let PLAY: any = { dealer: [], seats: [], you: { hands: [] } };

export function playNow() {
  return PLAY;
}

export function renderPlay() {
  const dealer = faces(G.dealer.concat(G.hole ? [G.hole] : []));
  const seats = SEATS.map((at, x) => seatNow(at, x < 2));
  PLAY = {
    dealer,
    seats,
    you: youNow(),
    total: G.dealer.length ? `Dealer ${dLabel()}` : '',
    reveal: G.revWait,
    rule: `Blackjack pays 3:2 · ${app.RULES.h17 ? 'Hits' : 'Stands on'} soft 17`,
  };
  play.redraw();
  $('skiph').hidden = true;
}

function seatNow(at: number, left: boolean) {
  const s: Seat | undefined = G.seats.find((x: Seat) => x.at === at);
  if (!s) return { at, open: seatOpen() };
  const n = s.name;
  const bet = G.phase === 'bet';
  const on = app.BEHIND[n];
  const bs = app.BEHSIDE[n] || {};
  const won = (G.bsRes || {})[n] || {};
  const side = G.bsDone ? [] : ['pp', 'top', 't3'].filter(k => bs[k]).map(k => ({ list: greedyChips(bs[k]), won: won[k] }));
  return {
    at,
    name: n,
    left,
    active: G.active && G.active.seat === s,
    backed: on || bs.pp || bs.t3 || bs.top,
    betting: bet,
    behind: on ? chipsOf('behind', n, on) : [],
    side,
    chips: on || side.length,
    sum: bhSum(n),
    low: bet && on < 10,
    says: s.lbl,
    type: s.tag || BOTT[s.type],
    hands: bet
      ? []
      : s.hands.map(h => {
          const t = info(h.cards).t;
          const short = t > 21 ? 'Bust' : t;
          return { cards: faces(h.cards), total: tl(h.cards), short: h.cards.length ? short : '', res: h.res, look: netCls(h.net || 0) };
        }),
  };
}

/* what your place shows: a spot to bet on, or a hand with the chips under it */
export interface BetSpot {
  k: string;
  t: string;
  look: string;
  list: number[];
}
export interface HandView {
  active: boolean;
  cards: ReturnType<typeof faces>;
  total: string;
  chips: number[];
  res?: string;
  look: string;
  won: string;
}

function youNow() {
  const y = you();
  const n = y.hands.length;
  const bet = G.phase === 'bet';
  const mt = y.hands.reduce((a, h) => a + h.bet, 0);
  const r: any = {
    label: `You${!bet && !y.sit && mt ? ` · £${mt}` : ''}${n > 1 ? ` · ${n} hands` : ''}`,
    active: !!(G.active && G.active.seat === y),
    width: [58, 46, 36][n - 1] || 30,
    done: G.phase === 'done',
    swept: G.phase === 'done' && !G.bet,
  };
  if (bet) {
    r.spots = [...SIDE_SPOTS, ['main', 'Bet']].map(s => ({
      k: s[0],
      t: s[1],
      look: s[0] === 'main' ? 'mn' : 'sm',
      list: chipsOf('spot', s[0], s[0] === 'main' ? G.bet : app.SIDE[s[0]]),
    }));
  } else if (y.sit) {
    r.sits = G.out ? 'Sitting this one out' : 'Sitting out · playing behind';
  } else {
    const put = (G.stk || []).filter((u: Placed) => u[0] === 'spot' && u[1] === 'main').map((u: Placed) => u[2]);
    r.hands = y.hands.map((h, i) => ({
      active: r.active && G.active.hi === i,
      cards: faces(h.cards),
      total: tl(h.cards),
      chips: fitChips(put, h.bet),
      res: h.res,
      look: netCls(h.net || 0),
      won: h.net ? sgn(h.net) : '',
    }));
  }
  return r;
}

export function renderCoach() {
  const c = G.coach;
  const d = $('bdrop');
  const top = c && !c.btns;
  $('rtoast').hidden = true;
  $('tnote').hidden = true;
  $('coach').className = '';
  const vis = top && parts.shell.NAV.g === 'bj' && parts.shell.NAV.v === 'play';
  d.hidden = !vis;
  const nh = top ? `${c.hd}|${c.html}` : '';
  if (d._h !== nh) {
    d._h = nh;
    TIPB = top ? tipOf(c.hd || coachHd(), c.html) : null;
    tipbox.redraw();
    if (top) {
      dropPlace(d, $('tbl'));
      dropArm('bdrop', bdropHide);
    }
  }
  const tp = $('tpan');
  if (tp && c && !top && parts.shell.NAV.g === 'bj' && parts.shell.NAV.v === 'play') {
    const ph = JSON.stringify([c.hd, c.html, c.btns]);
    if (tp._h !== ph || tp.hidden) {
      panShow($('tbl'), c.hd || 'Coach', c.html, c.btns, 'wow');
      tp._h = ph;
      tp.classList.add('bjp');
    }
  } else if (tp && tp.classList.contains('bjp')) {
    tp.hidden = true;
    tp.classList.remove('bjp');
    tp._h = '';
  }
}

const DROPT: Record<string, ReturnType<typeof setTimeout>> = {};

function dropArm(id: string, fn: () => void) {
  clearTimeout(DROPT[id]);
  const t = SET.tiph || '10';
  if (t !== 'off') DROPT[id] = setTimeout(fn, t * 1000);
}

function bdropHide() {
  if (G.coach && (G.phase === 'bet' || !G.coach.btns)) {
    G.coach = null;
    renderCoach();
  }
}

/* the tip that drops down over each table: who speaks, how he looks, and what he says with its bold words */
export const tipbox = new Screen();

export interface Tip {
  who: string;
  text: string;
  mood: string;
  also: string;
}
/* on the roulette table, and on the blackjack table */
let TIPR: Tip | null = null;
let TIPB: Tip | null = null;

export function tipNow(g: 'bj' | 'rl') {
  return g === 'bj' ? TIPB : TIPR;
}

function tipOf(who: string, text: string) {
  const mood = tipMood(who, text);
  return { who, text, mood, also: app.TIPX ? app.TIPX(who, mood) : '' };
}

export function rmsgHide() {
  const m = document.getElementById('rmsg');
  if (m) m.hidden = true;
}

/* a box laid over a table. _host: the table. _h: what it shows, so it is only drawn again when that changes */
interface Drop extends HTMLElement {
  _host?: Element | null;
  _h?: string;
}

function dropPlace(el: Drop, host: Element | null) {
  el._host = host;
  const r = host && host.getBoundingClientRect();
  if (!r || !r.width) return;
  el.style.setProperty('--dt', `${Math.round(r.top + 8)}px`);
  el.style.setProperty('--dl', `${Math.round(r.left + 8)}px`);
  el.style.setProperty('--dr', `${Math.round(innerWidth - r.right + 8)}px`);
}

export function rShow(h: string, pre?: string, lbl?: string) {
  const m = $('rmsg');
  let l = pre ? 'Table' : 'Coach';
  if (pre && pre.includes(' this spin.')) {
    l = 'Spin';
  }
  if (lbl) {
    l = lbl;
  }
  dropPlace(m, document.querySelector('#s_rp .laywrap'));
  TIPR = tipOf(l, h);
  tipbox.redraw();
  m.hidden = false;
  dropArm('rmsg', rmsgHide);
}

let FAV = ls('ct_fav') || 0;

function tipAmt() {
  return Math.round((app.WALLET - Math.floor(app.WALLET)) * 100) / 100;
}

export function favNext() {
  tipClose();
  const on = FAV > 0;
  if (on) {
    FAV--;
    ls('ct_fav', FAV);
  }
  document.body.classList.toggle('fav', on);
}

/* the panel at the foot of a table: a question, and its buttons */
export const panel = new Screen();
let PANEL: any = null;

export function panelNow() {
  return PANEL;
}

export function panShow(host: Element | null, hd: string, txt: string, btns: unknown[], md?: string) {
  const p = $('tpan');
  if (!p || !host) return;
  const r = host.getBoundingClientRect();
  p._host = host;
  p.classList.remove('bjp');
  p._h = '';
  p.style.setProperty('--pm', `${Math.round(r.height - 16)}px`);
  PANEL = { who: hd, text: txt, mood: md || 'happy', buttons: btns };
  panel.redraw();
  panPlace(p, r);
}

function panPlace(p: HTMLElement, r: DOMRect) {
  p.style.setProperty('--pm', `${Math.round(r.height - 16)}px`);
  p.style.setProperty('--pl', `${Math.round(r.left + 8)}px`);
  p.style.setProperty('--pr', `${Math.round(innerWidth - r.right + 8)}px`);
  p.style.setProperty('--pb', `${Math.round(innerHeight - r.bottom + 8)}px`);
  p.hidden = false;
}

function fitTxt(el: HTMLElement | null) {
  if (!el) return;
  el.style.fontSize = '';
  el.style.letterSpacing = '';
  let f = Number.parseFloat(getComputedStyle(el).fontSize);
  let n = 0;
  while (n < 8 && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) {
    f -= 0.5;
    n++;
    el.style.fontSize = `${f}px`;
  }
}

export function fitBars() {
  fitTxt(document.querySelector('#s_bp .bchips .note'));
  fitTxt(document.querySelector('#s_rp .rbar .t'));
}

export function fitMine() {
  const m = $('mine');
  if (!m) return;
  const hs = [...m.children] as HTMLElement[];
  let g = 10 * (hs.length - 1);
  let f = 1;
  hs.forEach(e => {
    e.style.zoom = '';
  });
  const mr = m.getBoundingClientRect();
  const sc = m.offsetWidth ? mr.width / m.offsetWidth : 1;
  const cw = m.clientWidth * sc;
  g *= sc;
  for (let n = 0; n < 3; n++) {
    let w = 0;
    hs.forEach(e => {
      w += e.getBoundingClientRect().width;
    });
    if (w + g <= cw + 1) break;
    f = Math.max(0.45, (f * (cw - g)) / w);
    hs.forEach(e => {
      e.style.zoom = String(f);
    });
  }
}

export function tipAsk(net: number, host: Element | null) {
  if (net > 0) {
    tipPan(host);
  }
}

export function tipPan(host: Element | null) {
  const f = tipAmt();
  if (f <= 0) return;
  const a = pTxt(f);
  panShow(host, 'Dealer', `Tip the dealer ${a}?`, [
    { k: 'tipno', t: 'Keep it' },
    { k: 'tip', t: `Tip ${a}`, pri: true },
  ]);
}

export function rPlan() {
  return gbp(Math.max(2, Math.round(app.WALLET * 0.05)));
}

export function tipClose() {
  const p = $('tpan');
  if (p) p.hidden = true;
}

export const tips = new Screen();

export function tipsNow(g: 'bj' | 'rl') {
  const f = tipAmt();
  const quiet = g === 'bj' ? G.phase === 'bet' : !app.RSPIN;
  if (f <= 0 || !quiet) return null;
  return { pence: Math.round(f * 100), coins: pieces(f).map(v => Math.round(v * 100)) };
}

export function tipCoins() {
  tips.redraw();
}

function coachHd() {
  return G.phase === 'bet' ? 'Table' : 'Coach';
}

function bjSweep() {
  const m = SET.ride || 'ride';
  const k = G.wk || { m: 0 };
  if (m === 'auto') return;
  const all = m === 'clear';
  if (all || k.m < 0) {
    G.bet = 0;
  }
  ['pp', 'top', 't3'].forEach(x => {
    if (all || !k[x]) {
      app.SIDE[x] = 0;
    }
  });
  Object.keys(app.BEHIND).forEach(n => {
    if (all || !k[`b:${n}`]) {
      delete app.BEHIND[n];
    }
  });
  Object.keys(app.BEHSIDE).forEach(n => {
    Object.keys(app.BEHSIDE[n]).forEach(kd => {
      if (all || !k[`s:${n}:${kd}`]) {
        delete app.BEHSIDE[n][kd];
      }
    });
    if (!Object.keys(app.BEHSIDE[n]).length) {
      delete app.BEHSIDE[n];
    }
  });
}

function bresTxt(bw: number, ba: number) {
  if (bw > 0) return `<b class="g">+£${ba * bw}</b>`;
  return bw < 0 ? `<b class="b">-£${ba}</b>` : 'push';
}

export function bjKeep() {
  bhPrune();
  G.bet = Math.min(G.bet, Math.floor(app.WALLET / 5) * 5);
  if (G.bet < 10) {
    G.bet = 0;
  }
  if (G.bet + extras() > app.WALLET) {
    sideBetsClear();
  }
  app.BSTK = [];
  G.phase = 'bet';
  previewSeats();
  G.coach = null;
}

export function bjBig() {
  if (SET.level !== 'coach' || !canDeal()) return false;
  const tot = G.bet + extras();
  if (tot <= Math.max(app.WALLET * 0.1, 10)) return false;
  const adv = Math.max(10, Math.round((app.WALLET * 0.05) / 5) * 5);
  G.coach = {
    hd: 'Coach',
    html: `${gbp(tot)} is over 10% of your pot on one hand. About 5% a hand (${gbp(adv)} here) keeps you in the game longer.`,
    btns: [
      { k: 'bbigok', t: 'Keep bet' },
      { k: 'blow', t: 'Lower it', pri: true },
    ],
  };
  render();
  return true;
}

export function bjDeal() {
  G.stk = app.BSTK.slice();
  app.BSTK = [];
  const tbr = $('tbl').getBoundingClientRect();
  G.sp = {};
  ['pp', 'top', 't3'].forEach(kk => {
    const se = document.querySelector(`#mine [data-v="${kk}"] .stk`);
    if (se && app.SIDE[kk]) {
      const rr = se.getBoundingClientRect();
      G.sp[kk] = [rr.left + rr.width / 2 - tbr.left, rr.top + rr.height / 2 - tbr.top];
    }
  });
  void round();
}

/* no chips down at a table with other players: Deal becomes Sit out. They play the hand without you, and nothing is paid, counted or saved */
export function bjSkip() {
  return tbT() === 0 && app.WALLET >= 10 && botN() > 0;
}

function bjMain(p: string, bet: boolean) {
  if (parts.shell.frOn()) return app.Friends.main();
  if (p === 'broke') return { t: 'Practice', k: 'earn', pri: true };
  if (bjSkip() && (bet || p === 'done')) return { t: 'Sit out', k: bet ? 'deal' : 'again' };
  if (p === 'done') return { t: tbT() > 0 && canDeal() ? 'Deal' : 'New bet', k: 'again', pri: true };
  return { t: 'Deal', k: 'deal', pri: true, off: !(bet && canDeal()) };
}

function dWord(d: { t: number }, dbj: boolean) {
  if (d.t > 21) return 'busts';
  return dbj ? 'has blackjack' : `has ${d.t}`;
}

export function netCls(net: number) {
  if (net > 0) return 'g';
  return net < 0 ? 'b' : '';
}

export function tipDealer() {
  if (tipAmt() <= 0) return;
  GS.tips = (GS.tips || 0) + 1;
  saveGS();
  tipClose();
  app.WALLET = Math.floor(app.WALLET);
  saveW();
  FAV = 1;
  ls('ct_fav', FAV);
  document.body.classList.add('fav');
  haptic('good');
  const r = '<b>Thanks! Good luck.</b>';
  if (parts.shell.NAV.g === 'bj') {
    G.coach = { hd: 'Dealer', html: r };
    renderCoach();
  } else rShow(r, '', 'Dealer');
}

/* the buttons under the table, and the figures over it */
export const controls = new Screen();
let CTL: any = { chips: [], go: {}, stats: [] };

export function controlsNow() {
  return CTL;
}

function renderCtl() {
  const p = G.phase;
  const bet = p === 'bet';
  const act = p === 'act';
  const o = G.opts || {};
  const open = bet || p === 'done';
  const gp = GS.dec ? Math.round((GS.ok / GS.dec) * 100) : null;
  const glow = act && SET.level === 'coach' && !G.coach;
  if (bet || p === 'done' || p === 'broke') app.CM = 'bet';
  else if (p !== 'busy') app.CM = 'act';
  CTL = {
    stats: [
      { v: GS.hands, t: 'hands' },
      { v: pmSign(GS.net) + stm(GS.net), t: 'net', look: netCls(GS.net) },
      { v: SET.level === 'clean' || gp === null ? '-' : `${gp}%`, t: 'right moves', look: rmCls(gp) },
    ],
    moves:
      app.CM === 'act' ? ['H', 'S', 'D', 'P'].map(a => ({ k: a, t: NAME[a], best: glow && a === G.best, off: !act || o[a] === undefined })) : null,
    total: gbp(tbT()),
    chips: [2, 5, 10, 25, 100].map(v => ({
      v,
      on: app.CHIPB === v,
      off: !open || v === 2,
      title: v === 2 ? 'Not used at this table (£10 minimum)' : undefined,
    })),
    undo: bet && app.BSTK.length,
    clear: open && tbT() > 0,
    go: bjMain(p, bet),
  };
  controls.redraw();
  tipCoins();
  fitBars();
}

/* how many cards the dealer had, and whether the round was over, the last time the table was drawn */
let HADC = 0;
let WASD = false;

export function render() {
  const n = G.dealer.length;
  const t = $('tbl');
  const d = G.phase === 'done' || G.phase === 'broke';
  const C = HADC && !n ? offTake(t, '.card') : null;
  const B = n && d && !WASD ? offTake(t, '#mine .stk,.sbst>.stk') : null;
  HADC = n;
  WASD = d;
  renderPlay();
  fitMine();
  renderCoach();
  renderCtl();
  offCards(C, t);
  offLost(B, t);
  fire('drawn');
}

/* your side bets on their way to being settled: they slide from where they were bet to over your hand */
export const sides = new Screen();
let SIDES: { hand: number; boxes: { k: string; t: string; list: number[]; look: string; says: string }[] } = { hand: 0, boxes: [] };

export function sidesNow() {
  return SIDES;
}

function sidesSay(L: { k: string; look: string; says: string }[]) {
  SIDES = {
    hand: SIDES.hand,
    boxes: SIDES.boxes.map(b => ({ ...b, ...L.find(x => x.k === b.k) })),
  };
  sides.redraw();
}

function showSideBoxes() {
  const sel = $('sanim');
  const ks = SIDE_SPOTS.filter(s => app.SIDE[s[0]]);
  if (!ks.length || motionOff()) {
    sel.hidden = true;
    return;
  }
  sel.className = 'sanim';
  SIDES = {
    hand: SIDES.hand + 1,
    boxes: ks.map(s => ({ k: s[0], t: s[1], list: chipsOf('spot', s[0], app.SIDE[s[0]]), look: '', says: '…' })),
  };
  sides.redraw();
  const els = ks.map(s => sel.querySelector(`[data-sk="${s[0]}"]`) as HTMLElement);
  sel.hidden = false;
  const tb = $('tbl').getBoundingClientRect();
  const bc = document.querySelector('#mine .spot.pl');
  if (bc) {
    sel.classList.add('bes');
    const br = bc.getBoundingClientRect();
    const cx = br.left + br.width / 2 - tb.left - $('tbl').clientLeft;
    const cy = br.top + 4 - tb.top - $('tbl').clientTop;
    els.forEach((e, i) => {
      e.style.left = `${cx + (i - (els.length - 1) / 2) * 46 - e.offsetWidth / 2}px`;
      e.style.top = `${cy - e.offsetHeight / 2}px`;
    });
  }
  ks.forEach((s, i) => {
    const bx = els[i];
    const st = bx.querySelector('.stk');
    const p = G.sp?.[s[0]];
    if (!p || !st) return;
    const r = st.getBoundingClientRect();
    const dx = p[0] - (r.left + r.width / 2 - tb.left);
    const dy = p[1] - (r.top + r.height / 2 - tb.top);
    bx.style.animation = 'none';
    bx.style.transition = 'none';
    bx.style.transform = `translate(${dx}px,${dy}px)`;
    bx.style.opacity = '.0';
    bx.getBoundingClientRect();
    bx.style.transition = 'transform calc(.55s*var(--spd)) cubic-bezier(.3,.7,.3,1),opacity calc(.3s*var(--spd))';
    bx.style.transform = 'none';
    bx.style.opacity = '1';
  });
}

async function pause(html: string, hd?: string) {
  const ph = G.phase;
  G.phase = 'pause';
  G.coach = {
    hd: hd || 'Coach',
    html,
    btns: [
      { k: 'less', t: SET.explain === 'all' ? 'Mistakes only' : 'Stop pausing' },
      { k: 'in', v: 'c', t: 'Continue', pri: true },
    ],
  };
  render();
  await input();
  G.coach = null;
  G.phase = ph;
  render();
}

async function round() {
  bhPrune();
  G.out = bjSkip();
  if (!G.out && !canDeal()) return;
  fire('dealing');
  if (G.out) {
    tipClose();
  } else {
    favNext();
  }
  G.phase = 'busy';
  G.coach = null;
  G.sideNet = 0;
  G.sideMsg = '';
  G.bsRes = {};
  G.bsDone = false;
  G.wk = { m: 0 };
  if (app.RULES.csm) newShoe();
  else if (!SHOE.length || SHOE.length < CUT || SHOEDK !== app.RULES.decks) {
    newShoe();
    G.coach = { hd: 'Dealer', html: `New shoe: ${app.RULES.decks} decks shuffled.` };
  }
  if (!G.out) {
    coolTick(G.bet + extras());
    G.lastBet = G.bet;
  }
  app.WALLET -= G.bet + extras();
  saveW();
  G.log = [];
  G.seats = buildSeats();
  you().sit = G.bet <= 0;
  G.dealer = [];
  G.hole = null;
  G.active = null;
  bjStk(G.bet + extras(), 'deal');
  app.SKIP = false;
  document.body.classList.remove('skipping');
  render();
  showSideBoxes();
  await wait(200);
  return bjFrom('deal');
}

export async function bjFrom(at: string) {
  if (at === 'deal') {
    await bjDealOut();
  }
  return bjPlayOut();
}

/* what the coach says about a side bet once the cards are out. won: its name and what £1 wins, or null. behind: whose bet it was, if not yours */
export function sideText(kind: string, amount: number, won: [string, number?] | null, behind: string) {
  const bet = sideName(kind, behind);
  const prize = won?.[1] ? ` +£${amount * won[1]}` : '';
  const result = won ? `<b class="g">${won[0]}${prize}</b>` : `<span class="b">lost £${amount}</span>`;
  return `${bet}: ${result}`;
}
export function sideName(kind: string, behind: string) {
  return SIDE_NAMES[kind] + (behind ? ` behind ${behind}` : '');
}
/* pays or takes one side bet, and writes it down for History */
function sideSettle(kind: string, amount: number, cards: TableCard[], behind: string) {
  const won = sideRes(kind, cards[0], cards[1], G.dealer[0]);
  if (won) app.WALLET += amount * (won[1] + 1);
  G.sideNet += won ? amount * won[1] : -amount;
  G.log.push({ side: sideName(kind, behind), amt: amount, edge: sideEdge(kind).e });
  return { won, text: sideText(kind, amount, won, behind) };
}

async function bjDealOut() {
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < G.seats.length; i++) {
      if (G.seats[i].sit) continue;
      G.seats[i].hands[0].cards.push(draw());
      render();
      await wait(320);
    }
    if (r === 0) {
      G.dealer.push(draw());
      render();
      await wait(320);
    }
  }
  if (app.RULES.peek) {
    G.hole = draw();
    G.hole.back = true;
    render();
    await wait(320);
  }
  G.coach = null;
  const yc = you().hands[0].cards;
  const sm: string[] = [];
  const w0 = app.WALLET;
  const own = ['pp', 't3', 'top']
    .filter(k => app.SIDE[k])
    .map(k => {
      const s = sideSettle(k, app.SIDE[k], yc, '');
      if (s.won) {
        G.wk[k] = 1;
      }
      sm.push(s.text);
      return { k, am: app.SIDE[k], res: s.won };
    });
  for (const bsn in app.BEHSIDE) {
    const bsx: Seat | undefined = G.seats.find((s: Seat) => s.name === bsn);
    if (!bsx) continue;
    const bcs = bsx.hands[0].cards;
    ['pp', 't3', 'top'].forEach(kd => {
      const am = app.BEHSIDE[bsn][kd];
      if (!am) return;
      const s = sideSettle(kd, am, bcs, bsn);
      G.bsRes[bsn] = G.bsRes[bsn] || {};
      G.bsRes[bsn][kd] = s.won ? { c: 'w', t: `+£${am * s.won[1]}` } : { c: 'l', t: '✕' };
      if (s.won) {
        G.wk[`s:${bsn}:${kd}`] = 1;
      }
      sm.push(s.text);
    });
  }
  for (const bn in app.BEHIND) {
    const bs: Seat | undefined = G.seats.find((s: Seat) => s.name === bn);
    if (bs) G.log.push({ behind: bn, type: bs.type, amt: app.BEHIND[bn] });
  }
  /* from here the side bets are paid, so the pot and the hand are saved together. The pot shows it once the chips land */
  let bhx = 0;
  for (const bk in app.BEHIND) {
    bhx += app.BEHIND[bk];
  }
  G.sideMsg = sm.join(' · ');
  ls('ct_w', app.WALLET);
  bjStk(G.bet + bhx, 'play');
  if (own.length && !motionOff()) {
    const sel = $('sanim');
    const over = sel.classList.contains('bes');
    sidesSay(
      own.map(x => {
        const won = x.res && x.am * x.res[1];
        let says = over ? `-£${x.am}` : `Lost £${x.am}`;
        if (x.res) {
          says = `${over ? '' : `${x.res[0]} `}+£${won}`;
        }
        return { k: x.k, look: x.res ? 'w' : 'l', says };
      }),
    );
    sel.hidden = false;
    await wait(900);
    sel.classList.add('go');
    await wait(1000);
    sel.hidden = true;
    sel.className = 'sanim';
  } else $('sanim').hidden = true;
  if (Object.keys(G.bsRes).length && SET.anim !== 'off') {
    render();
    await wait(1500);
  }
  G.bsDone = true;
  render();
  if (sm.length) {
    saveW();
    chipFly($('mine'), app.WALLET - w0, app.WALLET - w0);
    G.coach = { hd: 'Result', html: G.sideMsg };
    render();
    await wait(1300);
  }
}

async function bjPlayOut() {
  const up = rv(G.dealer[0].r);
  if (G.hole && (up === 1 || up === 10)) {
    const hv = rv(G.hole.r);
    const bj = (up === 1 && hv === 10) || (up === 10 && hv === 1);
    G.coach = { hd: 'Dealer', pk: 1, html: bj ? 'Dealer has blackjack.' : 'No blackjack. Play on.' };
    render();
    await wait(800);
    if (bj) {
      revealHole();
      render();
      await wait(400);
      return finish();
    }
  }
  for (let j = 0; j < G.seats.length; j++) await playSeat(G.seats[j]);
  await dealerPlay();
  finish();
}

/* a double or a split puts the same stake down again */
function stakeAgain(seat: Seat, h: Hand) {
  if (!seat.you) return;
  app.WALLET -= h.bet;
  saveW();
  G.stkA += h.bet;
}

async function playSeat(seat: Seat) {
  if (seat.sit) return;
  const up = rv(G.dealer[0].r);
  for (let hi = 0; hi < seat.hands.length; hi++) {
    const h = seat.hands[hi];
    if (h.done) continue;
    G.active = { seat, hi };
    render();
    if (h.cards.length === 1) {
      await wait(200);
      h.cards.push(draw());
      h.done = !!h.aces;
      bjStk(G.stkA);
      render();
      await wait(320);
      if (h.aces) continue;
    }
    if (isNat(seat, h)) {
      if (seat.you) {
        G.coach = { hd: 'Result', html: 'Blackjack! Pays 3:2 unless the dealer also makes blackjack.' };
        render();
        await wait(900);
      } else {
        seat.lbl = 'Blackjack!';
        render();
        await wait(600);
        seat.lbl = null;
      }
      continue;
    }
    while (true) {
      const i = info(h.cards);
      if (i.t >= 21) break;
      const afford = seat.you ? app.WALLET >= h.bet : true;
      const ctx = {
        dbl: h.cards.length === 2 && (!h.split || app.RULES.das) && afford,
        split: isPair(h.cards) && seat.hands.length < 4 && !h.aces && afford,
      };
      const o = legal(h.cards, up, ctx);
      const bst = bestAct(o);
      let a: string;
      if (seat.you) a = await userDecide(h, o, bst, up);
      else {
        a = botAct(seat.type, h.cards, o);
        await narrate(seat, h, a, o, bst, up);
      }
      if (a === 'S') {
        h.done = true;
        bjStk(G.stkA);
        break;
      }
      if (a === 'H') {
        h.cards.push(draw());
        bjStk(G.stkA);
        render();
        await wait(340);
        continue;
      }
      if (a === 'D') {
        stakeAgain(seat, h);
        h.bet *= 2;
        h.dbl = h.done = true;
        h.cards.push(draw());
        bjStk(G.stkA);
        render();
        await wait(380);
        break;
      }
      if (a === 'P') {
        stakeAgain(seat, h);
        const c2 = h.cards.pop() as TableCard;
        const ac = rv(c2.r) === 1;
        h.split = true;
        h.aces = ac;
        seat.hands.splice(hi + 1, 0, { cards: [c2], bet: h.bet, split: true, aces: ac });
        bjStk(G.stkA);
        render();
        await wait(250);
        h.cards.push(draw());
        h.done = ac;
        bjStk(G.stkA);
        render();
        await wait(340);
        if (ac) break;
      }
    }
    render();
  }
  G.active = null;
}

function mkWhy(cb: string | null, bst: string, na: boolean) {
  if (cb && na) {
    const full = cb === 'P' && you().hands.length >= 4;
    return `(You can’t ${NAME[cb].toLowerCase()} now: ${full ? '4 hands is the limit' : 'not enough in the pot'}.) `;
  }
  return cb && cb !== bst ? `(The chart says ${NAME[cb]}; this is a rare exception.) ` : '';
}

function mkHead(cb: string | null, bst: string, na: boolean) {
  let t = `For these exact cards, best is ${NAME[bst]}`;
  if (cb === bst) {
    t = `Basic strategy says ${NAME[bst]}`;
  } else if (na) {
    t = `Best here is ${NAME[bst]}`;
  }
  return `<b>${t}.</b> ${mkWhy(cb, bst, na)}`;
}

export async function userDecide(h: Hand, o: Moves, bst: string, up: number) {
  G.phase = 'act';
  G.opts = o;
  G.best = bst;
  G.cur = { h, up };
  render();
  let a: any = await input();
  const loss = o[bst] - o[a];
  const close = loss < 0.005;
  parts.practice.rec(
    h.cards.map(c => rv(c.r)),
    up,
    a,
    o,
    bst,
  );
  GS.dec++;
  if (a === bst || close) GS.ok++;
  else GS.cost += loss * h.bet;
  saveGS();
  G.log.push({ cards: tl(h.cards), up, a, bst, loss: loss * h.bet, ok: a === bst || close });
  if (a !== bst && !close && SET.level === 'coach') {
    G.phase = 'confirm';
    const cb = chartBest(h.cards, up);
    const na = !!cb && cb !== bst && o[cb] === undefined;
    G.coach = {
      hd: 'Coach',
      html:
        `${mkHead(cb, bst, na) + NAME[a]} costs you about ${gbp(loss * h.bet)} here on average. ` +
        `${why(h.cards, up, bst, o)}${evMaybe(o, bst, h.bet, a)}`,
      btns: [
        { k: 'in', v: a, t: `Keep ${NAME[a].toLowerCase()}` },
        { k: 'in', v: bst, t: `Use ${NAME[bst].toLowerCase()}`, pri: true },
      ],
    };
    render();
    a = await input();
    G.coach = null;
  } else if (!G.coach || !G.coach.pk) G.coach = null;
  G.phase = 'busy';
  render();
  return a;
}

async function narrate(seat: Seat, h: Hand, a: string, o: Moves, bst: string, up: number) {
  seat.lbl = VERB[a];
  render();
  const loss = o[bst] - o[a];
  const bad = a !== bst && loss >= 0.005;
  if (SET.level === 'coach' && (SET.explain === 'all' || (SET.explain === 'mistakes' && bad))) {
    let t = `<b>${seat.name}</b> (${BOTT[seat.type]}) has <b>${tl(h.cards)}</b> vs dealer ${upName(up)} and <b>${VERB[a].toLowerCase()}</b>. `;
    t += bad
      ? `<span class="b">✗ Mistake. Best play is ${NAME[bst]}</span> (costs them ~${gbp(loss * h.bet)}). `
      : '<span class="g">✓ Correct.</span> ';
    t += why(h.cards, up, bst);
    if (bad && !G.mythShown) {
      G.mythShown = true;
      t +=
        '<div class="note">Myth buster: a bad player "taking the dealer\'s bust card" doesn\'t change your odds. Unseen cards are random either way.</div>';
    }
    await pause(t, `What ${seat.name} did`);
  } else await wait(600);
  seat.lbl = null;
}


function revealHole() {
  G.hole.back = false;
  G.hole.flipNow = true;
  G.dealer.push(G.hole);
  G.hole = null;
}

function dStop(c: TableCard[]) {
  const d = info(c);
  return dealerStops(d.t, d.soft, app.RULES.h17);
}

async function tapWait() {
  G.revWait = true;
  render();
  await new Promise(r => {
    app.REVR = r;
  });
  G.revWait = false;
}

function liveIn(s: Seat) {
  return !s.sit && s.hands.some(h => info(h.cards).t <= 21 && !isNat(s, h));
}

async function dealerDraw(yl: boolean) {
  while (!dStop(G.dealer)) {
    const c = draw();
    if (yl && dStop(G.dealer.concat([c]))) {
      await tapWait();
    }
    G.dealer.push(c);
    render();
    await wait(520);
  }
}

async function dealerPlay() {
  G.active = null;
  G.phase = 'busy';
  const live = G.seats.some(liveIn);
  const yl = SET.xrev === 'on' && SET.anim !== 'off' && liveIn(you());
  const c2 = G.hole || draw();
  const n2 = G.dealer.concat([c2]);
  const wt = yl && (!live || dStop(n2) || info(n2).t === 21);
  if (wt && !G.hole) {
    c2.back = true;
    G.hole = c2;
  }
  if (wt) await tapWait();
  if (G.hole) revealHole();
  else G.dealer.push(c2);
  render();
  await wait(520);
  const d = info(G.dealer);
  if (live && !(G.dealer.length === 2 && d.t === 21)) {
    await dealerDraw(yl);
  }
}

/* one line of the log: a side bet, a bet behind someone, or a move of yours */
function logLine(d: any) {
  if (d.side) {
    const costs = d.edge
      ? `costs ~${Math.round(d.edge * 1000) / 10}%, ${gbp(Math.round(d.amt * d.edge * 100) / 100)} on average`
      : 'jackpot-style bet: most of your £5 is gone on average';
    return `• ${d.side} side bet £${d.amt} (${costs})`;
  }
  if (d.type === 'friend') return `• Played behind ${d.behind}`;
  if (d.behind) return `${d.ok ? '✓' : '✗'} Played behind ${d.behind} (${BOTT[d.type]}: £10 behind costs ${bhCost(d.type)})`;
  const best = d.ok ? '' : ` · best was <b>${NAME[d.bst]}</b> (costs ~${gbp(Math.round(d.loss * 100) / 100)})`;
  return `${d.ok ? '✓ ' : '✗ '}${NAME[d.a]} on ${d.cards} vs ${upName(d.up)}${best}`;
}

/* how you played the hand: a verdict, then a line for each bet and move */
function review() {
  if (SET.level === 'clean') return '';
  const none = '<div class="note">No decisions to grade this hand.</div>';
  if (!G.log.length) return none;
  G.log.forEach((d: any) => {
    if (d.behind) d.ok = d.type === 'pro';
  });
  const graded = G.log.filter((d: any) => !d.side && d.type !== 'friend');
  const bad = graded.filter((d: any) => !d.ok).length;
  const verdict = bad ? `${bad} mistake${bad > 1 ? 's' : ''}` : 'perfect ✓';
  const head = graded.length ? `<div style="margin-top:8px"><b class="${bad ? 'b' : 'g'}">Your play: ${verdict}</b></div>` : none;
  return `${head}<div class="note" style="color:var(--ink)">${G.log.map(logLine).join('<br>')}</div>`;
}

/* what a hand came to. w: what it wins for each £1 */
function handResult(w: number, total: number, blackjack: boolean) {
  if (blackjack) return 'Blackjack';
  if (total > 21) return 'Bust';
  if (w > 0) return 'Win';
  return w < 0 ? 'Lose' : 'Push';
}

export function finish() {
  const d = info(G.dealer);
  const dbj = natural(G.dealer);
  let net = 0;
  const y = you();
  let lostExtra = false;
  const w0 = app.WALLET;
  G.seats.forEach((s: Seat) => {
    if (s.sit) {
      s.hands.forEach(h => {
        h.res = '';
        h.net = 0;
      });
    } else {
      s.hands.forEach(h => {
        const i = info(h.cards);
        const nat = isNat(s, h);
        const w = outcome(h.cards, G.dealer, h.split);
        h.net = w * h.bet;
        h.res = handResult(w, i.t, nat && !dbj);
        if (s.you) {
          app.WALLET += h.bet + h.net;
          net += h.net;
          G.wk.m += h.net;
          if (nat) {
            GS.bj = (GS.bj || 0) + 1;
          }
          if (dbj && (h.dbl || h.split)) lostExtra = true;
        }
      });
    }
    if (!s.you && app.BEHIND[s.name]) {
      const h0 = s.hands[0];
      const bw = (h0.net || 0) / h0.bet;
      const ba = app.BEHIND[s.name];
      if (bw >= 0) {
        G.wk[`b:${s.name}`] = 1;
      }
      app.WALLET += ba + ba * bw;
      net += ba * bw;
      s.bres = bresTxt(bw, ba);
      G.sideMsg = `${G.sideMsg ? `${G.sideMsg} · ` : ''}Behind ${s.name}: ${s.bres}`;
    }
  });
  if (G.out) {
    G.phase = 'done';
    G.active = null;
    G.coach = { hd: 'Result', html: `Dealer ${dWord(d, dbj)}. You sat this one out.` };
    render();
    return;
  }
  net += G.sideNet || 0;
  saveW();
  bjStk(0);
  GS.hands++;
  GS.net += net;
  saveGS();
  parts.history.histBj(y, net);
  winSnd(net, document.getElementById('mine'), app.WALLET - w0);
  parts.shell.psnAdd(net);
  if (!parts.shell.frOn()) {
    parts.shell.winBack();
  }
  haptic(parts.shell.hapNet(net, 30));
  G.phase = app.WALLET < 10 ? 'broke' : 'done';
  G.active = null;
  bjSweep();
  if (!parts.shell.frOn()) {
    parts.shell.evPlay(net, G.lastBet + extras());
  }
  let html = `Dealer ${dWord(d, dbj)}. This hand: <b class="${netCls(net)}">${net === 0 ? 'push' : sgn(net)}</b>.`;
  if (lostExtra) html += ' The no-peek rule took your double/split as well.';
  if (G.sideMsg) html += `<div class="note" style="color:var(--ink)">${G.sideMsg}</div>`;
  G.coach = { hd: 'Result', html: html + review() };
  if (!parts.shell.frOn()) {
    tipAsk(net, $('tbl'));
  }
  if (y.hands.some(h => h.res === 'Blackjack')) {
    fire('bigWin', 'blackjack');
  }
  render();
  if (!parts.shell.frOn()) {
    parts.shell.careerAsk();
  }
}

export const BOTD: Record<string, string> = { pro: 'Plays perfectly', avg: 'Slips about 1 move in 5', bad: 'Never hits 12 or more, splits 10s' };

/* the sheet over the table: a snippet and what it shows */
export const seatSheet = new Screen();
let SHEET: any = null;

export function seatSheetNow() {
  return SHEET;
}

export function sheetShow(what: Snippet<[any]>, props: unknown) {
  SHEET = { what, props };
  seatSheet.redraw();
  $('seatpop').hidden = false;
}

/* who can take an empty seat */
export function showFree(at: number) {
  app.SPN = '';
  sheetShow(free, {
    at,
    bots: Object.keys(BOTT).map(t => ({ k: t, name: BOTT[t], about: BOTD[t] })),
    friends: !!app.Friends,
  });
}

/* the sheet of the player whose seat is tapped: their card, and under it the felt for betting behind them, or the hand they are playing.
   SPN is whose it is ('' for any other sheet), SPP the pin that is open, SPE what went wrong. BHC: what £1 behind each bot costs on average at the default
   rules, from 13 million hands or more each: the bet follows their first hand and never doubles or splits */
let SPP = -1;
let SPE = '';
const BHC: Record<string, number> = { pro: 0.0232, avg: 0.1016, bad: 0.1482 };
const BHK = [...SIDE_SPOTS, ['main', 'Behind']];

function bhOf(n: string, k: string): number {
  return (k === 'main' ? app.BEHIND[n] : (app.BEHSIDE[n] || {})[k]) || 0;
}

function bhSum(n: string) {
  return BHK.reduce((t, k) => t + bhOf(n, k[0]), 0);
}

function bhAdd(n: string, k: string, a: number) {
  const v = bhOf(n, k) + a;
  if (k === 'main') {
    if (v > 0) {
      app.BEHIND[n] = v;
    } else {
      delete app.BEHIND[n];
    }
    return;
  }
  const b = (app.BEHSIDE[n] = app.BEHSIDE[n] || {});
  if (v > 0) {
    b[k] = v;
  } else {
    delete b[k];
  }
  if (!Object.keys(b).length) {
    delete app.BEHSIDE[n];
  }
}

function bhMine(u: Placed) {
  return (u[0] === 'behind' || u[0] === 'bside') && u[1] === app.SPN;
}

function bhCost(t: string) {
  const usual = Object.entries(HOUSE_RULES).every(([rule, is]) => app.RULES[rule] === is);
  const cost = BHC[t] < 0.1 ? `${Math.round(BHC[t] * 1000)}p` : `£${(BHC[t] * 10).toFixed(2)}`;
  return `about ${cost}${usual ? '' : ' at the default rules'}`;
}

/* what the bots wear: the same card as anyone, put together to show their experience. art and fm go by seat, as names do. The Shop's own items and badges only */
const BOTW: Record<string, { look: { frame: string; title: string }; art: string[]; fm?: string[]; pins: string[] }> = {
  pro: {
    look: { frame: 'platinum', title: 'prof' },
    art: ['deco', 'royal', 'skyline', 'banknote'],
    pins: ['bChart master', 'bSharp', 'bHigh mileage'],
  },
  avg: {
    look: { frame: 'silver', title: 'shark' },
    art: ['suits', 'plain', 'plain', 'suits'],
    fm: ['c', 'd', 'h', 'f'],
    pins: ['bRegular', 'bChart 25%'],
  },
  bad: { look: { frame: 'none', title: 'rookie' }, art: ['plain', 'wheel', 'plain', 'wheel'], fm: ['j', 'i', 'e', 'b'], pins: ['bBullseye'] },
};

function botP(s: Seat) {
  const w = BOTW[s.type];
  return { look: Object.assign({ art: w.art[s.at], fm: w.fm && w.fm[s.at] }, w.look), pins: w.pins };
}

type Pin = [icon: string, name: string, about: string, look: string];

/* a friend's pin as this phone knows it: a badge or trophy it hasn't met is left out, so career mode stays a secret */
function pinOf(id: string): Pin | null {
  const v = id.slice(1);
  const b = id[0] === 'b' && parts.practice.BADGES.find(x => x[1] === v);
  if (b) return [`<span>${b[0]}</span>`, b[1], b[2], ''];
  const t = id[0] === 't' && app.PCAR ? app.PCAR.trophy(+v) : null;
  return t ? [t[1], t[0], 'A career trophy', ' tr'] : null;
}

function seatCard(s: Seat, free: boolean) {
  const bot = !s.p || !!s.p.bot;
  const p = bot ? botP(s) : s.p;
  const L = p.look || {};
  const it = (c: string) => parts.shop.SHOPI[c].it.find(x => x[0] === L[c]) || parts.shop.SHOPI[c].it[0];
  const P: Pin[] = (p.pins || []).map(pinOf).filter(Boolean);
  const guest = () => (app.Friends.hosts(p.n) ? 'Host' : 'Friend');
  const o = P[SPP];
  return {
    name: s.name,
    frame: it('frame')[0],
    art: it('art')[0],
    manager: FMD[L.fm] ? L.fm : 'a',
    colour: s.c2,
    is: bot ? 'House player' : guest(),
    remove: free ? `${s.at}|` : '',
    pins: P,
    open: SPP,
    line: o ? o[1] : it('title')[1] + (bot ? ` · ${BOTT[s.type]}` : ''),
    about: o?.[2] ?? (bot ? BOTD[s.type] : ''),
  };
}

export type SeatCard = ReturnType<typeof seatCard>;
export type SeatBet = ReturnType<typeof seatBet>;
export type SeatHand = ReturnType<typeof seatHand>;

function seatBet(s: Seat) {
  const n = s.name;
  const t = bhSum(n);
  const bot = !s.p || s.p.bot;
  let about = 'If they sit out, your chips come back.';
  if (bot) about = SET.level === 'clean' ? '' : `Each £10 behind costs ${bhCost(s.type)} on average.`;
  return {
    name: n,
    total: t,
    wrong: SPE,
    about,
    undo: app.BSTK.some(bhMine),
    spots: BHK.map(k => {
      const a = bhOf(n, k[0]);
      const m = k[0] === 'main';
      const list = m ? chipsOf('behind', n, a) : greedyChips(a);
      return { k: k[0], t: k[1], a, main: m, list: a ? list : [] };
    }),
    chips: [5, 10, 25, 100].map(v => ({ v, on: v === app.CHIPB })),
  };
}

function seatHand(s: Seat) {
  const n = s.name;
  const a = app.BEHIND[n] || 0;
  const L = (G.sideMsg || '')
    .split(' · ')
    .filter((x: string) => x.toLowerCase().includes(`behind ${n.toLowerCase()}: `))
    .map((x: string) => x.replace(` behind ${n}`, ''));
  const lines = (a && !s.bres ? [`£${a} behind ${n}`] : []).concat(L);
  /* copies of the cards: these lie still, and leave the ones on the table alone */
  function copy(c: TableCard[]) {
    return faces(c.map(x => Object.assign({}, x, { shown: true })));
  }
  const shown = s.hands[0].cards.length ? s.hands : [];
  const hands: { cards: ReturnType<typeof faces>; text: string; res?: string; look?: string }[] = shown.map(h => ({
    cards: copy(h.cards),
    text: `£${h.bet}${h.dbl ? ' doubled' : ''} · ${tl(h.cards)}`,
    res: h.res,
    look: netCls(h.net || 0),
  }));
  if (shown.length && G.dealer.length) hands.push({ cards: copy(G.dealer), text: `Dealer ${dLabel()}` });
  return {
    width: s.hands.length > 1 ? 34 : 46,
    waiting: s.tag || 'Waiting for cards',
    lines: lines.length ? lines : [`You have nothing behind ${n} this hand.`],
    again: G.phase === 'done' && !parts.shell.frOn(),
    hands,
  };
}

export function showSeat(name: string) {
  const s: Seat | undefined = G.seats.find((x: Seat) => x.name === name && !x.you);
  const wh = parts.shell.frOn() && app.Friends.at === 'rl';
  if (!s) return;
  if (app.SPN !== name) {
    app.SPN = name;
    SPP = -1;
    SPE = '';
  }
  parts.shop.shRules();
  sheetShow(player, {
    who: seatCard(s, parts.shell.frOn() ? app.Friends.boss && !!s.p.bot && !wh : seatOpen()),
    bet: !wh && G.phase === 'bet' ? seatBet(s) : null,
    hand: !wh && G.phase !== 'bet' ? seatHand(s) : null,
  });
}

/* the players changed while a sheet was open: it follows them, or closes with the one who left */
export function seatSeen() {
  if ($('seatpop').hidden || !app.SPN) return;
  if (G.seats.some((x: Seat) => x.name === app.SPN && !x.you)) {
    showSeat(app.SPN);
  } else {
    $('seatpop').hidden = true;
  }
}

export function bhTap(k: string, v: string) {
  SPE = '';
  if (k === 'spin') {
    SPP = SPP === +v ? -1 : +v;
  } else if (k === 'bhchip') {
    app.CHIPB = +v;
    render();
  } else if (k === 'bhnew') {
    if (G.phase === 'done') {
      bjKeep();
      render();
    }
  } else if (k === 'bhdone') {
    if (bhOf(app.SPN, 'main') > 0 && bhOf(app.SPN, 'main') < 10) {
      SPE = 'Behind needs at least £10.';
    } else {
      $('seatpop').hidden = true;
      return;
    }
  } else if (G.phase === 'bet') {
    if (k === 'bhspot') {
      const room = app.WALLET - G.bet - extras();
      const c = chipThatFits([5, 10, 25, 100], Math.min(room, Math.max(5, app.CHIPB)));
      if (c) {
        app.CHIPB = c;
        bhAdd(app.SPN, v, c);
        app.BSTK.push([v === 'main' ? 'behind' : 'bside', app.SPN, c, v]);
        sfx('chip');
      } else {
        SPE = 'Not enough in the pot for that.';
      }
    }
    if (k === 'bhundo') {
      const i = app.BSTK.findLastIndex(bhMine);
      if (i >= 0) {
        bhOff(app.BSTK.splice(i, 1)[0]);
      }
    }
    if (k === 'bhclr') {
      delete app.BEHIND[app.SPN];
      delete app.BEHSIDE[app.SPN];
      app.BSTK = app.BSTK.filter(u => !bhMine(u));
    }
    G.coach = null;
    render();
  }
  showSeat(app.SPN);
}

export function bhOff(u: Placed) {
  bhAdd(u[1], u[0] === 'behind' ? 'main' : u[3], -u[2]);
}

export function greedyChips(a: number) {
  const out: number[] = [];
  [100, 25, 10, 5, 2].forEach(x => {
    while (a >= x - 1e-9 && out.length < 5000) {
      out.push(x);
      a -= x;
    }
  });
  return out;
}

export function fitChips(list: number[], amt: number) {
  let t = 0;
  list.forEach(x => {
    t += x;
  });
  if (!list.length || !amt) return amt ? greedyChips(amt) : [];
  if (t === amt) return list;
  if (t * 2 === amt) return list.concat(list);
  return greedyChips(amt);
}

export function chipsOf(k: string, v: string, amt: number) {
  const src: Placed[] = G.phase === 'bet' ? app.BSTK : G.stk || [];
  return fitChips(
    src.filter(u => u[0] === k && u[1] === v).map(u => u[2]),
    amt,
  );
}

export function stm(a: number) {
  a = Math.abs(a);
  if (a < 1000) return `£${a.toFixed(2)}`;
  if (a < 9999.5) return `£${Math.round(a).toLocaleString('en-GB')}`;
  if (a >= 999500) return `£${(a / 1e6).toFixed(1)}m`;
  return `£${(a / 1000).toFixed(a < 99950 ? 1 : 0)}k`;
}

export function pmSign(v: number) {
  if (v > 0) return '+';
  return v < 0 ? '-' : '';
}

function rmCls(gp: number | null) {
  if (gp === null || SET.level === 'clean') return '';
  if (gp >= 95) return 'g';
  return gp < 85 ? 'b' : '';
}

export function vbCls(sp: number | null) {
  if (sp === null) return '';
  if (sp >= 80) return 'g';
  return sp < 50 ? 'b' : '';
}

/* what this area listens for, once the page is there */
export function init() {
  window.addEventListener('resize', () => {
    setTimeout(() => {
      const p = $('tpan');
      if (p && !p.hidden && p._host) {
        panPlace(p, p._host.getBoundingClientRect());
      }
      document.querySelectorAll<Drop>('.tdrop').forEach(d => {
        if (!d.hidden && d._host) dropPlace(d, d._host);
      });
      fitBars();
      fitMine();
    }, 60);
  });
  asButtons();
}

/* everything that can be tapped is a button to a screen reader and a keyboard, as soon as it is on the page */
function asButtons() {
  let q = 0;
  function tag() {
    q = 0;
    document.querySelectorAll<HTMLElement>('div[data-k],span[data-k]').forEach(e => {
      if (!e.hasAttribute('role')) {
        e.setAttribute('role', 'button');
        e.tabIndex = 0;
      }
    });
  }
  new MutationObserver(() => {
    if (!q) {
      q = requestAnimationFrame(tag);
    }
  }).observe(document.body, { childList: true, subtree: true });
  tag();
  document.addEventListener('keydown', e => {
    const t = e.target as HTMLElement | null;
    if ((e.key === 'Enter' || e.key === ' ') && t && t.getAttribute && t.getAttribute('role') === 'button' && t.tagName !== 'BUTTON') {
      e.preventDefault();
      t.click();
    }
  });
}
