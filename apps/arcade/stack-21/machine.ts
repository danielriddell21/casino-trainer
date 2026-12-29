/* Stack 21, as the arcade room finds it */
import type { Machine } from '../machine.ts';
import Attract from './Attract.svelte';
import Game from './Game.svelte';
import css from './stack-21.css?inline';

export default {
  id: 'stack-21',
  Game,
  Attract,
  colour: '#245a8a',
  css,
  how: {
    bj: ['Drag the card to a column, tap to drop it.', 'Exactly 21 clears the column. Over 21 locks it.', 'Five locked columns end the run.'],
    rl: ['Drag the chip to a column, tap to drop it.', 'Build each win to the pound. Too much locks the column.', 'Five locked columns end the run.'],
  },
} satisfies Machine;
