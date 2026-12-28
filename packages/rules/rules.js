// The rules of both games, with no screen, money pot or network in them.
// Play, Practice, career mode and the table server (workers/tables/) all use this one file, so they can never disagree.

/** What the type check knows the values here as. A card in the app may carry more
    @typedef {{r: string, s?: string}} Card
    @typedef {{decks: number, peek: boolean, h17: boolean, dbl: string, das: boolean}} TableRules
    @typedef {Record<string, number> & {D?: number, P?: number}} Moves the value of S, H, D and P
    @typedef {[string, number] | null} SideWin its name and what £1 wins
    @typedef {Record<string, number>} Bets £ by bet */

// ---------- cards
export const RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SU = ['♠', '♥', '♦', '♣'];
// an ace is 1 here; info() says when it can count as 11. Career mode and saved hands write 10 as T
/** @param {string} r */
export function rv(r) { if (r === 'A') { return 1; } return 'TJQK'.includes(r) ? 10 : +r; }
// h: total with aces as 1, a: has an ace, t: best total, soft: an ace counts as 11
/** @param {Card[]} cards */
export function info(cards) {
  const h = cards.reduce((m, c) => m + rv(c.r), 0), a = cards.some(c => c.r === 'A'), soft = a && h + 10 <= 21;
  return { h, a, t: soft ? h + 10 : h, soft };
}
/** @param {Card[]} cards */
export function isPair(cards) { return cards.length === 2 && rv(cards[0].r) === rv(cards[1].r); }
/** @param {Card[]} cards */
export function natural(cards) { return cards.length === 2 && info(cards).t === 21; }
// a shuffled shoe. rnd(n) gives a fair whole number below n
/** @param {number} decks
    @param {(n: number) => number} rnd
    @returns {Card[]} */
export function shoeOf(decks, rnd) {
  const s = /** @type {Card[]} */ ([]);
  for (let d = 0; d < decks; d++) { SU.forEach(u => RK.forEach(r => s.push({ r, s: u }))); }
  for (let i = s.length - 1; i > 0; i--) { const j = rnd(i + 1), t = s[i]; s[i] = s[j]; s[j] = t; }
  return s;
}

// The loops here are plain on purpose: opening the app works out the house edge, thousands of hands of it
// ---------- blackjack strategy: exact value of each move (matches 6-8 deck basic strategy)
// R is the table's rules: decks, peek, h17 (hits soft 17), dbl ('any', '911' or '1011'), das (double after split)
export const P0 = [0, 1 / 13, 1 / 13, 1 / 13, 1 / 13, 1 / 13, 1 / 13, 1 / 13, 1 / 13, 1 / 13, 4 / 13];
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
// the dealer's card as the charts list it, the ace last
export const UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];
// the table everyone starts at. The server's tables and career mode always play it
export const HOUSE_RULES = { decks: 8, peek: false, h17: false, dbl: 'any', das: true };
/** @param {TableRules} R
    @param {number[]} [known] */
export function probs(R, known) {
  if (!R.decks || !known?.length) { return P0; }
  const n = [0, ...RANKS.map(c => (c === 10 ? 16 : 4) * R.decks)];
  known.forEach(c => { n[c]--; });
  const t = n.reduce((m, x) => m + x, 0);
  return n.map(x => x / t);
}
/** @param {number} h
    @param {boolean} a */
export function isSoft(h, a) { return a && h + 10 <= 21; }
/** @param {number} h
    @param {boolean} a */
export function best(h, a) { return isSoft(h, a) ? h + 10 : h; }
/** @param {number} t
    @param {boolean} soft
    @param {boolean} h17 */
export function dealerStops(t, soft, h17) { return t > 17 || (t === 17 && !(soft && h17)); }
/** @param {number} h
    @param {boolean} a
    @param {number} pr
    @param {Record<string, number>} o
    @param {TableRules} R
    @param {number[]} P */
