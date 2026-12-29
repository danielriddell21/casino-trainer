/* The Snake Eyes machine, where the snake is your own stack of chips */
import type { Machine } from '../machine.ts';
import Attract from './Attract.svelte';
import css from './snake-eyes.css?inline';
import Game from './SnakeEyes.svelte';

export default {
  id: 'snake-eyes',
  Game,
  Attract,
  colour: '#1d7a45',
  css,
  how: {
    bj: ['Swipe to turn. Eat cards to make exactly 21.', 'Go over and you lose two chips off your tail.', 'Stay off the edge and your own tail.'],
    rl: ['Swipe to turn. Eat the numbers in the order they sit on the wheel, clockwise.', 'A wrong one costs two chips off your tail.', 'Stay off the edge and your own tail.'],
  },
} satisfies Machine;
