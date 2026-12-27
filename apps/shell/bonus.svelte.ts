/* The bonus that is open in the popup: how far it has got, and what it pays. Scratch panels, the gold chip, both wheels, the envelope and the slot all take the
   same turns:
   ready, then busy or skip (a tap hurries it) while it moves, then done. */
import { flushSync } from 'svelte';

export const bonus = $state({
  step: 'ready' as 'ready' | 'busy' | 'skip' | 'done',
  won: 0,
  near: false, // the daily wheel stopped at the edge of a big prize
  mood: 'happy', title: '', text: '', // what the floor manager says about the slot
  reels: [] as string[][], // the symbols on each reel of the slot, top one first
  lit: [] as boolean[], // the reels that won
});

/* the next turn is on the page when this returns, so it can be measured or moved */
export function turn(step: typeof bonus.step, more = {}) {
  Object.assign(bonus, { step }, more);
  flushSync();
}
