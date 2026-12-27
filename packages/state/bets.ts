/* The bets on both tables: taking them off, and the chip a bet goes down with. What a bet may be and what it pays is in rules.js */
import { app } from './state.svelte.ts';

export const NO_MONEY = '<span class="b">Not enough in the pot for that.</span>';

/* every side bet, and every bet behind another player. Your main bet is G.bet, which is blackjack's own */
export function sideBetsClear() {
  app.SIDE = { pp: 0, top: 0, t3: 0 };
  app.BEHIND = {};
  app.BEHSIDE = {};
}

/* the biggest of these chips the pot still has room for, or undefined */
export function chipThatFits(chips: number[], room: number) {
  return chips.findLast(chip => chip <= room);
}
