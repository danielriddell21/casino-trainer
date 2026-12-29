/* What the arcade shows: the machines, which one the player stands at, and the run on it. room.ts changes it */
import type { parts } from '@casino/state';
import type { Dice } from './ask.ts';
import type { Machine } from './machine.ts';
import type { Run } from './run.svelte.ts';

type Stood = ReturnType<typeof parts.practice.machinesNow>[number] & Machine;

class State {
  open = $state(false);
  machines = $state.raw<Stood[]>([]);
  at = $state(0); // the machine in front
  g = $state<'bj' | 'rl'>('bj');
  run = $state.raw<Run | null>(null);
  pot = $state(0);
  still = $state(false); // Animations is off
  dice: Dice | undefined; // the tests put their own here
}
export const room = new State();
