/* The rules of Snake Eyes, with nothing drawn: where the snake is, what lies on the felt and what eating it does.
   Blackjack: eat cards to exactly 21, and over 21 is a mistake. Roulette: eat the numbers in the order they sit on the wheel.
   The board is always 9 across and 12 down. Held sideways, the screen shows it turned and turns the swipes with it. */
import { info, RK, SU, WHEEL, type Card } from '@casino/rules';

export const SNAKE_WIDE = 9;
export const SNAKE_TALL = 12;
const ITEMS = 6;
const START = 5; // the head and four chips
const LOST = 2; // chips a mistake costs. A snake with no tail left is out
const SLOW = 330;
const FAST = 150;
const QUICKER = 12; // each right answer in a row takes this much off a step, in ms

export type SnakeWay = 'up' | 'down' | 'left' | 'right';
export type SnakeSpot = [number, number];
export interface SnakeFood {
  id: number;
  at: SnakeSpot;
  card?: Card;
  n?: number;
}
export interface Snake {
  g: string;
  body: SnakeSpot[]; // the head first
  from: SnakeSpot[]; // where each piece was a step ago, to draw it on its way
  way: SnakeWay;
  turns: SnakeWay[]; // swiped but not made yet, two at most
  grow: number;
  food: SnakeFood[];
  hand: Card[];
  on: number; // the last number eaten, roulette only
  streak: number;
  over: '' | 'wall' | 'tail' | 'short';
  ids: number;
  rnd: (n: number) => number;
}
/* what eating did. right: 21, or the next number. good: a card that keeps the hand alive. wrong: over 21, or another number */
export interface SnakeBite {
  what: 'good' | 'right' | 'wrong';
  points: number;
  hand?: Card[]; // the hand as it was when it finished
  next?: number; // the number that was right
}

const STEP: Record<SnakeWay, SnakeSpot> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const same = (a: SnakeSpot, b: SnakeSpot) => a[0] === b[0] && a[1] === b[1];

/* the number after n, clockwise */
export function snakeNext(n: number) {
  return WHEEL[(WHEEL.indexOf(n) + 1) % WHEEL.length];
}

/* still: with Animations off nothing moves, and the player taps what to eat */
export function snakeStart(g: string, rnd: (n: number) => number): Snake {
  const x = Math.floor(SNAKE_WIDE / 2);
  const s: Snake = {
    g,
    body: Array.from({ length: START }, (_, i): SnakeSpot => [x, 6 + i]),
    from: [],
    way: 'up',
    turns: [],
    grow: 0,
    food: [],
    hand: [],
    on: WHEEL[rnd(WHEEL.length)],
    streak: 0,
    over: '',
    ids: 0,
    rnd,
  };
  if (g === 'bj') s.hand = snakeDeal(s);
  snakeFill(s);
  return s;
}

function snakeCard(s: Snake): Card {
  return { r: RK[s.rnd(RK.length)], s: SU[s.rnd(SU.length)] };
}

/* two cards to build on: never 21 already */
function snakeDeal(s: Snake) {
  let hand = [snakeCard(s), snakeCard(s)];
  while (info(hand).t === 21) hand = [snakeCard(s), snakeCard(s)];
  return hand;
}

/* does this card make the hand exactly 21 */
function finishes(s: Snake, card: Card) {
  return info([...s.hand, card]).t === 21;
}

function isNext(s: Snake, f: SnakeFood) {
  return f.n === snakeNext(s.on);
}

/* an empty square, away from the head so nothing is eaten before it is seen. Null when the snake fills the felt */
function snakeRoom(s: Snake): SnakeSpot | null {
  const [hx, hy] = s.body[0];
  const free: SnakeSpot[] = [];
  const far: SnakeSpot[] = [];
  for (let x = 0; x < SNAKE_WIDE; x++) {
    for (let y = 0; y < SNAKE_TALL; y++) {
      const at: SnakeSpot = [x, y];
      if (s.body.some(b => same(b, at)) || s.food.some(f => same(f.at, at))) continue;
      free.push(at);
      if (Math.abs(x - hx) + Math.abs(y - hy) > 2) far.push(at);
    }
  }
  const from = far.length ? far : free;
  return from.length ? from[s.rnd(from.length)] : null;
}

function snakePut(s: Snake, what: { card?: Card; n?: number }) {
  const at = snakeRoom(s);
  if (at) s.food.push({ id: ++s.ids, at, ...what });
}

/* a wrong number to lay out: often one that comes up soon, so looking ahead pays */
function snakeDecoy(s: Snake) {
  const out = new Set(s.food.map(f => f.n));
  for (;;) {
    const ahead = s.rnd(2) ? 2 + s.rnd(5) : 2 + s.rnd(WHEEL.length - 2);
    const n = WHEEL[(WHEEL.indexOf(s.on) + ahead) % WHEEL.length];
    if (!out.has(n)) return n;
  }
}

/* another card to choose from, of a rank that isn't out yet */
function snakeOther(s: Snake) {
  for (;;) {
    const card = snakeCard(s);
    if (!s.food.some(f => f.card?.r === card.r)) return card;
  }
}

/* takes away what lies furthest from the head, so nothing goes from under the player's nose */
function snakeClear(s: Snake) {
  const [hx, hy] = s.body[0];
  const away = (f: SnakeFood) => Math.abs(f.at[0] - hx) + Math.abs(f.at[1] - hy);
  const furthest = s.food.reduce((a, b) => (away(b) > away(a) ? b : a), s.food[0]);
  s.food = s.food.filter(f => f !== furthest);
}

