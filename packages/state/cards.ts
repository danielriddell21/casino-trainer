/* Cards as they are drawn: what is on each one, and how it moves this time. */
import { dealSnd } from './core.ts';

const SUIT = { '♠': 's', '♥': 'h', '♦': 'd', '♣': 'c' };

/* Call this once each time the cards are drawn. A card slides in the first time it is seen, and flips the first time it is seen face up after being
   face down, each with its sound. Drawn again, it lies still. `card` is the key for {#each}: a card keeps its element for as long as it is on the table */
export function faces(cards) {
  return cards.map(card => {
    const enters = !card.shown, flips = card.shown && card.flipNow && !card.back;
    if (enters || flips) dealSnd();
    card.shown = true;
    if (!card.back) card.flipNow = false;
    const move = enters ? ' in' : flips ? ' flip' : '';
    if (card.back) return { card, look: 'card back' + move };
    return { card, r: card.r, s: card.s, look: `card${card.s === '♥' || card.s === '♦' ? ' red' : ''} su${SUIT[card.s]}${move}` };
  });
}
