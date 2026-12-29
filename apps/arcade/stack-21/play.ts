/* A run of Stack 21 as it is played: where the falling piece is, what the player does with it, and what the panel says. */
import { info } from '@casino/rules';
import { gbp, haptic, pace, sfx } from '@casino/state';
import { cardsOf, columnTotal, fallTime, openColumn, ROOM, rowPoints, stackDrop, stackNew, winAmount, type Column, type Piece, type Stack } from './stack.ts';
import { height, top, type Look } from './look.ts';
import type { Run } from '../run.svelte.ts';

const SAID = 2.6; // seconds the panel talks about what just happened
const GONE = 450; // ms a finished column stays to be seen

export class Play {
  run: Run;
  s: Stack;
  look: Look | null = null;
  /* the column the piece is over, and how far down its middle is */
  at = 2;
  y = 0;
  /* a column just finished, for as long as it is still shown */
  gone: { at: number; pieces: Piece[]; left: number } | null = null;
  said: { title: string; text: string; ok: boolean; left: number } | null = null;

  constructor(run: Run) {
    this.run = run;
    this.s = stackNew(run.g, run.rnd);
  }

  /* the box has a new size: the piece keeps its place on the way down */
  resize(look: Look) {
    const was = this.look;
    this.y = was ? top(look) + ((this.y - top(was)) / (was.floor - top(was))) * (look.floor - top(look)) : top(look);
    this.look = look;
  }

  /* where the piece comes to rest in this column */
  rest(at: number) {
    return height(this.look as Look, this.s.columns[at].pieces.length);
  }

  /* A piece can't pass through a locked column, or a pile that is higher than it is */
  canEnter(at: number) {
    const column = this.s.columns[at];
    return !!column && !column.locked && this.y <= this.rest(at);
  }

  /* to the column under the finger */
  moveTo(at: number) {
    if (at === this.at || !this.canEnter(at)) return false;
    this.at = at;
    return true;
  }

  /* one step with the arrow keys, over any column it can't enter */
  step(way: number) {
    for (let at = this.at + way; this.s.columns[at]; at += way) {
      if (this.moveTo(at)) return true;
    }
    return false;
  }

  /* time passes. True when something changed that has to be drawn again */
  tick(dt: number) {
    let changed = false;
    if (this.gone && (this.gone.left -= dt) <= 0) {
      this.gone = null;
      changed = true;
    }
    if (this.said && (this.said.left -= dt) <= 0) {
      this.said = null;
      changed = true;
    }
    if (this.run.calm || !this.look || this.s.over) return changed;
    this.y += ((this.look.floor - top(this.look)) / fallTime(this.s)) * dt;
    if (this.y < this.rest(this.at)) return changed;
    this.drop();
    return true;
  }

  /* the piece lands in the column it is over */
  drop() {
    if (this.s.over || !this.look) return;
    const at = this.at;
    const was = this.s.columns[at];
    this.said = null;
    const what = stackDrop(this.s, at);
    if (what === 'cleared') {
      if (!this.run.calm) this.gone = { at, pieces: was.pieces, left: pace(GONE) / 1000 };
      this.run.points(rowPoints(this.s));
      this.run.credit(true);
      this.say(true, was);
    } else if (what === 'placed') {
      haptic('tick');
      sfx(this.run.g === 'bj' ? 'deal' : 'chip');
    } else if (what === 'locked') {
      this.lost(was);
      this.say(false, was);
    }
    if (this.s.over) {
      this.run.over();
      return;
    }
    this.at = openColumn(this.s, at);
    this.y = top(this.look);
  }

  /* A win built too high is a payout to look at again, so it goes to Mistakes. A column over 21 is no question of the coach's */
  lost(column: Column) {
    const { win } = column;
    if (win && columnTotal(column) > winAmount(win)) this.run.credit(false, `A${win.name.slice(1)} payout`, winSays(column));
    else this.run.credit(false);
  }

  say(ok: boolean, column: Column) {
    this.said = { ok, left: SAID, ...(ok ? this.praise(column) : this.why(column)) };
  }

  praise(column: Column) {
    const title = this.s.row > 1 ? `${this.s.row} in a row` : 'Exactly right';
    if (!column.win) return { title, text: `${column.pieces.length} cards, 21` };
    return { title, text: winSays(column) };
  }

  why(column: Column) {
    const total = columnTotal(column);
    if (column.win) {
      const paid = winAmount(column.win);
      if (total > paid) return { title: `${gbp(total)} is ${gbp(total - paid)} too much`, text: winSays(column) };
    } else if (total > 21) return { title: `${total} is over 21`, text: 'That column is locked' };
    return { title: 'That pile is too high', text: `${ROOM[this.s.kind]} is the most a column holds` };
  }

  /* the two lines beside what comes next */
  panel() {
    if (this.said) return this.said;
    const column = this.s.columns[this.at];
    if (column.win) return { title: 'Build each win to the pound', text: winSays(column), ok: true };
    return { title: 'Make exactly 21', text: 'Over 21 and the column locks', ok: true };
  }
}

/* the sum the column teaches */
function winSays({ win }: Column) {
  return win ? `${gbp(win.stake)} on ${win.name} is ${gbp(winAmount(win))}` : '';
}

/* what is written under a column. An ace that can still be either shows both totals, as at the table */
export function foot(column: Column) {
  if (column.win) return { big: gbp(columnTotal(column)), small: `of ${gbp(winAmount(column.win))}` };
  const { h, t, soft } = info(cardsOf(column));
  return { big: soft && t < 21 ? `${h}/${t}` : String(t), small: '' };
}
