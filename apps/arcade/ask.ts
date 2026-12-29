/* The questions a machine asks: a hand against a dealer's card, or a line about roulette, with short answers. The right one is always the coach's.
   All luck comes from the dice given, so two players with the same dice can be asked the same */
import { bestAct, Engine, info, isPair, rv, type Moves, WHEEL } from '@casino/rules';
import { app, NAME, parts, type TableCard } from '@casino/state';

export type Dice = (n: number) => number;
export type Kind = 'pays' | 'win' | 'chance' | 'next' | 'sector';

/* v: what answer() is told. look: the colour that goes with it */
export interface Answer {
  v: string;
  t: string;
  right: boolean;
  look: string;
}

/* lead and text: the question, in two lines. offer: with yesno, the answer that is proposed. short: the right answer in a few words. why: the coach's reason,
   which may hold his coloured words. cards, up, total, moves and worth are blackjack's, cat and key are what a roulette question is saved under */
export interface Ask {
  g: 'bj' | 'rl';
  lead: string;
  text: string;
  answers: Answer[];
  right: string;
  offer?: string;
  short: string;
  why: string;
  done: boolean;
  cards: TableCard[];
  up: TableCard | null;
  total: string;
  moves: string[];
  worth: Moves;
  cat: string;
  key: string;
}

/* n: how many answers, the right one among them; every one without it. yesno: one answer is proposed, and it is yes or no. moves: only hands whose best move is
   one of these. up: this dealer's card, and with cards this very hand. kinds: which roulette questions */
export interface Wants {
  n?: number;
  yesno?: boolean;
  moves?: string[];
  cards?: TableCard[];
  up?: TableCard;
  kinds?: Kind[];
}

export const LOOKS: Record<string, string> = { H: '#8fcf9d', S: '#ee8f82', D: '#f2cf66', P: '#9ec3f0' };
const PLAIN = ['#8fcf9d', '#f2cf66', '#9ec3f0', '#ee8f82'];
const CLOSE = 0.005; // a move this near the best is right too, as in Practice

