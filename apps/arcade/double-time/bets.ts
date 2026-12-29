/* What Double Time asks in roulette: what a bet pays. Only four kinds of bet, so the four payouts stay under the same thumbs for the whole song.
   Each question is saved under the name Practice gives it */
import { type Answer, type Ask, type Dice, LOOKS } from '../ask.ts';

const COLUMNS = 3;
const ROWS = 12;

/* a block of numbers on the layout, as wide and as high as this: 1 by 2 is a split, 3 by 2 a six line */
function block(dice: Dice, wide: number, high: number) {
  const first = dice(ROWS - high + 1) * COLUMNS + dice(COLUMNS - wide + 1) + 1;
  const numbers: number[] = [];
  for (let row = 0; row < high; row++) {
    for (let column = 0; column < wide; column++) numbers.push(first + row * COLUMNS + column);
  }
  return numbers;
}

/* covers: how many numbers */
interface Bet {
  name: string;
  word: string;
  pays: string;
  covers: number;
  look: string;
  numbers: (dice: Dice) => string;
}
const BETS: Bet[] = [
  {
    name: 'A six line', word: 'Six line', pays: '5:1', covers: 6, look: LOOKS.H,
    numbers(dice) {
      const all = block(dice, 3, 2);
      return `${all[0]} to ${all[5]}`;
    },
  },
  { name: 'A corner', word: 'Corner', pays: '8:1', covers: 4, look: LOOKS.D, numbers: dice => block(dice, 2, 2).join(', ') },
  { name: 'A split', word: 'Split', pays: '17:1', covers: 2, look: LOOKS.P, numbers: dice => (dice(2) ? block(dice, 1, 2) : block(dice, 2, 1)).join(' and ') },
  { name: 'A single number', word: 'Straight', pays: '35:1', covers: 1, look: LOOKS.S, numbers: dice => `Just ${dice(37)}` },
];

export const PAYS = BETS.map((b): Pick<Answer, 'v' | 't' | 'look'> => ({ v: b.pays, t: b.pays, look: b.look }));

/* half of them say the bet's name, and half the numbers it covers */
export function askBet(dice: Dice): Ask {
  const bet = BETS[dice(BETS.length)];
  const says = dice(2) ? bet.word : bet.numbers(dice);
  const back = 36 / bet.covers;
  const share = bet.covers > 1 ? `36 shared by its ${bet.covers} numbers is ${back}` : 'One number gets back 36';
  return {
    g: 'rl', lead: says, text: 'What does it pay?', right: bet.pays, answers: PAYS.map(p => ({ ...p, right: p.v === bet.pays })),
    short: `${bet.name} pays ${bet.pays}`, why: `${share}: your own chip and ${back - 1} more.`, cat: 'odds', key: `${bet.name} payout`,
    done: false, cards: [], up: null, total: '', moves: [], worth: {},
  };
}
