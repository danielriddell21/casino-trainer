/* After hours, the closed casino at the foot of the hub: which arcade machines there are, what opens each one, and what a run there counts towards.
   The machines themselves are in apps/arcade, fetched when the player goes in. */
import { app, haptic, ls, parts, saveW, sfx, xclose, xmod, xq } from '@casino/state';
import { machineOpen } from './Popups.svelte';
import { DS, gameBest, RQ, running, SR, today } from './practice.ts';

/* a machine. clue: all a closed one gives away. need: what to do, and `of` how many times. go: the practice that opens it. ready: it is built */
interface Machine {
  id: string;
  name: string;
  clue: string;
  need: string;
  of: number;
  go: string;
  goText: string;
  done: () => number;
  ready?: boolean;
}

export const MACHINES: Machine[] = [
  {
    id: 'pit-run',
    name: 'Pit Run',
    clue: 'Ride out a Storm',
    need: 'Get 15 right in one Storm',
    of: 15,
    go: 'storm',
    goText: 'Start a Storm',
    done: () => gameBest('storm'),
    ready: true,
  },
  {
    id: 'loose-chip',
    name: 'Loose Chip',
    clue: 'Keep it rolling',
    need: 'Get 20 right in a row',
    of: 20,
    go: 'mix',
    goText: 'Practise',
    done: () => Math.max(DS.bs || 0, RQ.bs || 0),
  },
  {
    id: 'double-time',
    name: 'Double Time',
    clue: 'Stay on the beat',
    need: 'Get 10 right in a row, each in under 3 seconds',
    of: 10,
    go: 'mix',
    goText: 'Practise',
    done: () => ARC.fast,
  },
  {
    id: 'stack-21',
    name: 'Stack 21',
    clue: 'Keep coming back',
    need: 'Practise on 21 different days',
    of: 21,
    go: 'mix',
    goText: 'Practise',
    done: () => ARC.days,
  },
  {
    id: 'snake-eyes',
    name: 'Snake Eyes',
    clue: 'Once bitten',
    need: 'Fix 10 of your mistakes',
    of: 10,
    go: 'weak',
    goText: 'Fix mistakes',
    done: () => ARC.fixed,
  },
  {
    id: 'cut-the-deck',
    name: 'Cut the Deck',
    clue: 'Make the cut',
    need: 'Get 15 right in one Sudden death',
    of: 15,
    go: 'sudden',
    goText: 'Start Sudden death',
    done: () => gameBest('sudden'),
  },
];

/* best: by machine and game. open: the machines the player has been told about. seen: how to play has been shown. owed: coins of a run that isn't over.
   fast: the longest run of quick answers, days: how many with a right answer, the last of them `day`, fixed: mistakes put right */
interface Arcade {
  best: Record<string, number>;
  open: string[];
  seen: string[];
  owed: number;
  fast: number;
  days: number;
  day: number;
  fixed: number;
}
export const ARC = {} as Arcade;

/* what was already saved before After hours came counts too: the days that kept a streak, and the mistakes since put right */
function arcadeFrom(): Arcade {
  const known = Object.values(SR).filter(e => e.m > 0 && e.b > 0).length;
  const learnt = Object.values(ls('ct_rqw') || {}).filter(e => (e as number[])[1] > 0 && (e as number[])[2] >= 3).length;
  return {
    best: {}, open: [], seen: [], owed: 0, fast: 0, days: parts.shell.DAY.hist.length, day: parts.shell.DAY.hist.at(-1) || 0, fixed: known + learnt, ...ls('ct_arc'),
  };
}

export function arcadeSave() {
  ls('ct_arc', ARC);
}

/* an answer in Practice. quick: right in under 3 seconds without the chart */
let quickRun = 0;
export function arcadeCount(ok: boolean, quick: boolean, fixed: boolean) {
  quickRun = ok && quick ? quickRun + 1 : 0;
  ARC.fast = Math.max(ARC.fast, quickRun);
  if (fixed) ARC.fixed++;
  if (ok && ARC.day !== today()) {
    ARC.day = today();
    ARC.days++;
  }
  arcadeSave();
}

/* the machines on the floor, and how far the player is with each */
export function machinesNow() {
  return MACHINES.filter(m => m.ready).map(m => {
    const done = Math.min(m.of, m.done());
    return { ...m, done, open: done >= m.of || ARC.open.includes(m.id) };
  });
}

/* the row at the foot of the hub */
export function arcadeRow() {
  const all = machinesNow();
  const open = all.filter(m => m.open).length;
  if (!open) return { open, s: `“${all[0].clue}”` };
  return { open, s: all.length > 1 ? `${open} of ${all.length} open` : all[0].name };
}

/* tells the player about a machine that has just opened, once nothing is running */
let telling = false;
const busy = () => parts.shell.NAV.v !== 'prac' || parts.shell.WEL || running() || app.Arcade?.playing();
export function arcadeNews() {
  if (telling || busy() || !machinesNow().some(isNew)) return;
  telling = true;
  xq(() => {
    telling = false;
    const fresh = machinesNow().filter(isNew);
    /* another run was started before its turn came */
    if (busy() || !fresh.length) {
      xclose();
      return;
    }
    ARC.open.push(...fresh.map(m => m.id));
    arcadeSave();
    haptic('win');
    sfx('win');
    xmod(machineOpen, { names: fresh.map(m => m.name), id: fresh[0].id });
  });
}

function isNew(m: { id: string; open: boolean }) {
  return m.open && !ARC.open.includes(m.id);
}

/* a run's coins wait in `owed`, so closing the app never loses them, and go to the pot when it ends */
export function arcadeOwe(coins: number) {
  ARC.owed = coins;
  arcadeSave();
}

export function arcadePay() {
  const coins = ARC.owed;
  if (!coins) return;
  arcadeOwe(0);
  app.WALLET += coins;
  saveW();
  sfx('chips');
  haptic('coin');
}

/* what an answer in a machine counts towards, as in the rest of Practice, and what it earns. Nothing here is timed, so none of it is quick */
export function arcadeScored(ok: boolean, fixed = false) {
  arcadeCount(ok, false, fixed);
  if (!ok) return 0;
  parts.shell.goalTick();
  return parts.shell.pr(2);
}

/* a run is over: true for a new best */
export function arcadeBest(id: string, g: string, score: number) {
  const key = `${id}.${g}`;
  const was = ARC.best[key] || 0;
  if (score > was) {
    ARC.best[key] = score;
    arcadeSave();
  }
  return { isNew: score > was, was };
}

/* start.ts calls this once the days and mistakes it counts have been read. Coins of a run the app was closed on go to the pot */
export function arcadeLoad() {
  Object.assign(ARC, arcadeFrom());
  arcadePay();
}
