/* Loose Chip: a chip that rolls along on its own, and every answer is a jump or a roll */
import type { Machine } from '../machine.ts';
import Attract from './Attract.svelte';
import css from './loose-chip.css?inline';
import Game from './LooseChip.svelte';

export default {
  id: 'loose-chip',
  Game,
  Attract,
  colour: '#14504a',
  css,
  how: {
    bj: [
      'Tap to jump and hit. Tap twice to double. Swipe down to roll under and stand.',
      'With a pair, jump the fork to split.',
      'A mistake scatters your coins. Jump to catch them: a mistake with none left ends the run.',
    ],
    rl: [
      'Tap to jump for yes. Swipe down to roll under for no.',
      'A mistake scatters your coins. Jump to catch them.',
      'A mistake with no coins left ends the run.',
    ],
  },
} satisfies Machine;