/* keeps the felt laid out, and always with a right answer on it */
function snakeFill(s: Snake) {
  if (s.g === 'bj') {
    const can = RK.filter(r => finishes(s, { r, s: SU[0] }));
    const missing = can.length > 0 && !s.food.some(f => finishes(s, f.card as Card));
    if (missing) {
      if (s.food.length >= ITEMS) snakeClear(s);
      snakePut(s, { card: { r: can[s.rnd(can.length)], s: SU[s.rnd(SU.length)] } });
    }
    while (s.food.length < ITEMS && s.food.length < snakeSpace(s)) snakePut(s, { card: snakeOther(s) });
    return;
  }
  if (!s.food.some(f => isNext(s, f))) {
    if (s.food.length >= ITEMS) snakeClear(s);
    snakePut(s, { n: snakeNext(s.on) });
  }
  while (s.food.length < ITEMS && s.food.length < snakeSpace(s)) snakePut(s, { n: snakeDecoy(s) });
}

function snakeSpace(s: Snake) {
  return SNAKE_WIDE * SNAKE_TALL - s.body.length;
}

/* how long the next step takes. Only right answers in a row make it quicker, and a mistake slows it down again */
export function snakePace(s: Snake) {
  return Math.max(FAST, SLOW - QUICKER * s.streak);
}

/* a swipe. Turning back on itself or going the same way does nothing */
export function snakeTurn(s: Snake, way: SnakeWay) {
  const from = s.turns.at(-1) ?? s.way;
  if (s.over || s.turns.length > 1) return false;
  if ((STEP[from][0] === 0) === (STEP[way][0] === 0)) return false;
  s.turns.push(way);
  return true;
}

function snakeRight(s: Snake) {
  s.streak++;
  s.grow++;
}

function snakeWrong(s: Snake) {
  s.streak = 0;
  s.grow = 0;
  s.body.length = Math.max(1, s.body.length - LOST);
  if (s.body.length === 1) s.over = 'short';
}

function snakeEatCard(s: Snake, card: Card): SnakeBite {
  s.hand = [...s.hand, card];
  const { hand } = s;
  const { t } = info(hand);
  if (t < 21) {
    s.grow++;
    return { what: 'good', points: 10 };
  }
  s.hand = snakeDeal(s);
  if (t > 21) {
    snakeWrong(s);
    return { what: 'wrong', points: 0, hand };
  }
  snakeRight(s);
  return { what: 'right', points: 100, hand };
}

function snakeEatNumber(s: Snake, food: SnakeFood): SnakeBite {
  const next = snakeNext(s.on);
  if (food.n !== next) {
    snakeWrong(s);
    return { what: 'wrong', points: 0, next };
  }
  snakeRight(s);
  s.on = next;
  return { what: 'right', points: 10 * Math.min(10, s.streak), next };
}

/* eats one thing off the felt. With Animations off this is the whole game: the player taps it */
export function snakeEat(s: Snake, food: SnakeFood): SnakeBite {
  s.food = s.food.filter(f => f !== food);
  const bite = s.g === 'bj' ? snakeEatCard(s, food.card as Card) : snakeEatNumber(s, food);
  snakeFill(s);
  return bite;
}

/* one square on. Answers with what the head has reached, for snakeEat once it is seen to get there. A crash ends the run (`over`) and moves nothing */
export function snakeStep(s: Snake): SnakeFood | undefined {
  s.way = s.turns.shift() ?? s.way;
  const [dx, dy] = STEP[s.way];
  const head: SnakeSpot = [s.body[0][0] + dx, s.body[0][1] + dy];
  /* the end of the tail moves out of the way as the head arrives, unless the snake is growing */
  const stays = s.grow > 0 ? s.body : s.body.slice(0, -1);
  if (head[0] < 0 || head[1] < 0 || head[0] >= SNAKE_WIDE || head[1] >= SNAKE_TALL) s.over = 'wall';
  else if (stays.some(b => same(b, head))) s.over = 'tail';
  if (s.over) return undefined;
  s.from = s.body;
  s.body = [head, ...stays];
  if (s.grow > 0) s.grow--;
  return s.food.find(f => same(f.at, head));
}

/* the way to go by itself: to the right thing to eat, and never into anything while there is a way round */
export function snakeAuto(s: Snake) {
  const goal = s.food.find(f => (s.g === 'bj' ? finishes(s, f.card as Card) : isNext(s, f)))?.at ?? s.body[0];
  const ways = (Object.keys(STEP) as SnakeWay[]).map(way => {
    const at: SnakeSpot = [s.body[0][0] + STEP[way][0], s.body[0][1] + STEP[way][1]];
    const out = at[0] < 0 || at[1] < 0 || at[0] >= SNAKE_WIDE || at[1] >= SNAKE_TALL;
    const blocked = out || s.body.some(b => same(b, at));
    const other = s.food.some(f => same(f.at, at) && !same(f.at, goal));
    return { way, cost: Math.abs(at[0] - goal[0]) + Math.abs(at[1] - goal[1]) + (blocked ? 1000 : 0) + (other ? 100 : 0) };
  });
  snakeTurn(s, ways.reduce((a, b) => (b.cost < a.cost ? b : a), ways[0]).way);
}
