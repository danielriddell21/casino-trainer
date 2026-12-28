/* Cards as they are drawn: what is on each one, and how it moves this time. */
import { dealSnd } from './core.ts';

const SUIT: Record<string, string> = { '♠': 's', '♥': 'h', '♦': 'd', '♣': 'c' };

/* a card on a table. shown: it has been drawn before. back: it lies face down. flipNow: it turns the next time it is seen face up */
export interface TableCard {
  r: string;
  s: string;
  shown?: boolean;
  back?: boolean;
  flipNow?: boolean;
}

/* Call this once each time the cards are drawn. A card slides in the first time it is seen, and flips the first time it is seen face up after being
   face down, each with its sound. Drawn again, it lies still. `card` is the key for {#each}: a card keeps its element for as long as it is on the table */
export function faces(cards: TableCard[]) {
  return cards.map(card => {
    const enters = !card.shown;
    const flips = card.shown && card.flipNow && !card.back;
    if (enters || flips) dealSnd(enters ? 'deal' : 'turn');
    card.shown = true;
    if (!card.back) card.flipNow = false;
    let move = '';
    if (enters) move = ' in';
    else if (flips) move = ' flip';
    if (card.back) return { card, look: `card back${move}` };
    return { card, r: card.r, s: card.s, look: `card${card.s === '♥' || card.s === '♦' ? ' red' : ''} su${SUIT[card.s]}${move}` };
  });
}
