/* Cut the Deck on the page: the finger's trail, the halves that fly apart, and what the coach says. What is right is decided in cut.ts and by the room. */
import { app, parts, Screen } from '@casino/state';
import type { Ask } from '../ask.ts';
import type { Run } from '../run.svelte.ts';
import { cutDrift, cutKey, cutOver, cutSay, cutSize, cutStart, cutStep, cutSwipe, cutThrough, type CutAnswer, type CutRun, type Flyer } from './cut.ts';

interface Point {
  x: number;
  y: number;
}

/* a flyer cut in two. angle: the way the blade went. age: seconds since */
interface Halves {
  flyer: Flyer;
  angle: number;
  many: number;
  ok: boolean;
  age: number;
}

/* seconds the halves and the blade stay */
const HALVES = 0.7;
const BLADE = 0.16;

/* a bet's name at the start of a line: The 2nd 12, Red, Column 1 */
export function cutName(bet: string) {
  const name = parts.roulette.bName(bet);
  return bet.startsWith('d') ? `The ${name}` : name;
}

export class CutPlay {
  readonly run: Run;
  readonly cut: CutRun;
  readonly screen = new Screen();
  halves: Halves[] = [];
  said: { ok: boolean; text: string } | null = null;
  #trail: (Point & { age: number })[] = [];
  #last: Point | null = null;
  readonly #asked = new Map<number, Ask>();

  constructor(run: Run, w: number, h: number) {
    this.run = run;
    this.cut = cutStart({ g: run.g, w, h, still: run.calm, rules: app.RULES, rnd: run.rnd, card: worth => run.card(worth) });
    this.#ask();
  }

  /* a hand is a question of the room's from the moment it goes up */
  #ask() {
    const { up } = this.cut.ask;
    this.cut.air.forEach(f => {
      if (f.cards && up && !this.#asked.has(f.id)) this.#asked.set(f.id, this.run.ask({ cards: f.cards, up }));
    });
  }

  /* tells the room, and gives back the right answer in a few words */
  #tell({ flyer, ask, cut, ok }: CutAnswer) {
    const q = this.#asked.get(flyer.id);
    if (q) {
      this.#asked.delete(flyer.id);
      this.run.answer(q, cut ? 'H' : 'S');
      return q.short;
    }
    const bet = ask.bet as string;
    const text = `${cutName(bet)} ${flyer.slice ? 'covers' : 'doesn’t cover'} ${flyer.n}`;
    this.run.credit(ok, ok ? '' : cutKey(bet), ok ? '' : text);
    return text;
  }

  #count(answers: CutAnswer[], angle = 0) {
    answers.forEach(a => {
      const text = this.#tell(a);
      if (a.points) this.run.points(a.points);
      if (a.cut && !this.run.calm) this.halves.push({ flyer: { ...a.flyer }, angle, many: a.many, ok: a.ok, age: 0 });
      if (!a.ok || this.run.calm) this.said = { ok: a.ok, text };
    });
    this.#ask();
    this.screen.redraw();
    if (cutOver(this.cut)) this.run.over();
  }

  /* every frame, while the game isn't paused */
  step(seconds: number) {
    const { asked } = this.cut;
    const before = this.cut.air;
    if (this.run.ended) cutDrift(this.cut, seconds);
    const fell = this.run.ended ? [] : cutStep(this.cut, seconds);
    this.#trail.forEach(p => { p.age += seconds; });
    this.#trail = this.#trail.filter(p => p.age < BLADE);
    const halves = this.halves.length;
    this.halves.forEach(x => { x.age += seconds; });
    this.halves = this.halves.filter(x => x.age < HALVES);
    if (this.cut.asked !== asked) this.said = null;
    if (fell.length) this.#count(fell);
    else if (this.cut.air !== before || this.halves.length !== halves || this.cut.asked !== asked) {
      this.#ask();
      this.screen.redraw();
    }
  }

  size(w: number, h: number) {
    if (w && h && (w !== this.cut.w || h !== this.cut.h)) {
      cutSize(this.cut, w, h);
      this.screen.redraw();
    }
  }

  say(slice: boolean) {
    if (this.run.paused || this.run.ended) return;
    this.#count(cutSay(this.cut, slice));
  }

  down(at: Point) {
    if (this.run.paused || this.run.ended) return;
    this.#last = at;
    this.#trail = [{ ...at, age: 0 }];
    cutSwipe(this.cut);
  }

  /* `path` is where the finger has been since the last time */
  move(path: Point[]) {
    if (this.run.paused || this.run.ended) this.up();
    path.forEach(at => {
      const from = this.#last;
      /* a finger that only trembles is no swipe */
      if (!from || Math.hypot(at.x - from.x, at.y - from.y) < 6) return;
      this.#last = at;
      this.#trail.push({ ...at, age: 0 });
      const cut = cutThrough(this.cut, from, at);
      if (!cut.length) return;
      this.#count(cut, (Math.atan2(at.y - from.y, at.x - from.x) * 180) / Math.PI);
      /* with Animations off one swipe answers one */
      if (this.run.calm) this.up();
    });
  }

  up() {
    this.#last = null;
  }

  /* the blade: thin where the swipe began, wide at the finger */
  blade() {
    const t = this.#trail;
    if (t.length < 2 || this.run.calm) return '';
    const sides = t.map((p, i) => {
      const a = t[Math.max(0, i - 1)];
      const b = t[Math.min(t.length - 1, i + 1)];
      const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const wide = i === t.length - 1 ? 0 : (i / t.length) * 7;
      return { x: p.x, y: p.y, dx: (-(b.y - a.y) / long) * wide, dy: ((b.x - a.x) / long) * wide };
    });
    const one = sides.map(s => `${(s.x + s.dx).toFixed(1)} ${(s.y + s.dy).toFixed(1)}`);
    const two = sides.map(s => `${(s.x - s.dx).toFixed(1)} ${(s.y - s.dy).toFixed(1)}`).reverse();
    return `M${[...one, ...two].join(' L')}Z`;
  }
}
