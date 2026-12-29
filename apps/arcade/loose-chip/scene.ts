/* Where everything in Loose Chip is drawn, worked out from the run. The world is laid out at one size and scaled to fit the box, upright or sideways */
import { looseAt, JUMP, RING, RING_IN, RING_OUT, type Ask, type Run } from './run.ts';

export const CHIP = 38; // the chip, from the middle to its edge
export const RAMP = 560; // how long the upper track of a split is
const DECK = 82; // and how high
const SLOPE = 170;

export interface Size {
  w: number;
  h: number;
}

/* the world's scale and its fixed places. Sideways the question sits at the side, so the chip runs clear of it */
export function stage({ w, h }: Size) {
  const wide = w > h;
  const ground = h * (wide ? 0.74 : 0.75);
  const scale = Math.max(0.4, Math.min((ground - (wide ? 0 : 100)) / 330, wide ? 1.8 : w / 393));
  return { scale, wide, width: w / scale, height: h / scale, ground: ground / scale, chip: wide ? Math.max(96, (w * 0.4) / scale) : 88 };
}

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/* the height of the upper track, this far past the fork */
export function deck(past: number) {
  return DECK * smooth(past / SLOPE) * smooth((RAMP - past) / SLOPE);
}

/* the upper track's outline, for the drawing */
export function deckLine() {
  const at = (x: number) => `${x} ${(100 - deck(x)).toFixed(1)}`;
  return `M${Array.from({ length: RAMP / 20 + 1 }, (_, i) => at(i * 20)).join('L')}`;
}

/* the chip goes once round inside the wheel */
function inRing(part: number) {
  const turn = 2 * Math.PI * smooth((part - RING_IN) / (RING_OUT - RING_IN));
  const reach = RING - 28 - CHIP;
  return { x: Math.sin(turn) * reach, high: (1 - Math.cos(turn)) * reach, turn };
}

function chipNow(run: Run<Ask>) {
  const rolls = (run.spin * 180) / Math.PI;
  if (run.phase === 'loop') {
    const at = inRing(run.part());
    return { x: at.x, high: at.high, turn: rolls - (at.turn * 180) / Math.PI, pose: 'roll' };
  }
  if (run.phase === 'fall' || run.phase === 'trip' || (run.phase === 'spill' && run.t < 0.6)) {
    const up = Math.abs(Math.sin(Math.min(1, run.t / 0.6) * Math.PI)) * 70;
    return { x: 0, high: Math.max(run.high, up), turn: -20 - 60 * Math.min(1, run.t), pose: 'trip' };
  }
  if (run.high > 4) {
    const flip = run.hops === 2 ? Math.min(360, run.t * 900) : 0;
    return { x: 0, high: run.high, turn: 12 + flip, pose: 'jump' };
  }
  return { x: 0, high: 0, turn: rolls, pose: 'roll' };
}

/* the hills, bushes and carpet repeat, so each only slides as far as one of its tiles */
function slide(gone: number, share: number, tile: number) {
  return -((gone * share) % tile);
}

export function sceneNow(run: Run<Ask>, size: Size) {
  const s = stage(size);
  const chip = chipNow(run);
  const twin = run.phase === 'twin';
  const past = run.gone - run.forkAt;
  const asking = run.phase === 'ask';
  const fork = s.chip - past;
  const ring = s.chip + run.ringAt - run.gone;
  return {
    ...s,
    hills: slide(run.gone, 0.2, 640),
    bushes: slide(run.gone, 0.5, 150),
    floor: slide(run.gone, 1, 44),
    chip: { ...chip, x: s.chip + chip.x, y: s.ground - CHIP - chip.high },
    /* after a split, the other half on the upper track */
    twin: twin ? { x: s.chip + 40 * smooth(run.part() * 3), y: s.ground - CHIP - Math.max(deck(past + 40), run.high) } : null,
    rush: asking ? run.hops > 0 || run.low : twin,
    card: asking ? { x: s.chip + run.card, y: s.ground - CHIP - JUMP } : null,
    under: asking ? s.chip + run.card : null,
    /* a fork the chip rolled past fades, or it would hang over the card */
    fork: fork < s.width && fork > -RAMP ? { x: fork, fades: !twin && run.fork === null } : null,
    ring: ring < s.width + RING && ring > -RING ? ring : null,
    loose: run.phase === 'spill' ? run.loose.filter(c => !c.got).map(c => looseSpot(c, run.t, s)) : [],
  };
}

function looseSpot(c: Parameters<typeof looseAt>[0], t: number, s: ReturnType<typeof stage>) {
  const at = looseAt(c, t);
  return { x: s.chip + at.x, y: s.ground - CHIP - at.y };
}

/* how far ahead the player sees */
export function sightOf(size: Size) {
  const s = stage(size);
  return s.width - s.chip;
}
