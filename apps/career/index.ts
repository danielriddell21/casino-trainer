/* Career mode: a secret story played on its own page. The app loads this only for players who have unlocked it.
   Map shapes: Natural Earth (public domain). Letter font: Pinyon Script (SIL Open Font License). */
import { app, haptic, motionOff, parts, sfx } from '@casino/state';
import { flight, invite, map } from './map.ts';
import { KEEP, kp } from './art.ts';
import { SEC, ST, cur, extras, nextM, save, secretFar, secretsLeft, starsN, unlock, waits, won, won8 } from './progress.ts';
import { act, inPage, later, leave, play, pop, popShut, scene, sheet, sheetShut } from './stage.ts';
import { best, hisBet, opening, pay } from './table.ts';
import { SH } from './shift.ts';
import { strategyChart } from './strategy.ts';
import { inYourProfile } from './Popups.svelte';
import { onCard, trophies } from './PlayerCard.svelte';
import { V } from './venues.ts';
import Offer from './Offer.svelte';
import Shifts from './Shifts.svelte';
import Venue from './Venue.svelte';

/* ---- the letters ---- */
act.seal = () => {
  const q = inPage('#invite') as Element;
  if (q.classList.contains('o1')) return;
  q.classList.add('o1');
  sfx('deal');
  later(() => q.classList.add('o2'), motionOff() ? 0 : 1500);
  later(() => haptic('good'), motionOff() ? 0 : 1600);
};

act.notnow = () => {
  unlock();
  pop(inYourProfile);
};

act.closepop = popShut;

act.accept = () => {
  unlock();
  const c = cur();
  ST.let = c;
  save();
  if (c > 3) return flight(c);
  play.map = 'uk';
  map();
};

act.exit = act.profile = () => {
  leave();
  document.querySelector<HTMLElement>('[data-k=prof]')?.click();
};

/* ---- what opens over the map ---- */
act.tables = () => act.venue(6, null, true);

act.venue = (v, _, tables) => {
  const i = +v;
  if (i === 6 && ST.job && !tables) return sheet('Your shifts', Shifts);
  sheet(V[i].n, Venue, { i });
};

act.shut = sheetShut;

/* ---- job offer ---- */
act.offer = (n = 0) => scene('offer', Offer, { n: +n });

act.takejob = () => {
  ST.job = true;
  save();
  act.shift(0);
};

/* ---- career mode on the player card ---- */
document.getElementById('pfront')?.addEventListener('click', e => {
  if ((e.target as HTMLElement).closest('.cgc')) {
    haptic('tap');
    parts.shell.PSC.to(1);
    act.map();
  }
});
extras();
parts.shop.shopApply();
parts.shop.shRules();
if (!document.getElementById('shop')?.hidden) parts.shop.shAll();

/* what the line on the player card says: a title, and what comes next */
function onCardLine() {
  const c = cur();
  if (waits()) return ['A letter for you', 'Tap to open it'];
  if (!starsN()) return ['Your invitation', "Tap when you're ready"];
  if (c < 7) {
    const next = nextM(c) < 3 ? `mission ${nextM(c) + 1} of 3` : 'boss table';
    return [V[c].n, `${V[c].c}, ${next}`];
  }
  if (!ST.job) return ['The Lucky Comet', 'The Legend wants a word'];
  const k = ST.sh.findIndex(s => !s);
  return k >= 0 ? ['The Lucky Comet', `Shift ${k + 1} of 4, ${SH[k].n}`] : ['You run the floor', 'Replay any table or shift'];
}

const farText = ([now, target]: [now: number, target?: number]) => (target ? `${now}\u00a0of\u00a0${target}` : `${now}\u00a0so\u00a0far`);

function onCardNow() {
  const [title, text] = onCardLine();
  return { title, text, stars: starsN(), seal: waits() ? cur() : Math.min(cur(), 6) };
}

app.PCAR = {
  box: () => (ST.on ? { what: onCard, props: { line: onCardNow(), won: won8() } } : null),
  trophies: (pick: number) => {
    const g = won8();
    const left = secretsLeft();
    const i = [...g, ...left].includes(pick) ? pick : (g.at(-1) as number);
    const got = g.includes(i);
    const far = got ? null : secretFar(i - 5);
    let tell = `${won(i)}.`;
    if (!got) tell = SEC[i - 5][3] + (far ? ` · ${farText(far)}` : '');
    return { i, n: g.length, got, what: trophies, props: { i, won: g, left, line: onCardNow(), name: KEEP[i][0], tell, share: far?.[1] ? far[0] / far[1] : null } };
  },
  far(name: string) {
    const k = SEC.findIndex(s => s[1] === name);
    return k < 0 ? null : secretFar(k);
  },
  trophy: (i: number) => (won8().includes(i) ? [KEEP[i][0], kp(i, 40)] : null),
};
if (parts.shell.PSC.y < 1 && !parts.shell.PBACK) parts.shell.pcDraw();

/* the app calls ask() once the unlock is earned; the others are here for the tests */
app.Career = {
  ask() {
    if (!ST.on) {
      unlock();
      invite();
    }
  },
  best,
  pay,
  hisBet,
  opening,
  strategyChart,
};