export function ddraw(h, a, pr, o, R, P) {
  const v = best(h, a);
  if (v > 21) { o.bust += pr; return; }
  if (dealerStops(v, isSoft(h, a), R.h17)) { o[v] += pr; return; }
  for (let c = 1; c <= 10; c++) { ddraw(h + c, a || c === 1, pr * P[c], o, R, P); }
}
// where a dealer showing u ends up. cond: they have already looked and have no blackjack
/** @param {number} u
    @param {TableRules} R
    @param {boolean} cond
    @param {number[]} P */
export function dealerDist(u, R, cond, P) {
  const o = { 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, bust: 0, bj: 0 }, needs = { 1: 10, 10: 1 }[u];
  const norm = cond && needs ? 1 - P[needs] : 1;
  RANKS.forEach(c => {
    if (c === needs) { if (!cond) { o.bj += P[c]; } return; }
    ddraw(u + c, u === 1 || c === 1, P[c] / norm, o, R, P);
  });
  return o;
}
/** @param {number} h
    @param {boolean} a
    @param {TableRules} R */
export function canDbl(h, a, R) {
  if (R.dbl === 'any') { return true; }
  const v = best(h, a);
  return !isSoft(h, a) && v >= (R.dbl === '911' ? 9 : 10) && v <= 11;
}
/** @param {number} u
    @param {TableRules} R
    @param {boolean} cond
    @param {number[]} [known] */
export function Engine(u, R, cond, known) {
  const P = probs(R, (known || []).concat([u])), D = /** @type {Moves} */ (dealerDist(u, R, cond, P));
  /** @type {number[]} */
  const S = [];
  /** @type {number[]} */
  const H = [];
  /** @param {number} t
      @returns {number} */
  function stand(t) {
    if (S[t] === undefined) {
      let e = D.bust - D.bj;
      for (let d = 17; d <= 21; d++) { e += Math.sign(t - d) * D[d]; }
      S[t] = e;
    }
    return S[t];
  }
  /** @param {number} h
      @param {boolean} a
      @returns {number} */
  function hit(h, a) {
    const k = h * 2 + (a ? 1 : 0);
    if (H[k] === undefined) {
      let e = 0;
      for (let c = 1; c <= 10; c++) { const nh = h + c, na = a || c === 1, v = best(nh, na); e += P[c] * (v > 21 ? -1 : Math.max(stand(v), hit(nh, na))); }
      H[k] = e;
    }
    return H[k];
  }
  /** @param {number} h
      @param {boolean} a */
  function dbl(h, a) {
    let e = 0;
    for (let c = 1; c <= 10; c++) { const v = best(h + c, a || c === 1); e += P[c] * (v > 21 ? -1 : stand(v)); }
    return 2 * e;
  }
  // one of the two hands after splitting c, once its second card x is dealt. Split aces get no more cards
  /** @param {number} c
      @param {number} x */
  function half(c, x) {
    const h = c + x, a = c === 1 || x === 1, s = stand(best(h, a));
    if (c === 1) { return s; }
    return Math.max(s, hit(h, a), R.das && canDbl(h, a, R) ? dbl(h, a) : -9);
  }
  // cards: values from 1 to 10. Answers with the value of S, H, D and P, for the moves the rules allow
  /** @param {number[]} cards */
  function options(cards) {
    const h = cards.reduce((m, c) => m + c, 0), a = cards.includes(1), two = cards.length === 2;
    /** @type {Moves} */
    const o = { S: stand(best(h, a)), H: hit(h, a) };
    if (two && canDbl(h, a, R)) {
      o.D = dbl(h, a);
      // ace and 2 against 5 is a tie to three decimals: the printed charts double, so the coach does too
      if (a && h === 3 && u === 5 && R.decks >= 4 && !R.h17 && o.H > o.D && o.H - o.D < 0.002) { o.D = o.H + 1e-9; }
    }
    // with three cards or more, two chart hits tip to a stand by a hair for some exact cards: hard 16 against a 10, and soft 18 against an ace.
    // The chart is what players learn, so the coach hits them too
    if (!two && R.decks >= 4 && o.S > o.H && o.S - o.H < 0.02 && ((h === 16 && u === 10) || (h === 8 && a && u === 1))) { o.H = o.S + 1e-9; }
    if (two && cards[0] === cards[1]) { o.P = 2 * RANKS.reduce((e, x) => e + P[x] * half(cards[0], x), 0); }
    return o;
  }
  return { stand, hit, options };
}
/** @param {Moves} o
    @returns {string} */
