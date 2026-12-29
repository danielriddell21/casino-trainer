/* Cut the Deck, slice what you would hit, or what the bet covers, and let the rest fall */
import type { Machine } from '../machine.ts';
import Attract from './Attract.svelte';
import Game from './Game.svelte';
import css from './cut-the-deck.css?inline';

export default {
  id: 'cut-the-deck',
  Game,
  Attract,
  colour: '#54307a',
  css,
  how: {
    bj: ['Hands fly up. Swipe through the ones you’d hit.', 'Let the ones you’d stand on fall.', 'Three wrong ends it.'],
    rl: ['Numbers fly up. Swipe through the ones the bet covers.', 'Let the rest fall. Two in one swipe scores extra.', 'Three wrong ends it.'],
  },
} satisfies Machine;
