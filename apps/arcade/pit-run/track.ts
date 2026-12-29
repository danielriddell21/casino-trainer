/* Pit Run without its looks: the gates coming, the lane the player is in, and what a right or a wrong one does. Distances are in depths: 0 is the player */
import type { Ask } from '../ask.ts';
import type { Run } from '../run.svelte.ts';

export const FAR = 9; // where a gate comes into sight
const SLOW = 6.5; // seconds for the first gate to arrive
const QUICK = 2.9; // and never less than this
export const SAFE = 3; // right in a row before the boss gives up

export interface Gate {
  z: number;
  q: Ask;
  /* the lane the player took it in, once it is passed */
  took?: number;
}
interface Coin {
  z: number;
  lane: number;
}

/* safe: the boss has given up */
export type Moment = 'ask' | 'right' | 'wrong' | 'coin' | 'safe';

export class Track {
  lane = 1; // 0, 1 or 2
  x = 1; // where the player is between them
  gone = 0; // how far he has run
  gates: Gate[] = [];
  coins: Coin[] = [];
  time = SLOW; // seconds a gate takes
  tripping = 0; // seconds left on the floor
  chased = 0; // right answers to go until the boss gives up
  caught = false;
  readonly #run: Run;
  /* what the game shows and plays at each moment */
  readonly #tell: (what: Moment) => void;

  constructor(run: Run, tell: (what: Moment) => void) {
    this.#run = run;
    this.#tell = tell;
    this.#next();
  }
  /* the gate being asked about: the first that isn't passed */
  get now() {
    return this.gates.find(g => g.took === undefined);
  }
  go(lane: number) {
    if (!this.caught) this.lane = Math.max(0, Math.min(2, lane));
  }

  #next() {
    this.gates.push({ z: FAR, q: this.#run.ask({ n: 3 }) });
    /* a row of coins on the way there, in a lane that says nothing about the answer */
    const lane = this.#run.rnd(3);
    for (let i = 0; i < 4; i++) this.coins.push({ z: 2.6 + i * 0.8, lane });
    this.#tell('ask');
  }

  step(dt: number) {
    /* a lane can be picked from the floor, and he goes there once he is up */
    if (this.tripping <= 0) this.x += (this.lane - this.x) * Math.min(1, dt * 14);
    if (this.caught) return;
    this.tripping -= dt;
    const on = (FAR / this.time) * (this.tripping > 0 ? 0.12 : 1) * dt;
    this.gone += on;
    [...this.gates, ...this.coins].forEach(o => { o.z -= on; });
    this.coins = this.coins.filter(c => {
      if (c.z > 0.1) return true;
      if (c.z > -0.4 && Math.abs(c.lane - this.x) < 0.5) {
        this.#run.points(10);
        this.#tell('coin');
        return false;
      }
      return c.z > -0.4;
    });
    const gate = this.now;
    if (gate && gate.z <= 0) this.#pass(gate);
    this.gates = this.gates.filter(g => g.z > -0.7);
  }

  #pass(gate: Gate) {
    gate.took = this.lane;
    const { ok } = this.#run.answer(gate.q, gate.q.answers[this.lane].v);
    if (ok) {
      this.#run.points(100);
      this.time = Math.max(QUICK, this.time * 0.955);
      if (this.chased && !--this.chased) this.#tell('safe');
      else this.#tell('right');
    } else {
      this.time = Math.min(SLOW, this.time * 1.18);
      this.caught = this.chased > 0;
      this.chased = SAFE;
      this.tripping = 1.8;
      this.#tell('wrong');
      if (this.caught) {
        this.#run.over();
        return;
      }
    }
    this.#next();
  }
}