export function bestAct(o) {
  const acts = Object.keys(o);
  return acts.reduce((b, k) => (o[k] > o[b] + 1e-12 ? k : b), acts[0]);
}
// the moves open to this hand, with their values. can: whether the player may double and split now
/** @param {Card[]} cards
    @param {number} up
    @param {TableRules} R
    @param {{dbl: boolean, split: boolean}} can */
export function legalMoves(cards, up, R, can) {
  const v = cards.map(c => rv(c.r)), o = Engine(up, R, R.peek, v).options(v);
  if (!can.dbl) { delete o.D; }
  if (!can.split) { delete o.P; }
  return o;
}
// what the bots do. pro: always right, avg: wrong 1 time in 5, bad: never risks a bust and splits 10s
/** @param {string} type
    @param {Card[]} cards
    @param {Moves} o
    @param {() => number} chance */
export function botPlay(type, cards, o, chance) {
  const bst = bestAct(o), ks = Object.keys(o);
  if (type === 'pro') { return bst; }
  if (type === 'avg') { return chance() < 0.2 && ks.length > 1 ? ks.filter(k => k !== bst).sort((x, y) => o[y] - o[x])[0] : bst; }
  const t = info(cards).t;
  if (o.P !== undefined && rv(cards[0].r) === 10) { return 'P'; }
  if (t >= 12) { return 'S'; }
  return t === 11 && o.D !== undefined ? 'D' : 'H';
}
// what a hand wins for each £1 on it: 1.5, 1, 0 or -1. After a split 21 is not a blackjack
/** @param {Card[]} cards
    @param {Card[]} dealer
    @param {boolean} [split] */
export function outcome(cards, dealer, split) {
  const t = info(cards).t, d = info(dealer).t, dbj = natural(dealer);
  if (natural(cards) && !split) { return dbj ? 0 : 1.5; }
  if (t > 21 || dbj) { return -1; }
  return d > 21 ? 1 : Math.sign(t - d);
}

// ---------- blackjack side bets: [name, what £1 wins], or null
/** @type {Record<string, string>} */
export const SIDE_NAMES = { pp: 'Perfect Pairs', top: 'Top 3', t3: '21+3' };
/** @type {Record<string, number>} */
export const TOP3 = { 'Suited trips': 270, 'Straight flush': 180, 'Three of a kind': 90 };
/** @param {Card} c */
export function isRedSuit(c) { return c.s === '♥' || c.s === '♦'; }
/** @param {Card} a
    @param {Card} b
    @returns {SideWin} */
export function ppResult(a, b) {
  if (a.r !== b.r) { return null; }
  if (a.s === b.s) { return ['Perfect pair', 25]; }
  return isRedSuit(a) === isRedSuit(b) ? ['Coloured pair', 12] : ['Mixed pair', 6];
}
/** @param {Card} a
    @param {Card} b
    @param {Card} d
    @returns {SideWin} */
export function t3Result(a, b, d) {
  const [x, y, z] = [a, b, d].map(c => RK.indexOf(c.r)).sort((p, q) => p - q), flush = a.s === b.s && b.s === d.s, trips = x === z;
  const straight = !trips && ((y === x + 1 && z === y + 1) || (x === 0 && y === 11 && z === 12));
  if (trips && flush) { return ['Suited trips', 100]; }
  if (straight && flush) { return ['Straight flush', 40]; }
  if (trips) { return ['Three of a kind', 30]; }
  if (straight) { return ['Straight', 10]; }
  return flush ? ['Flush', 5] : null;
}
/** @param {string} kind
    @param {Card} c1
    @param {Card} c2
    @param {Card} dc
    @returns {SideWin} */
export function sideRes(kind, c1, c2, dc) {
  if (kind === 'pp') { return ppResult(c1, c2); }
  const t = t3Result(c1, c2, dc);
  if (kind === 't3') { return t; }
  return t && TOP3[t[0]] ? [t[0], TOP3[t[0]]] : null;
}

