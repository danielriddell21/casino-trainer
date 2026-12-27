/* The badges, and the check that gives them out. */
import { app, fmCheck, haptic, ls, parts, seasonSaved, sfx, toast } from '@casino/state';
import { DS, mastered, mastPct, PATH, RQ, wkStat } from './practice.ts';

const NPK = ['H11|10', 'H11|1', 'H10|10', 'H10|1', 'P8|10', 'P8|1', 'P1|1'];

/* icon, name, what to do, and whether it is done */
export const BADGES: [icon: string, name: string, about: string, done: () => boolean][] = [
  ['🌱', 'First steps', '10 right answers in Practice', () => DS.c + RQ.c >= 10],
  [
    '🔟',
    'Keep the 20',
    'Never split 10s, 20 times',
    () => {
      const s = wkStat(['P10']);
      return s[0] - Math.round(s[0] * (1 - s[1])) >= 20;
    },
  ],
  [
    '🪨',
    'Stiff upper lip',
    '100 hands of 12–16 at 90%+',
    () => {
      const s = wkStat(['H12', 'H13', 'H14', 'H15', 'H16']);
      return s[0] >= 100 && s[1] >= 0.9;
    },
  ],
  [
    '🂡',
    'Soft touch',
    '50 soft hands at 90%+',
    () => {
      const s = wkStat(['S13', 'S14', 'S15', 'S16', 'S17', 'S18', 'S19', 'S20']);
      return s[0] >= 50 && s[1] >= 0.9;
    },
  ],
  [
    '✂️',
    'Pair master',
    '50 pairs at 90%+',
    () => {
      const s = wkStat(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10']);
      return s[0] >= 50 && s[1] >= 0.9;
    },
  ],
  ['🂠', 'No-peek pro', 'All no-peek plays mastered', () => NPK.every(mastered)],
  ['📗', 'Chart 25%', 'A quarter of the chart mastered', () => mastPct() >= 0.25],
  ['📘', 'Chart 50%', 'Half the chart mastered', () => mastPct() >= 0.5],
  ['🏆', 'Chart master', 'The whole chart mastered', () => mastPct() >= 1],
  ['🎓', 'Path complete', 'All 7 units passed', () => PATH.done.length >= 7],
  ['⚡', 'Storm 20', '20 right in one Storm', () => (app.PB.storm || 0) >= 20],
  ['🌩️', 'Storm 40', '40 right in one Storm', () => (app.PB.storm || 0) >= 40],
  ['💀', 'Survivor', 'A 25-hand Sudden death run', () => (app.PB.sudden || 0) >= 25],
  ['🎯', 'Payout pro', '10 roulette payouts in a row', () => (RQ.pbs || 0) >= 10],
  ['🔥', 'Week streak', '7 days in a row', () => parts.shell.DAY.best >= 7],
  ['🌕', 'Month streak', '30 days in a row', () => parts.shell.DAY.best >= 30],
  ['🃏', 'Regular', '500 hands in Play', () => parts.blackjack.GS.hands >= 500],
  ['🎰', 'High mileage', '2,000 hands in Play', () => parts.blackjack.GS.hands >= 2000],
  ['🎡', 'Wheel watcher', '500 roulette spins', () => parts.roulette.RS.spins >= 500],
  ['💯', 'Sharp', '95% right moves over 200+ Play hands', () => parts.blackjack.GS.hands >= 200 && parts.blackjack.GS.dec > 0 && parts.blackjack.GS.ok / parts.blackjack.GS.dec >= 0.95],
  ['🧠', 'Scholar', '1,000 right answers in Practice', () => DS.c + RQ.c >= 1000],
  ['🌶️', 'Hot hand', '50 right in a row in Practice', () => Math.max(DS.bs || 0, RQ.bs || 0) >= 50],
  ['💰', 'Bankroll', 'Grow your pot to £1,000', () => app.WALLET >= 1000],
  ['💎', 'High roller', 'Grow your pot to £5,000', () => app.WALLET >= 5000],
  ['🌟', 'Season streak', '100 days in a row', () => parts.shell.DAY.best >= 100],
  ['♠️', 'Natural', '25 blackjacks dealt to you in Play', () => (parts.blackjack.GS.bj || 0) >= 25],
  ['🎱', 'Bullseye', 'Win a single-number roulette bet', () => (parts.roulette.RS.bull || 0) >= 1],
  ['🧊', 'Cool head', '50 hands or spins in a row at 7.5% of your pot or less', () => (parts.blackjack.GS.coolb || 0) >= 50],
  ['🤝', 'Good tipper', 'Tip the dealer 10 times', () => (parts.blackjack.GS.tips || 0) >= 10],
  ['🎟️', 'Lucky dip', 'Win £25 or more from a random event', () => !!parts.blackjack.GS.lucky],
  ['☃️', 'Merry Christmas', 'Open the app from 1 Dec to 5 Jan', () => !!ls('ct_xday')],
  ['👼', 'Snow angel', 'Clear a whole table of snow by finger', () => !!seasonSaved('christmas').ang],
  ['🏔️', 'Avalanche', 'Shake your phone to clear the snow', () => !!seasonSaved('christmas').ava],
  ['🙄', 'Bah humbug', 'Turn off Seasonal effects in Settings', () => !!seasonSaved('christmas').hum],
];


export function badgeCheck() {
  if (!app.BGOT) app.BGOT = ls('ct_bdg') || [];
  const now = Date.now();
  if (now - app.BCT < 800) return;
  app.BCT = now;
  let won = false;
  BADGES.forEach(b => {
    let got = false;
    try {
      got = b[3]();
    } catch {
      /* not counted yet */
    }
    if (got && !app.BGOT.includes(b[1])) {
      app.BGOT.push(b[1]);
      won = true;
      ls('ct_bdg', app.BGOT);
      toast(`Badge: ${b[0]} ${b[1]}`, { mood: 'wow' });
      haptic('win');
    }
  });
  if (won) {
    sfx('win');
  }
  fmCheck();
}
