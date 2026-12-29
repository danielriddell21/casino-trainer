/* Double Time: hands or bets come down the road on the beat, and the answer goes in as each one meets the line */
import type { Machine } from '../machine.ts';
import Attract from './Attract.svelte';
import css from './double-time.css?inline';
import Game from './DoubleTime.svelte';

const END = 'Three mistakes and the music stops. 20 right in a row starts double time.';

export default {
  id: 'double-time',
  Game,
  Attract,
  colour: '#3a2a7a',
  css,
  how: {
    bj: ['Hands come down the road. Tap the best move as each one meets the line.', 'The nearer the beat, the more points.', END],
    rl: ['Bets come down the road. Tap what each one pays as it meets the line.', 'The nearer the beat, the more points.', END],
  },
} satisfies Machine;
