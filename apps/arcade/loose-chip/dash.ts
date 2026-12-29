/* Loose Chip without its looks: what is ahead of the chip, what a tap does and when it is over. Distances are in pixels at the size it is drawn, times in
   seconds. A move is H to jump, S to roll under, D to jump twice and P to jump the fork. In roulette H says yes and S says no */
import type { TableCard } from '@casino/state';
import type { Ask } from '../ask.ts';
import type { Run } from '../run.svelte.ts';

export type Move = 'H' | 'S' | 'D' | 'P';

/* still: with Animations off, waiting for the player */
export type Phase = 'ask' | 'right' | 'loop' | 'twin' | 'spill' | 'trip' | 'fall' | 'still';
export type Told = 'jump' | 'double' | 'roll' | 'right' | 'wrong' | 'coin' | 'loop' | 'ask' | 'past';

/* a coin knocked loose. It flies ahead and is back at the chip after `back` seconds, too high to reach without a jump */
export interface Loose {
  back: number;
  high: number;
  worth: number;
  got: boolean;
}

export const SPEED = 270;
export const JUMP = 150; // how high a jump goes, which is where the card hangs
const UP = 0.34; // how long it takes to get there
const GRAVITY = (2 * JUMP) / UP ** 2;
export const LIFT = GRAVITY * UP;
/* how long a question gives: at first, at the fastest, and how it shrinks with each right answer */
export const SLOWEST = 3.6;
export const FASTEST = 1.7;
const QUICKER = 0.97;
const EASIER = 1.2;
/* with a pair the card comes this long after the fork, as a part of the question's time */
const AFTER_FORK = 0.7;
const DASH = 5200;
/* the parts of a loop in which the chip reaches the wheel, and leaves it */
export const RING_IN = 0.3;
export const RING_OUT = 0.8;
const REACH = 34;
export const SPILL = 4;
const MOST_LOOSE = 10;
const LOOP_EVERY = 5;
export const RING = 160; // how big the wheel is that it loops, from the middle
const LASTS: Partial<Record<Phase, number>> = { right: 0.45, loop: 2, twin: 1.5, spill: SPILL, trip: 1.1, fall: 1.2 };

export class Dash {
  phase: Phase = 'ask';
  t = 0; // since the phase began
  gone = 0; // how far the chip has run
  high = 0; // of the chip, off the ground
  climb = 0;
  spin = 0;
  hops = 0;
  low = false; // rolling under
  q: Ask;
  moves: string[] = [];
  fork: number | null = null; // how far ahead it is
  forkAt = -9999; // where the fork, and the wheel of the last loop, stand on the track
  ringAt = -9999;
  sight = 460; // how far ahead the player can see, set by the screen
  card = 0;
  loose: Loose[] = [];
  right = 0;
  row = 0;
  gives = SLOWEST;
  /* how the last question went. cards: the hand with the card it was dealt */
  last: { q: Ask; move: Move; ok: boolean; cards: TableCard[] | null } | null = null;
  #onward: Ask | null = null; // the same hand, after a right hit
  #windUp = 0; // until a jump leaves the ground
  #due: number | null = null; // until the chip meets what it jumped or rolled at

  /* with Animations off nothing moves: the player picks a move instead of making it */
  readonly still: boolean;
  readonly #run: Run;
  readonly #tell: (what: Told) => void;
  /* how long the loop and the split take: 1, or less with Animations on Fast */
  readonly #pace: number;

  constructor(run: Run, tell: (what: Told) => void, pace: number) {
    this.#run = run;
    this.still = run.calm;
    this.#tell = tell;
    this.#pace = pace;
    this.q = this.#fresh();
    this.#lay();
  }