export function mix<T>(dice: Dice, list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = dice(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const one = <T>(dice: Dice, list: T[]) => list[dice(list.length)];

/* the last few questions, so none comes twice running */
const LAST = 6;
function remember(asked: string[], key: string) {
  asked.push(key);
  if (asked.length > LAST) asked.shift();
}

/* ---------- blackjack */
/* a card worth this much, or any card from a full deck */
export function card(dice: Dice, worth = Math.min(10, 1 + dice(13))): TableCard {
  let r = String(worth);
  if (worth === 1) r = 'A';
  if (worth === 10) r = one(dice, ['10', 'J', 'Q', 'K']);
  return { r, s: one(dice, ['♠', '♥', '♦', '♣']) };
}

/* the two cards of a square of the chart, such as H16 */
function twoFor(dice: Dice, square: string) {
  const n = Number(square.slice(1));
  if (square.startsWith('P')) return [n, n];
  if (square.startsWith('S')) return [1, n - 11];
  if (n <= 8) return one(dice, [[2, 6], [3, 5], [2, 5]]);
  if (n >= 17) return [10, 7];
  const a = one(dice, [2, 3, 4, 5, 6, 7, 8, 9, 10].filter(x => n - x >= 2 && n - x <= 10 && x !== n - x));
  return [a, n - a];
}

function squareOf(dice: Dice) {
  const at = dice(10);
  if (at < 5) return `H${8 + dice(10)}`;
  return at < 8 ? `S${13 + dice(8)}` : `P${1 + dice(10)}`;
}
/* squares with nothing to think about come up less */
const EASY = new Set(['H8', 'H17', 'S20', 'S19', 'P10']);

function worthOf(cards: TableCard[], up: TableCard): Moves {
  const v = cards.map(c => rv(c.r));
  return Engine(rv(up.r), app.RULES, app.RULES.peek, v).options(v);
}

/* mistakes come back more often than the rest */
function pickHand(dice: Dice, want: Wants, asked: string[]) {
  const { SR } = parts.practice;
  const wrong = Object.keys(SR).filter(k => SR[k].m > 0 && SR[k].b < 2);
  for (;;) {
    const [name, against] = wrong.length && dice(4) === 0 ? one(dice, wrong).split('|') : [squareOf(dice), ''];
    if (!against && EASY.has(name) && dice(5)) continue;
    const up = want.up || card(dice, Number(against) || undefined);
    const key = `${name}|${rv(up.r)}`;
    if (asked.includes(key) && dice(20)) continue;
    const cards = mix(dice, twoFor(dice, name)).map(v => card(dice, v));
    if (want.moves && !want.moves.includes(bestAct(worthOf(cards, up)))) continue;
    remember(asked, key);
    return { cards, up };
  }
}

/* 15, soft 18 or a pair of 8s */
function handName(cards: TableCard[]) {
  const i = info(cards);
  const v = rv(cards[0].r);
  if (isPair(cards)) return v === 1 ? 'A pair of aces' : `A pair of ${v}s`;
  return i.soft ? `Soft ${i.t}` : String(i.t);
}
function upName(up: TableCard) {
  const v = rv(up.r);
  if (v === 1) return 'an ace';
  return v === 8 ? 'an 8' : `a ${v}`;
}

function askHand(dice: Dice, want: Wants, asked: string[]): Ask {
  const { cards, up } = want.cards && want.up ? { cards: want.cards, up: want.up } : pickHand(dice, want, asked);
  const worth = worthOf(cards, up);
  const best = bestAct(worth);
  const moves = ['H', 'S', 'D', 'P'].filter(m => worth[m] !== undefined);
  return {
    g: 'bj',
    lead: handName(cards),
    text: `against ${upName(up)}`,
    answers: moves.map(m => ({ v: m, t: NAME[m], right: worth[best] - worth[m] < CLOSE, look: LOOKS[m] })),
    right: best,
    short: `${handName(cards)} against ${upName(up)}: ${NAME[best].toLowerCase()}`,
    why: parts.blackjack.why(cards, rv(up.r), best),
    done: false,
    cards,
    up,
    total: parts.blackjack.tl(cards),
    moves,
    worth,
    cat: '',
    key: '',
  };
}

/* the same hand with one more card, once it was hit. ask is null when it is 21 or bust, so there is nothing left to ask */
export function hitOn(dice: Dice, q: Ask) {
  const cards = [...q.cards, card(dice)];
  return { cards, ask: info(cards).t < 21 ? askHand(dice, { cards, up: q.up as TableCard }, []) : null };
}

/* ---------- roulette */
/* a bet and what it pays to 1. The names are the ones Practice saves its questions under */
const PAYS: [name: string, pays: number][] = [
  ['a single number', 35],
  ['a split', 17],
  ['a street', 11],
  ['a corner', 8],
  ['a six line', 5],
  ['a dozen', 2],
  ['black', 1],
];
/* a bet, how Practice says it, and how many numbers it covers */
const COVER: [name: string, saved: string, covers: number][] = [
  ['a single number', 'a single number (straight)', 1],
  ['a split', 'a split (2 numbers)', 2],
  ['a street', 'a street (3 numbers)', 3],
  ['a corner', 'a corner (4 numbers)', 4],
  ['a six line', 'a six line (6 numbers)', 6],
  ['a dozen', 'a dozen', 12],
  ['a column', 'a column', 12],
  ['red', 'red', 18],
  ['odd', 'odd', 18],
  ['19-36', '19-36', 18],
];
const percent = (covers: number) => `${((covers / 37) * 100).toFixed(1)}%`;
const big = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/* a question before its answers are dealt: the right one, and wrong ones to pick from */
type Line = Pick<Ask, 'lead' | 'text' | 'right' | 'short' | 'why' | 'cat' | 'key'> & { wrong: string[] };

const LINES: Record<Kind, (dice: Dice) => Line> = {
  pays(dice) {
    const [name, pays] = one(dice, PAYS);
    return {
      lead: big(name),
      text: 'What does it pay?',
      right: `${pays}:1`,
      wrong: PAYS.filter(b => b[1] !== pays).map(b => `${b[1]}:1`),
      short: `${big(name)} pays ${pays}:1`,
      why: `A bet on ${name} pays ${pays}:1.`,
      cat: 'odds',
      key: `${big(name)} payout`,
    };
  },
  win(dice) {
    const [name, pays] = one(dice, PAYS);
    const stake = one(dice, [2, 5, 10]);
    return {
      lead: `£${stake} on ${name} wins`,
      text: 'What do you win?',
      right: `£${stake * pays}`,
      wrong: PAYS.filter(b => b[1] !== pays).map(b => `£${stake * b[1]}`),
      short: `£${stake} on ${name} wins £${stake * pays}`,
      why: `${big(name)} pays ${pays}:1, so £${stake} × ${pays} = £${stake * pays}.`,
      cat: 'odds',
      key: `${big(name)} payout`,
    };
  },
  chance(dice) {
    const [name, saved, covers] = one(dice, COVER);
    return {
      lead: big(name),
      text: 'How often does it win?',
      right: percent(covers),
      wrong: [...new Set(COVER.map(c => c[2]))].filter(c => c !== covers).map(percent),
      short: `${big(name)} wins ${percent(covers)} of spins`,
      why: `It covers ${covers} of the 37 pockets, zero included: ${percent(covers)}.`,
      cat: 'odds',
      key: `${big(saved)} chance`,
    };
  },
  next(dice) {
    const at = dice(37);
    const near = [-2, -1, 1, 2].map(by => WHEEL[(at + by + 37) % 37]);
    const n = WHEEL[at];
    const sits = `${n} sits between ${near[1]} and ${near[2]}`;
    return {
      lead: `Beside ${n} on the wheel`,
      text: 'Which number is it?',
      right: String(near[1 + dice(2)]),
      wrong: WHEEL.filter(w => w !== n && !near.includes(w)).map(String),
      short: sits,
      why: `On the wheel ${sits}.`,
      cat: 'call',
      key: 'Neighbours',
    };
  },
  sector(dice) {
    const n = dice(37);
    const right = parts.practice.secOf(n);
    return {
      lead: `Number ${n}`,
      text: 'Which part of the wheel?',
      right,
      wrong: ['Voisins', 'Tiers', 'Orphelins'].filter(s => s !== right),
      short: `${n} is in ${right}`,
      why: `${n} is in ${right}. Voisins: 22 to 25 round zero. Tiers: 27 to 33 opposite. Orphelins: the two gaps between.`,
      cat: 'call',
      key: 'Sectors',
    };
  },
};

function askLine(dice: Dice, want: Wants, asked: string[]): Ask {
  const kinds = want.kinds || ['pays', 'win', 'win', 'chance', 'next', 'sector'];
  let made: Line;
  do made = LINES[one(dice, kinds)](dice);
  while (asked.includes(made.lead) && dice(20));
  remember(asked, made.lead);
  const { wrong, ...q } = made;
  const all = [q.right, ...mix(dice, wrong).slice(0, 3)];
  const answers = mix(dice, all).map((t, i) => ({ v: t, t, right: t === q.right, look: PLAIN[i] }));
  return { ...q, g: 'rl', answers, done: false, cards: [], up: null, total: '', moves: [], worth: {} };
}

/* ---------- either */
export function askOf(g: string, dice: Dice, want: Wants, asked: string[]): Ask {
  const q = g === 'bj' ? askHand(dice, want, asked) : askLine(dice, want, asked);
  const best = q.answers.filter(a => a.v === q.right);
  if (want.yesno) {
    const yes = dice(2) === 0;
    q.offer = (yes ? best[0] : one(dice, q.answers.filter(a => !a.right)) || best[0]).t;
    const right = q.offer === best[0].t;
    q.answers = [
      { v: 'yes', t: 'Yes', right, look: LOOKS.H },
      { v: 'no', t: 'No', right: !right, look: LOOKS.S },
    ];
  } else if (want.n) {
    const rest = mix(dice, q.answers.filter(a => a.v !== q.right));
    q.answers = mix(dice, [...best, ...rest.slice(0, want.n - 1)]);
  }
  return q;
}

/* the move a yes or no comes down to, for the strategy chart to remember */
export function moveOf(q: Ask, pick: string, ok: boolean) {
  if (!q.offer) return pick;
  return ok ? q.right : q.moves.reduce((worst, m) => (q.worth[m] < q.worth[worst] ? m : worst), q.right);
}
