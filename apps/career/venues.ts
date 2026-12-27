/* The seven casinos: where they are, their tables, their missions and who runs them */
export interface Venue {
  c: string;
  n: string;
  min: number;
  at: [number, number];
  side: string;
  boss: string[];
  ms: [kind: string, target: number, text: string][];
  fa: string;
  fb: string;
  rail: string;
}
export const V: Venue[] = [
  {
    c: 'Blackpool',
    n: 'The Golden Pier',
    min: 5,
    at: [-3.05, 53.82],
    side: 'l',
    boss: ['kit', 'Candyfloss Kit', 'Always bets the minimum'],
    ms: [
      ['win', 3, 'Win 3 hands'],
      ['right', 10, '10 right moves in a row'],
      ['dbl', 1, 'Win a double'],
    ],
    fa: '#1c8a94',
    fb: '#0b4350',
    rail: 'repeating-linear-gradient(115deg,#f6efe0 0 16px,#d5404a 16px 32px)',
  },
  {
    c: 'Manchester',
    n: 'The Loom Rooms',
    min: 25,
    at: [-2.24, 53.48],
    side: 'r',
    boss: ['sonny', 'Sonny Mills', 'Bets big when ahead'],
    ms: [
      ['right', 15, '15 right moves in a row'],
      ['up', 10, 'Finish £250 up'],
      ['row', 2, 'Win 2 hands in a row'],
    ],
    fa: '#a24a32',
    fb: '#4a1c18',
    rail: 'repeating-linear-gradient(90deg,#59626b 0 22px,#39414a 22px 25px)',
  },
  {
    c: 'Edinburgh',
    n: 'The Thistle Rooms',
    min: 100,
    at: [-3.19, 55.95],
    side: 'r',
    boss: ['munro', 'Dr Munro', 'Bets the same every hand'],
    ms: [
      ['soft', 1, 'Win with a soft hand'],
      ['dbl', 2, 'Win 2 doubles'],
      ['right', 20, '20 right moves in a row'],
    ],
    fa: '#2b5c86',
    fb: '#122a48',
    rail: 'linear-gradient(#5a3a20,#38220f)',
  },
  {
    c: 'London',
    n: 'The Blackthorn Club',
    min: 500,
    at: [-0.13, 51.5],
    side: 'l',
    boss: ['b', 'Lord Ashby', 'Bets triple the minimum'],
    ms: [
      ['row', 3, 'Win 3 hands in a row'],
      ['up', 10, 'Finish £5,000 up'],
      ['right', 25, '25 right moves in a row'],
    ],
    fa: '#1d6b48',
    fb: '#0a3020',
    rail: 'linear-gradient(90deg,#4a1f14,#7a3a22 50%,#4a1f14)',
  },
  {
    c: 'Monte Carlo',
    n: 'Salon Azur',
    min: 2500,
    at: [7.42, 43.74],
    side: 'b',
    boss: ['comte', 'Le Comte', 'Doubles his bet after a loss'],
    ms: [
      ['soft', 2, 'Win 2 soft hands'],
      ['dbl', 3, 'Win 3 doubles'],
      ['right', 30, '30 right moves in a row'],
    ],
    fa: '#8c2447',
    fb: '#430d26',
    rail: 'linear-gradient(125deg,#f3ecdf 0 18%,#d8cdb9 19% 21%,#f6f0e4 22% 55%,#cdbfa6 56% 57%,#efe6d6 58%)',
  },
  {
    c: 'Dallas',
    n: 'The Lone Star Saloon',
    min: 5000,
    at: [-96.8, 32.78],
    side: 'r',
    boss: ['ruby', 'Ruby Vance', 'Bets a tenth of her stack'],
    ms: [
      ['win', 8, 'Win 8 hands'],
      ['soft', 3, 'Win 3 soft hands'],
      ['right', 35, '35 right moves in a row'],
    ],
    fa: '#8a4a22',
    fb: '#3a1a0a',
    rail: 'repeating-linear-gradient(60deg,#d9b88a 0 6px,#a87f4c 6px 12px)',
  },
  {
    c: 'Las Vegas',
    n: 'The Lucky Comet',
    min: 10000,
    at: [-115.14, 36.17],
    side: 't',
    boss: ['l', 'The Legend', 'Bets four times the minimum'],
    ms: [
      ['row', 4, 'Win 4 hands in a row'],
      ['up', 10, 'Finish £100,000 up'],
      ['right', 40, '40 right moves in a row'],
    ],
    fa: '#7a2aa0',
    fb: '#2c0b4a',
    rail: 'radial-gradient(circle,#ffe9a0 0 3px,#0000 4px) 0 0/16px 16px,#b8233f',
  },
];
/* the boss tables, and last the one for the shifts: two felt colours and the rail */
export const BT = [
  { fa: '#c4527f', fb: '#5a1a3c', rail: 'repeating-linear-gradient(115deg,#fff4f8 0 12px,#f08fb4 12px 24px)' },
  {
    fa: '#27407e',
    fb: '#0b1330',
    rail: 'linear-gradient(90deg,#0000 0 68%,#14141a 68%) 0 0/26px 100%,repeating-linear-gradient(90deg,#f7f3e8 0 24px,#8b8674 24px 26px)',
  },
  {
    fa: '#2c6a4a',
    fb: '#0f2d24',
    rail:
      'repeating-linear-gradient(0deg,#d8b84a66 0 2px,#0000 2px 14px,#0b1c3888 14px 24px),' +
      'repeating-linear-gradient(90deg,#d8b84a66 0 2px,#0000 2px 14px,#0b1c3888 14px 24px),#8c2230',
  },
  { fa: '#7d2230', fb: '#33090f', rail: 'radial-gradient(circle,#f0cf74 0 2.5px,#0000 3.5px) 0 0/14px 14px,#3a1712' },
  { fa: '#2a55b0', fb: '#0c1d52', rail: 'repeating-conic-gradient(from 45deg,#f5efe2 0 25%,#16161c 0 50%) 0 0/20px 20px' },
  {
    fa: '#2b2b36',
    fb: '#08080c',
    rail: 'radial-gradient(circle,#fffbe0 0 3px,#ffd34d88 4px,#0000 6px) 0 0/18px 18px,linear-gradient(120deg,#f3d77a,#a87718 50%,#f3d77a)',
  },
  { fa: '#2b1b5e', fb: '#0b0626', rail: 'repeating-linear-gradient(90deg,#ff4fa3 0 10px,#0b0626 10px 14px,#35d6ff 14px 24px,#0b0626 24px 28px)' },
  { fa: '#1e6d48', fb: '#0a2f1f', rail: 'linear-gradient(120deg,#f3d77a,#a87718 50%,#f3d77a)' },
];
export const PRIZE = [25, 50, 100, 150, 250, 350, 500];

/* ---- letters: one per boss, signed with an initial ---- */
export const INI = ['K', 'S', 'M', 'A', 'C', 'R', 'L'];
export const WAX = ['#c2447a', '#34589c', '#2f7a4e', '#6b3fa0', '#a8842c', '#a81b29', '#1f7f8c'];
export const LET = [
  ['A small game', 'by the seaside', 'Doors open at', 'Your first £100 in chips is on the house'],
  ['Your name', 'has reached me', 'I keep a table at', "Minimum bet £25. I'll stake you £500"],
  ['I should like', 'to study your play', "You'll find me at", 'Minimum bet £100. Bring your best thinking'],
  ['The club requests', 'your presence', 'By invitation only, at', 'Minimum bet £500. Do dress properly'],
  ['Pack a bag,', 'leave tonight', 'A seat is held at', 'Minimum bet £2,500. Your flight is paid'],
  ['Bring your boots', 'and your nerve', 'Saddle up for', "Minimum bet £5,000. Supper's on me"],
  ['One table left,', "and it's mine", 'Come and find me at', 'Minimum bet £10,000. No hard feelings'],
];
