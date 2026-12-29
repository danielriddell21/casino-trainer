/* The Snake Eyes machine, as the arcade room finds it */
import Attract from './Attract.svelte';
import Game from './Game.svelte';
import css from './snake-eyes.css?inline';

export default {
  id: 'snake-eyes',
  Game,
  Attract,
  css,
  how: {
    bj: ['Swipe to turn. Eat cards to make exactly 21.', 'Go over and you lose two chips off your tail.', 'Stay off the edge and your own tail.'],
    rl: ['Swipe to turn. Eat the numbers in the order they sit on the wheel, clockwise.', 'A wrong one costs two chips off your tail.', 'Stay off the edge and your own tail.'],
  },
};
