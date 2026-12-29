/* One go on a machine: the score, what it earns, and everything a game may ask for. Games never save, pay or roll dice themselves */
import { rv } from '@casino/rules';
import { haptic, motionOff, parts, rnd, sfx, type TableCard } from '@casino/state';
import { type Ask, askOf, card, type Dice, hitOn, moveOf, type Wants } from './ask.ts';
import { clock, ears, type Turn } from './input.ts';

export class Run {
  readonly id: string;
  readonly g: 'bj' | 'rl';
  /* Animations is off: nothing moves by itself, and the player answers one question at a time */
  readonly calm = motionOff();
  /* every bit of luck in the game. Friends who race get the same dice */
  readonly rnd: Dice;
  score = $state(0);
  coins = $state(0); // money, paid into the pot when the run ends
  right = $state(0);
  paused = $state(false); // the room sets it, while a popup is open
  ended = $state(false);
  last: Ask | null = null; // the question asked last
  /* what was got wrong, in the coach's words, for the card at the end */
  readonly missed: string[] = [];
  #spilt = 0;
  readonly #asked: string[] = [];
  readonly #over: (run: Run) => void;

  constructor(id: string, g: 'bj' | 'rl', over: (run: Run) => void, dice: Dice = rnd) {
    this.id = id;
    this.g = g;
    this.#over = over;
    this.rnd = dice;
  }

  ask(want: Wants = {}) {
    this.last = askOf(this.g, this.rnd, want, this.#asked);
    return this.last;
  }
  /* the same hand with another card, once it was hit */
  hit(q: Ask) {
    return hitOn(this.rnd, q);
  }
  /* any card, or one worth this much, an ace being 1 */
  card(worth?: number) {
    return card(this.rnd, worth);
  }

  /* counts, pays and sounds like an answer in Practice. Questions can be answered in any order, once each */
  answer(q: Ask, pick: string) {
    const ok = !!q.answers.find(a => a.v === pick)?.right;
    if (q.done || this.ended) return { ok, why: q.why };
    q.done = true;
    const fixed = q.g === 'bj'
      ? parts.practice.tallyHand(q.cards.map(c => rv(c.r)), rv((q.up as TableCard).r), moveOf(q, pick, ok), q.worth, q.right, ok)
      : parts.practice.tallyQuiz(q.cat, q.key, ok);
    this.#scored(ok, fixed, ok ? '' : q.short);
    return { ok, why: q.why };
  }
  /* something right or wrong that wasn't a question. key: the roulette question it belongs with, so a wrong one reaches Mistakes. missed: what the card at the
     end says about it */
  credit(ok: boolean, key = '', missed = '') {
    if (this.ended) return;
    this.#scored(ok, !!key && parts.practice.tallyQuiz(parts.practice.qCat(key), key, ok), missed);
  }
  #scored(ok: boolean, fixed: boolean, missed: string) {
    haptic(ok ? 'good' : 'bad');
    sfx(ok ? 'good' : 'bad');
    if (ok) this.right++;
    if (missed && !this.missed.includes(missed)) this.missed.push(missed);
    this.#hold(this.coins + parts.practice.arcadeScored(ok, fixed));
  }
  #hold(coins: number) {
    this.coins = coins;
    parts.practice.arcadeOwe(coins);
  }

  points(n: number) {
    if (!this.ended) this.score += n;
  }
  /* drops this run's coins and says how much that was. regain() gives back what is caught, never more than was dropped */
  spill() {
    this.#spilt = this.coins;
    this.#hold(0);
    return this.#spilt;
  }
  regain(amount: number) {
    const back = this.ended ? 0 : Math.min(amount, this.#spilt);
    this.#spilt -= back;
    this.#hold(this.coins + back);
    return back;
  }

  /* each gives back what stops it, so both can be returned from an $effect */
  loop(step: (dt: number) => void) {
    return clock(() => !this.paused, step);
  }
  swipes(box: HTMLElement, turn: (way: Turn) => void, tap?: (x: number, y: number) => void) {
    return ears(box, () => !this.paused && !this.ended, turn, tap);
  }

  /* the run is finished. The game may go on moving for a moment, until the card with the score comes */
  over() {
    if (this.ended) return;
    this.ended = true;
    this.#over(this);
  }
}