  #fresh() {
    return this.#run.ask({ yesno: this.#run.g === 'rl' });
  }

  /* puts the question on the track */
  #lay() {
    const far = SPEED * this.gives;
    this.phase = 'ask';
    this.t = 0;
    this.hops = 0;
    this.low = false;
    this.#due = null;
    this.#windUp = 0;
    this.loose = [];
    this.moves = this.q.g === 'bj' ? this.q.moves : ['H', 'S'];
    const pair = this.moves.includes('P');
    this.fork = pair ? far : null;
    if (pair) this.forkAt = this.gone + far;
    this.card = pair ? far + far * AFTER_FORK : far;
    this.#tell('ask');
  }

  #nextAsk() {
    this.q = this.#onward || this.#fresh();
    this.#onward = null;
    this.#lay();
  }

  #ahead() {
    return this.fork ?? this.card;
  }

  /* the chip gets there soon after the player decides, however far it was: quick answers make a quick run, and a late tap still counts */
  #hurry(least: number) {
    this.#due = least + Math.max(0, this.#ahead()) / DASH;
    return this.#due;
  }

  tap() {
    if (this.phase === 'spill') {
      if (this.hops < 2 && this.t > 0.3) this.#leap();
      return;
    }
    if (this.phase !== 'ask' || this.low) return;
    if (!this.hops) {
      this.hops = 1;
      this.#windUp = this.#hurry(UP) - UP;
      if (this.#windUp <= 0) this.#lift('jump');
      return;
    }
    if (this.hops === 1 && this.fork === null && this.moves.includes('D')) {
      this.hops = 2;
      this.#windUp = 0;
      this.#due = Math.max(this.#due ?? 0, 0.2);
      this.#lift('double');
    }
  }

  duck() {
    if (this.phase !== 'ask' || this.hops || this.low) return;
    this.low = true;
    this.#hurry(0.25);
    this.#tell('roll');
  }

  #leap() {
    this.hops++;
    this.#lift(this.hops === 2 ? 'double' : 'jump');
  }

  #lift(how: 'jump' | 'double') {
    this.climb = LIFT;
    this.#tell(how);
  }

  /* with Animations off: the move picked, then the next question */
  pick(move: Move) {
    if (this.still && this.phase === 'ask' && this.moves.includes(move)) this.#settle(move);
  }

  goOn() {
    if (this.phase === 'still') this.#nextAsk();
  }

  #settle(move: Move) {
    const { q } = this;
    const yes = move === 'H' ? 'yes' : 'no';
    const { ok } = this.#run.answer(q, q.g === 'rl' ? yes : move);
    this.last = { q, move, ok, cards: this.#dealt(q, move, ok) };
    this.t = 0;
    this.#due = null;
    this.#tell(ok ? 'right' : 'wrong');
    if (ok) this.#won(move);
    else this.#lost();
  }

  /* a right hit or double turns a card over, and a hit hand goes on */
  #dealt(q: Ask, move: Move, ok: boolean) {
    if (!ok || q.g === 'rl' || (move !== 'H' && move !== 'D')) return null;
    const on = this.#run.hit(q);
    if (move === 'H') this.#onward = on.ask;
    return on.cards;
  }

  #won(move: Move) {
    this.right++;
    this.row++;
    this.#run.points(100 + 10 * Math.min(this.row, 10));
    this.gives = Math.max(FASTEST, this.gives * QUICKER);
    const loops = this.row % LOOP_EVERY === 0;
    if (loops) this.#run.points(200);
    if (this.still) {
      this.phase = 'still';
      return;
    }
    this.phase = 'right';
    if (move === 'P') this.phase = 'twin';
    else if (loops) {
      this.phase = 'loop';
      this.ringAt = this.gone + this.sight + RING;
      this.#tell('loop');
    }
  }

  /* a mistake shakes every coin loose. With none to lose the run is over, though never before the first right answer */
  #lost() {
    const had = this.#run.spill();
    this.row = 0;
    this.gives = Math.min(SLOWEST, this.gives * EASIER);
    this.hops = 0;
    this.low = false;
    if (!had && this.right) {
      this.phase = 'fall';
      this.#run.over();
      return;
    }
    if (this.still) {
      this.#run.regain(Math.floor(had / 2)); // nothing to catch, so half of them stay
      this.phase = 'still';
      return;
    }
    this.phase = had ? 'spill' : 'trip';
    if (had) this.#scatter(had);
  }

  #scatter(had: number) {
    const quarters = Math.round(had * 4);
    const n = Math.min(MOST_LOOSE, quarters);
    for (let i = 0; i < n; i++) {
      const share = Math.floor(((i + 1) * quarters) / n) - Math.floor((i * quarters) / n);
      const back = 1 + ((SPILL - 1.3) * (i + this.#run.rnd(60) / 100)) / n;
      this.loose.push({ back, high: 90 + this.#run.rnd(110), worth: share / 4, got: false });
    }
  }

  #grab() {
    for (const c of this.loose) {
      if (c.got) continue;
      const at = looseAt(c, this.t);
      if (this.t < 0.6 || Math.hypot(at.x, at.y - this.high) > REACH) continue;
      c.got = true;
      this.#run.regain(c.worth);
      this.#tell('coin');
    }
  }

  #fly(dt: number) {
    if (this.#windUp > 0) {
      this.#windUp -= dt;
      if (this.#windUp <= 0) this.#lift('jump');
    }
    if (!this.climb && !this.high) return;
    this.high += this.climb * dt - (GRAVITY * dt * dt) / 2;
    this.climb -= GRAVITY * dt;
    if (this.high > 0) return;
    this.high = 0;
    this.climb = 0;
    if (this.phase === 'spill') this.hops = 0;
  }

  /* it dashes to the wheel, goes once round it, and runs on */
  #toRing(dt: number) {
    const left = RING_IN * (LASTS.loop as number) * this.#pace - this.t;
    const gap = this.ringAt - this.gone;
    if (left > dt) return (gap * dt) / left;
    return this.part() < RING_OUT ? gap : SPEED * dt;
  }

  #forward(dt: number) {
    const due = this.#due;
    let step = this.phase === 'loop' ? this.#toRing(dt) : SPEED * dt;
    if (due !== null) step = due > dt ? (Math.max(0, this.#ahead()) * dt) / due : Math.max(0, this.#ahead());
    if (this.phase === 'trip' || this.phase === 'fall') step *= Math.max(0, 1 - this.t);
    this.gone += step;
    this.spin += step / 38;
    this.card -= step;
    if (this.fork !== null) this.fork -= step;
    if (due !== null) this.#due = due - dt;
  }

  /* the chip has reached the fork or the card */
  #meet() {
    if (this.fork !== null) {
      if (this.hops) {
        this.#settle('P');
        return;
      }
      this.fork = null;
      this.#due = null;
      this.low = false;
      this.#tell('past');
      return;
    }
    if (this.hops === 2) this.#settle('D');
    else this.#settle(this.hops ? 'H' : 'S');
  }

  step(dt: number) {
    if (this.still || this.phase === 'still') return;
    this.t += dt;
    this.#fly(dt);
    this.#forward(dt);
    if (this.phase === 'ask') {
      if (this.#due === null ? this.#ahead() <= 0 : this.#due <= 0) this.#meet();
      return;
    }
    if (this.phase === 'spill') this.#grab();
    const lasts = LASTS[this.phase] as number;
    const quick = this.phase === 'loop' || this.phase === 'twin' ? this.#pace : 1;
    if (this.t < lasts * quick) return;
    if (this.phase !== 'fall') this.#nextAsk();
  }

  /* how far through the loop or the split it is, 0 to 1 */
  part() {
    return Math.min(1, this.t / ((LASTS[this.phase] ?? 1) * this.#pace));
  }
}

/* where a loose coin is, from the chip's place on the ground: out ahead, then back in three bounces */
export function looseAt(c: Loose, t: number) {
  const far = t / c.back;
  const x = far < 1 ? 560 * far * (1 - far) : -SPEED * (t - c.back);
  const bounce = Math.abs(Math.cos(Math.PI * 3 * far));
  return { x, y: 20 + (c.high - 20) * bounce };
}
