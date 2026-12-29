/* What a machine is. Its folder's machine.ts exports one of these by default. Its name, clue and what opens it are in MACHINES
   (apps/practice/after-hours.ts), as Practice counts them before this part is ever loaded */
import type { Component } from 'svelte';
import type { Run } from './run.svelte.ts';

export interface Machine {
  id: string;
  /* the game itself: it fills the box under the room's bar, whatever its size */
  Game: Component<{ run: Run }>;
  /* what the cabinet's screen shows: it fills a square and plays by itself. still: it isn't in front, or Animations is off */
  Attract: Component<{ still: boolean; g: string }>;
  /* the colour of the cabinet */
  colour: string;
  /* its own styles, imported with ?inline. Every class starts with the machine's letters */
  css: string;
  /* how to play, shown before the first go: two or three short lines a game */
  how: { bj: string[]; rl: string[] };
}
