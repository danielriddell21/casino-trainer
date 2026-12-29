/* Pit Run: the floor manager is after you, and only the lane with the right answer is clear */
import type { Machine } from '../machine.ts';
import Attract from './Attract.svelte';
import css from './pit-run.css?inline';
import Game from './PitRun.svelte';

export default {
  id: 'pit-run',
  Game,
  Attract,
  colour: '#7f1f28',
  css,
  how: {
    bj: ['Swipe to the lane with the best move.', 'A wrong lane trips you up, and I come running.', 'Trip again before 3 right in a row and you’re caught.'],
    rl: ['Swipe to the lane with the right answer.', 'A wrong lane trips you up, and I come running.', 'Trip again before 3 right in a row and you’re caught.'],
  },
} satisfies Machine;
