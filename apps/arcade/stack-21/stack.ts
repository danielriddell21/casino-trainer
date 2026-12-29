/* Stack 21, with no screen or clock in it: five columns, what falls next, and what a drop does. In blackjack a column is a hand to bring to exactly 21,
   in roulette a win to build from chips. Going over locks the column, and so does a pile that reaches the line. Five locked columns end the run. */
import { info, shoeOf, type Card } from '@casino/rules';

export const COLUMNS = 5;
/* how many pieces may lie in a column without reaching the line */
export const ROOM = { bj: 5, rl: 9 };
export type Kind = keyof typeof ROOM;

/* a win to build: a bet, its stake, and what each £1 on it wins */
export interface Win { name: string; stake: number; pays: number }
/* what falls: a card in blackjack, a chip and what it is worth in roulette. id tells two equal ones apart */
export interface Piece { id: number; card?: Card; chip?: number }
export interface Column { pieces: Piece[]; locked: boolean; win?: Win }
export interface Stack {
  kind: Kind;
  columns: Column[];
  next: Piece[];
  /* columns finished, in this run and since the last one locked */
  cleared: number;
  row: number;
  over: boolean;
  shoe: Card[];
  ids: number;
  rnd: (n: number) => number;
}
export type Dropped = 'placed' | 'cleared' | 'locked' | 'refused';

const CHIPS = [2, 5, 10, 25, 100];
/* the chip-and-a-bit wins a croupier pays most: one chip on an inside bet */
const BETS: [name: string, pays: number, stakes: number[]][] = [
  ['a single number', 35, [2, 5]],
  ['a split', 17, [2, 5, 10]],
  ['a street', 11, [2, 5, 10]],
  ['a corner', 8, [2, 5, 10]],
  ['a six line', 5, [5, 10, 25]],
];

export function winAmount(win: Win) {
  return win.stake * win.pays;
}

/* what a column holds: its best total in blackjack, its chips in pounds in roulette */
export function columnTotal(column: Column) {
  if (column.win) return column.pieces.reduce((sum, piece) => sum + (piece.chip as number), 0);
  return info(cardsOf(column)).t;
}

export function cardsOf(column: Column) {
  return column.pieces.map(piece => piece.card as Card);
}

function goal(column: Column) {
  return column.win ? winAmount(column.win) : 21;
}

/* £1 and £3 can't be made from the chips there are */
function canFinish(left: number) {
  return left === 0 || left === 2 || left >= 4;
}

function newWin(s: Stack): Win {
  const on = new Set(s.columns.map(column => column.win?.name));
  const free = BETS.filter(bet => !on.has(bet[0]));
  const from = free.length ? free : BETS;
  const [name, pays, stakes] = from[s.rnd(from.length)];
  return { name, pays, stake: stakes[s.rnd(stakes.length)] };
}

function newColumn(s: Stack): Column {
  return s.kind === 'rl' ? { pieces: [], locked: false, win: newWin(s) } : { pieces: [], locked: false };
}

/* A chip some open column can use. Big wins get big chips, so a pile seldom reaches the line by bad luck */
function newChip(s: Stack) {
  const open = s.columns.filter(column => !column.locked);
  const left = open.map(column => goal(column) - columnTotal(column)).filter(canFinish);
  if (!left.length) return CHIPS[s.rnd(CHIPS.length)];
  const need = left[s.rnd(left.length)];
  const fits = CHIPS.filter(chip => chip <= need && canFinish(need - chip));
  const big = fits.filter(chip => chip * 5 >= need);
  const from = big.length ? big : fits.slice(-1);
  return from[s.rnd(from.length)];
}

function newPiece(s: Stack): Piece {
  s.ids++;
  if (s.kind === 'rl') return { id: s.ids, chip: newChip(s) };
  if (!s.shoe.length) s.shoe = shoeOf(8, s.rnd);
  return { id: s.ids, card: s.shoe.pop() };
}

/* the first of `next` is the one that falls, and the two after it are shown */
export function stackNew(kind: Kind, rnd: (n: number) => number): Stack {
  const s: Stack = { kind, columns: [], next: [], cleared: 0, row: 0, over: false, shoe: [], ids: 0, rnd };
  while (s.columns.length < COLUMNS) s.columns.push(newColumn(s));
  while (s.next.length < 3) s.next.push(newPiece(s));
  return s;
}

/* seconds a piece takes to fall. Only finishing columns makes it faster, and a locked one slows it down again */
export function fallTime(s: Stack) {
  return Math.max(2, 7 * 0.94 ** s.row);
}

/* what the column just finished is worth: more for each one in a row, up to six */
export function rowPoints(s: Stack) {
  return 100 + 20 * Math.min(s.row - 1, 5);
}

function land(s: Stack, column: Column): Dropped {
  const total = columnTotal(column);
  if (total === goal(column)) {
    s.row++;
    s.cleared++;
    return 'cleared';
  }
  if (total < goal(column) && column.pieces.length <= ROOM[s.kind]) return 'placed';
  column.locked = true;
  s.row = 0;
  s.over = s.columns.every(each => each.locked);
  return 'locked';
}

/* the falling piece lands in this column. A finished one is cleared at once, so the caller keeps what it wants to draw */
export function stackDrop(s: Stack, at: number): Dropped {
  const column = s.columns[at];
  if (s.over || column.locked) return 'refused';
  column.pieces.push(s.next.shift() as Piece);
  const what = land(s, column);
  if (what === 'cleared') s.columns[at] = newColumn(s);
  s.next.push(newPiece(s));
  return what;
}

/* the nearest open column to `at`, looking first the way the player is going */
export function openColumn(s: Stack, at: number, way = 1) {
  for (let far = 0; far < COLUMNS; far++) {
    for (const to of [at + far * way, at - far * way]) {
      if (s.columns[to] && !s.columns[to].locked) return to;
    }
  }
  return -1;
}