// ---------- roulette. A bet is a key and a stake: red, d1 (first dozen), c1 (first column), n17, or m1-2-4-5 for several numbers
// the numbers as they lie round the wheel
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
/** @type {Record<string, number>} */
export const EVEN = { red: 1, black: 1, odd: 1, even: 1, low: 1, high: 1 };
/** @type {Record<string, number>} */
export const PAY = { ...EVEN, d1: 2, d2: 2, d3: 2, c1: 2, c2: 2, c3: 2 };
/** @type {Record<string, (n: number) => boolean>} */
export const COVERS = { red: isRed, black: n => !isRed(n), odd: n => n % 2 === 1, even: n => n % 2 === 0, low: n => n <= 18, high: n => n >= 19 };
/** @param {number} n */
export function isRed(n) { return REDS.has(n); }
/** @param {string} k
    @param {number} n */
export function covers(k, n) {
  if (n === 0 || !PAY[k]) { return false; }
  if (COVERS[k]) { return COVERS[k](n); }
  return k.startsWith('d') ? Math.ceil(n / 12) === +k[1] : n % 3 === +k[1] % 3;
}
// what one bet gets back, stake included. half: zero gives back half of an even-money bet
/** @param {string} k
    @param {number} a
    @param {number} n
    @param {boolean} half */
export function betBack(k, a, n, half) {
  if (isInside(k)) { const ns = k.slice(1).split('-').map(Number); return ns.includes(n) ? a * 36 / ns.length : 0; }
  if (covers(k, n)) { return a * (1 + PAY[k]); }
  return n === 0 && half && EVEN[k] ? a / 2 : 0;
}
/** @param {Bets} bets
    @param {number} n
    @param {boolean} half */
export function retFor(bets, n, half) { return Object.keys(bets).reduce((m, k) => m + betBack(k, bets[k], n, half), 0); }

// what these bets get back on average, over every number
/** @param {Bets} bets
    @param {boolean} half */
export function meanRet(bets, half) { return WHEEL.reduce((m, n) => m + retFor(bets, n, half), 0) / WHEEL.length; }
// on numbers, not on an outside bet such as red or a dozen
/** @param {string} k */
export function isInside(k) { return k.startsWith('n') || k.startsWith('m'); }
// the least a bet may be
/** @param {string} k */
export function leastBet(k) { return isInside(k) ? 2 : 10; }

// what a bot puts down for a spin. pro: one even-money bet, avg: a dozen and a few numbers, bad: chases the last number and scatters the rest
/** @param {string} type
    @param {number | undefined} last
    @param {(n: number) => number} rnd
    @returns {Bets} */
export function botSpin(type, last, rnd) {
  if (type === 'pro') { return { [Object.keys(EVEN)[rnd(6)]]: 10 }; }
  const b = type === 'avg' ? { ['d' + (1 + rnd(3))]: 10 } : {};
  if (type === 'bad' && last !== undefined) { b['n' + last] = 4; }
  for (let i = type === 'avg' ? 2 : 5; i > 0; i--) { b['n' + rnd(37)] = 2; }
  return b;
}

// ---------- who can sit at a table: the bots, named by their seat, and the names a player can pick
// the four seats beside the host by number, from left to right, which is the order they play in
export const SEATS = [2, 0, 1, 3];
export const BOTN = { pro: ['Priya', 'Marcus', 'Lena', 'Omar'], avg: ['Dave', 'Sophie', 'Tom', 'Jess'], bad: ['Gary', 'Tina', 'Rob', 'Kev'] };
export const NAMES = ['Ace', 'Blaze', 'Dice', 'Duke', 'Flash', 'Lucky', 'Maverick', 'Nova', 'Queenie', 'Rocket', 'Shades', 'Velvet'];

// a table's code: 5 of these. No vowels, Y, 0 or 1, so no words and no mix-ups
export const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ23456789';
/** @param {string} code */
export function isCode(code) { return code.length === 5 && [...code].every(c => CODE_LETTERS.includes(c)); }

// PROTO is the version of the messages between a phone and a table. Change it when an older app could no longer follow
export const PROTO = 3;
