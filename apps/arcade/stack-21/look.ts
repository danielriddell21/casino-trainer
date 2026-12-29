/* Where everything goes in Stack 21, for a box of any size: the well is drawn at its real size, so nothing is ever stretched. */
import { COLUMNS, ROOM, type Kind } from './stack.ts';

const FOOT = 46; // the totals under the columns
const GAP = 3;

export interface Look {
  w: number;
  h: number;
  /* one column's width, and where the line and the floor are */
  col: number;
  line: number;
  floor: number;
  /* a piece's height, and how far up the next one lies */
  size: number;
  step: number;
}

export function lookFor(kind: Kind, w: number, h: number): Look {
  const foot = h < 380 ? 36 : FOOT;
  const col = w / COLUMNS;
  const floor = h - foot;
  const most = col * (kind === 'bj' ? 0.94 : 0.68);
  /* the piece waits above the line, so that much is kept clear at the top */
  const line = Math.min(most * 0.8 + 6, h * 0.17);
  const room = floor - line - GAP;
  /* On a low screen they lie over each other: a card keeps its corner in sight, so it may be covered more than a chip */
  const size = Math.min(most, kind === 'bj' ? room * 0.3 : (room / ROOM.rl) * 1.5);
  const step = Math.min(kind === 'bj' ? size + GAP : size * 0.92, (room - size) / (ROOM[kind] - 1));
  return { w, h, col, line, floor, size, step };
}

export function middle(look: Look, at: number) {
  return look.col * (at + 0.5);
}

/* the middle of the piece that has `under` others below it */
export function height(look: Look, under: number) {
  return look.floor - GAP - look.size / 2 - look.step * under;
}

/* where a piece starts to fall */
export function top(look: Look) {
  return look.size / 2 + 2;
}

export function columnAt(look: Look, x: number) {
  return Math.max(0, Math.min(COLUMNS - 1, Math.floor(x / look.col)));
}
