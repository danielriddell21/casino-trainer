/* The Practice page: the hub, units, drills, quizzes, Storm and Sudden death. */
import { bestAct, Engine, info, isPair, RK, rv, UPS, type Moves } from '@casino/rules';
import {
  $, addCoin, app, dealSnd, faces, fbOn, gbp, haptic, ls, mk, NAME, parts, pTxt, rankOf, renderCoins, reward, rnd, Screen, SET, sfx, type TableCard,
  upName, xauto, xclose, xmod,
} from '@casino/state';
import { arcadeCount, arcadeNews, arcadeRow } from './after-hours.ts';
import { challenge, lock, placed, setOver, stormOver, sudOver, unit, unitOver, units } from './Popups.svelte';
import { qCat, qMake, type Question } from './questions.ts';

/* a unit: its name, its rules, the chart squares it asks for (blackjack) or its kind of question (roulette) */
interface Unit {
  n: string;
  r: string[] | (() => string[]);
  k?: () => string[];
  m?: string;
}

export const UNITS: (Unit & { k: () => string[] })[] = [
  {
    n: 'Stiff hands',
    r: [
      'Dealer 2–6: stand on 13–16. They have to hit and often bust.',
      'Dealer 7–A: hit 13–16 until you reach 17.',
      'Always stand on hard 17 or more.',
    ],
    k: () => ks(['H13', 'H14', 'H15', 'H16', 'H17']),
  },
  {
    n: 'Twelves',
    r: ['12 vs 4, 5, 6: stand.', '12 vs 2 or 3: hit. Only a 10-card busts you.', '12 vs 7–A: hit.'],
    k: () => ks(['H12']),
  },
  {
    n: 'Low totals & doubles',
    r() {
      return ['8 or less: always hit.'].concat(
        kLines([
          ['H9', '9'],
          ['H10', '10'],
          ['H11', '11'],
        ]),
      );
    },
    k: () => ks(['H8', 'H9', 'H10', 'H11']),
  },
  {
    n: 'Soft hands',
    r() {
      return kLines([
        ['S20', 'A,9'],
        ['S19', 'A,8'],
        ['S18', 'A,7'],
        ['S17', 'A,6'],
        ['S16', 'A,5'],
        ['S15', 'A,4'],
        ['S14', 'A,3'],
        ['S13', 'A,2'],
      ]);
    },
    k: () => ks(['S13', 'S14', 'S15', 'S16', 'S17', 'S18', 'S19', 'S20']),
  },
  {
    n: 'Pairs',
    r() {
      return kLines([
        ['P1', 'A,A'],
        ['P8', '8,8'],
        ['P10', '10,10'],
        ['P5', '5,5'],
        ['P9', '9,9'],
        ['P2', '2,2'],
        ['P3', '3,3'],
        ['P7', '7,7'],
        ['P6', '6,6'],
        ['P4', '4,4'],
      ]);
    },
    k: () => ks(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10']),
  },
  {
    n: 'No-peek exceptions',
    r() {
      return [
        app.RULES.peek
          ? 'This table peeks: the dealer checks for blackjack first, so it never takes your doubles or splits.'
          : 'No hole card: a dealer blackjack takes doubles and splits too.',
      ].concat(
        kLines([
          ['H11', '11'],
          ['H10', '10'],
          ['P8', '8,8'],
          ['P1', 'A,A'],
        ]),
      );
    },
    k: () => ['H11|10', 'H11|1', 'H10|10', 'H10|1', 'P8|10', 'P8|1', 'P1|1', 'H11|9', 'P8|9', 'P1|10'],
  },
  {
    n: 'Full mix',
    r: ['Everything together, like a real table.', 'Take your time: right first, fast later.'],
    k: () => ALLK.slice(),
  },
];

function kHard(t: number) {
  if (t <= 8) return [2, 6];
  if (t <= 11) {
    return [
      [2, 7],
      [3, 7],
      [2, 9],
    ][t - 9];
  }
  return t >= 17 ? [10, 7] : [10, t - 10];
}

function kCards(k: string) {
  const t = +k.slice(1);
  if (k.startsWith('P')) return [t, t];
  return k.startsWith('S') ? [1, t - 11] : kHard(t);
}

function kAct(k: string, u: number) {
  const c = kCards(k);
  return bestAct(Engine(u, app.RULES, app.RULES.peek, c).options(c));
}

function kLines(ks2: [key: string, name: string][]) {
  const U = UPS;
  const out: [names: string[], body: string][] = [];
  const by: Record<string, number> = {};
  ks2.forEach(x => {
    const g: Record<string, number[]> = {};
    const ord: string[] = [];
    U.forEach((u, i) => {
      const a = kAct(x[0], u);
      if (!g[a]) {
        g[a] = [];
        ord.push(a);
      }
      g[a].push(i);
    });
    const body =
      ord.length === 1
        ? `always ${NAME[ord[0]].toLowerCase()}`
        : ord
            .map(a => {
              const rs: string[] = [];
              let st = g[a][0];
              let pv = st;
              g[a]
                .slice(1)
                .concat([99])
                .forEach(i => {
                  if (i !== pv + 1) {
                    rs.push(st === pv ? uLbl(U[st]) : `${uLbl(U[st])}–${uLbl(U[pv])}`);
                    st = i;
                  }
                  pv = i;
                });
              return `${NAME[a].toLowerCase()} vs ${rs.join(', ')}`;
            })
            .join('; ');
    if (by[body] !== undefined) {
      out[by[body]][0].push(x[1]);
    } else {
      by[body] = out.length;
      out.push([[x[1]], body]);
    }
  });
  return out.map(o => {
    const l = o[0];
    const named = l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0];
    return `${named}: ${o[1]}.`;
  });
}

function uLbl(u: number) {
  return u === 1 ? 'A' : String(u);
}

function ks(pre: string[]) {
  const a: string[] = [];
  UPS.forEach(u => {
    pre.forEach(p => {
      a.push(`${p}|${u}`);
    });
  });
  return a;
}

export const PATH: { u: number; done: number[]; plc: number } = { u: 0, done: [], plc: 0 };

/* a run of a unit. n: answered. c: right. p: each answer, 1 or 0 */
interface UnitRun {
  g: string;
  u: number;
  n: number;
  c: number;
  p: number[];
}
export let UNIT: UnitRun | null = null;

/* a hand from this unit, or now and then from an earlier one */
function unitPick(at: number) {
  let k = UNITS[at].k();
  if (at > 0 && at < 6 && rnd(10) < 3) {
    const pu = rnd(at);
    k = UNITS[pu].k();
  }
  return k[rnd(k.length)];
}

/* where a unit stands on the path: done, the current one, or still to come */
function unitLook(P: { u: number; done: number[] }, i: number) {
  if (P.done.includes(i)) return 'd';
  return i === P.u ? 'c' : '';
}

export function pathSheet() {
  const g = parts.shell.NAV.g;
  const o = pathOf(g);
  const P = o.P;
  xmod(units, {
    title: `${g === 'rl' ? 'Roulette' : 'Blackjack'} units`,
    list: o.U.map((U, i) => ({ n: U.n, is: unitLook(P, i) || 'l' })),
    placement: g !== 'rl' && !PATH.plc,
  });
}

export function unitCard(g: string, i: number) {
  const U = pathOf(g).U[i];
  const bj = g === 'bj';
  xmod(unit, {
    g,
    i,
    name: U.n,
    rules: typeof U.r === 'function' ? U.r() : U.r,
    note: `10 ${bj ? 'hands' : 'questions'}. Get 9 right to pass${bj && i > 0 && i < 6 ? '; a few earlier hands are mixed in' : ''}.`,
  });
}

export function unitBegin(g: string, i: number) {
  xclose();
  if (parts.shell.WARM) return;
  runClear();
  UNIT = { g, u: i, n: 0, c: 0, p: [] };
  runGo(g);
}

function unitAns(ok: boolean) {
  const run = inG(UNIT);
  if (!run) return;
  run.n++;
  run.p.push(ok ? 1 : 0);
  if (ok) run.c++;
  parts.shell.dayUI();
}

export function unitEnd() {
  const { g, u, c } = UNIT as UnitRun;
  const pass = c >= 9;
  const o = pathOf(g);
  const U = o.U;
  const P = o.P;
  UNIT = null;
  let all = false;
  if (pass) {
    if (!P.done.includes(u)) {
      P.done.push(u);
    }
    let nx = 0;
    while (P.done.includes(nx) && nx < U.length - 1) {
      nx++;
    }
    P.u = nx;
    all = P.done.length >= U.length;
    savePath();
  }
  if (all) {
    xmod(unitOver, {
      title: 'Path complete',
      mood: 'wow',
      right: c,
      text: `Every unit passed. Keep sharp with ${g === 'bj' ? 'Smart mix' : 'the mixed quiz'}.`,
    });
  } else if (pass) {
    xmod(unitOver, { title: 'Unit passed', mood: 'wow', right: c, text: `Next up: ${U[P.u].n}.`, go: 'Next unit', u: P.u });
  } else {
    xmod(unitOver, {
      title: 'Almost there',
      mood: 'sad',
      right: c,
      text: 'You need 9 to pass. Read the rules and try again.',
      go: 'Try again',
      u,
    });
  }
  if (pass) parts.shell.celebrate();
  if (pass) {
    setTimeout(() => {
      reward(parts.shell.pr(15), 'Unit passed', document.querySelector('#xmod .xb'));
    }, 300);
  }
  parts.shell.dayUI();
}

/* the placement test. i: how many are done. keys: the hands. res: right and asked, for each unit */
interface Placement {
  g: string;
  i: number;
  keys: string[];
  res: Record<number, number[]>;
  p: number[];
}
export let PLACE: Placement | null = null;

export function plcStart() {
  if (parts.shell.WARM) {
    xclose();
    return;
  }
  xclose();
  const keys: string[] = [];
  for (let u = 0; u < 6; u++) {
    const k = UNITS[u].k();
    keys.push(k[rnd(k.length)], k[rnd(k.length)]);
  }
  const all = ALLK;
  for (let i = 0; i < 3; i++) keys.push(all[rnd(all.length)]);
  runClear();
  PLACE = { g: 'bj', i: 0, keys, res: {}, p: [] };
  runGo('bj');
}

function plcAns(ok: boolean) {
  const run = inG(PLACE);
  if (!run) return;
  run.p.push(ok ? 1 : 0);
  const u = Math.floor(run.i / 2);
  if (u < 6) {
    const r = (run.res[u] = run.res[u] || [0, 0]);
    r[1]++;
    if (ok) r[0]++;
  }
  run.i++;
  parts.shell.dayUI();
}

export function plcEnd() {
  const { res } = PLACE as Placement;
  PLACE = null;
  PATH.plc = 1;
  for (let u = 0; u < 6; u++) {
    if (res[u] && res[u][0] === res[u][1]) {
      if (!PATH.done.includes(u)) PATH.done.push(u);
    } else break;
  }
  PATH.u = 0;
  while (PATH.done.includes(PATH.u) && PATH.u < 6) {
    PATH.u++;
  }
  savePath();
  xmod(placed, { u: PATH.u, name: UNITS[PATH.u].n });
  parts.shell.dayUI();
}

/* 3 minutes of questions. end: when it is over. combo: right in a row */
interface Storm {
  g: string;
  end: number;
  n: number;
  c: number;
  combo: number;
  coins: number;
}
export let STORM: Storm | null = null;
/* 3 lives */
interface Sudden {
  g: string;
  run: number;
  lives: number;
}
let SUD: Sudden | null = null;

function gateOff() {
  PTPEND = false;
  PTG = '';
  ptWaitSet(false);
}

export function stormStart(g: string) {
  xclose();
  runClear();
  STORM = { g, end: Date.now() + 180000, n: 0, c: 0, combo: 0, coins: 0 };
  runGo(g);
  stormTick(STORM);
}

function stormTick(s: Storm) {
  if (STORM !== s) return;
  if (parts.shell.NAV.g !== s.g || parts.shell.NAV.v !== 'prac' || PTW || !$('xmod').hidden) {
    s.end += 250;
    setTimeout(stormTick, 250, s);
    return;
  }
  const left = Math.max(0, s.end - Date.now());
  parts.shell.dayUI();
  if (left <= 0) {
    stormEnd();
    return;
  }
  setTimeout(stormTick, 250, s);
}

function stormAns(ok: boolean) {
  const s = inG(STORM);
  if (!s) return false;
  const bj = s.g === 'bj';
  const tb = document.querySelector(`${bj ? '#s_bd' : '#s_rq'} .dtbl`) as HTMLElement;
  s.n++;
  if (ok) {
    s.c++;
    s.combo++;
    s.coins += parts.shell.pr(2);
    if (s.combo % 5 === 0) s.end += 5000;
  } else {
    s.combo = 0;
    s.end -= 10000;
  }
  fbOn(bj ? 'fbw' : 'qfbw', !ok);
  tb.classList.remove('fg', 'fr');
  tb.getBoundingClientRect(); /* so the flash starts again */
  tb.classList.add(ok ? 'fg' : 'fr');
  const next = () => {
    if (STORM !== s) return;
    if (bj) {
      newDrill();
      drShow();
    } else newQ();
  };
  setTimeout(next, ok ? 220 : 1300);
  parts.shell.dayUI();
  return true;
}

function pbSave(k: string, g: string, v: number) {
  k = pbKey(k, g);
  const best = app.PB[k] || 0;
  if (v > best) {
    app.PB[k] = v;
    ls('ct_pb', app.PB);
  }
  return { isNew: v > best, was: best };
}

function stormEnd() {
  const s = STORM as Storm;
  STORM = null;
  if (s.g === 'bj') {
    const dst = parts.shell.dh();
    dst.st = Math.max(dst.st || 0, s.c);
    parts.shell.dhSave();
  }
  if (s.c > (app.PB[pbKey('storm', s.g)] || 0)) parts.shell.celebrate();
  const bt = pbSave('storm', s.g, s.c);
  fbOn('fbw', false);
  fbOn('qfbw', false);
  xmod(stormOver, { g: s.g, right: s.c, of: s.n, coins: s.coins, best: bt });
  if (s.coins) {
    setTimeout(() => {
      reward(s.coins, 'Storm', document.querySelector('#xmod .xb'));
    }, 300);
  }
  parts.shell.dayUI();
}

export function sudStart(g: string) {
  xclose();
  runClear();
  SUD = { g, run: 0, lives: 3 };
  runGo(g);
}

function sudAns(ok: boolean) {
  const d = inG(SUD);
  if (!d) return;
  if (ok) d.run++;
  else d.lives--;
  parts.shell.dayUI();
  if (d.lives <= 0) {
    setTimeout(() => {
      if (SUD === d) sudEnd();
    }, 900);
  }
}

function sudEnd() {
  const d = SUD as Sudden;
  SUD = null;
  fbOn('fbw', false);
  fbOn('qfbw', false);
  xmod(sudOver, { g: d.g, title: d.lives > 0 ? 'Run over' : 'Out of lives', run: d.run, best: pbSave('sudden', d.g, d.run) });
  parts.shell.dayUI();
}

export function lockPick() {
  xmod(lock);
}

/* ---------- Practice: a hub, then one run at a time ---------- */
/* a set of 10. m: which drill. u: the dealer's card, if that is locked. n: answered. c: right. p: each answer, 1 or 0. pop: its popup has been shown */
interface SetRun {
  m: string;
  u: number;
  n: number;
  c: number;
  coins: number;
  p: number[];
  pop?: number;
}
/* the set of 10 in progress in each game */
export const SETS: Record<string, SetRun | null> = { bj: null, rl: null };
export const RPATH: { u: number; done: number[] } = { u: 0, done: [] };

const RUNITS: Unit[] = [
  {
    n: 'Payouts',
    m: 'pay',
    r() {
      return [
        'Straight 35 to 1, split 17, street 11, corner 8, six line 5.',
        'Dozens and columns 2 to 1. Red, odd and high 1 to 1.',
        'Add up the wins, then take off the bets that lost.',
        SET.partage ? 'Zero gives half back on 1 to 1 bets.' : 'Zero loses every 1 to 1 bet.',
      ];
    },
  },
  {
    n: 'Odds',
    m: 'odds',
    r: [
      "A bet's chance is its numbers out of 37.",
      'One number 2.7%, a dozen 32.4%, red 48.6%.',
      'A bet with fewer numbers pays more, but wins less often.',
    ],
  },
  {
    n: 'Check the croupier',
    m: 'croup',
    r: [
      'Work out each winning chip, then add them up.',
      'A chip on a line or corner covers every number it touches.',
      "Your stake stays yours, so don't count it as winnings.",
    ],
  },
  {
    n: 'Call bets',
    m: 'call',
    r: [
      'Neighbours: a number and 2 each side, 5 chips.',
      'Voisins: 17 numbers round zero, 9 chips.',
      'Tiers: the 12 opposite, 6 chips. Orphelins: the 8 left, 5 chips.',
    ],
  },
  { n: 'Full quiz', m: 'mix', r: ['Everything together, like a real table.', 'Take your time: right first, fast later.'] },
];

/* a drill: its key, its name, and what its tile shows, as cards or as words */
const DRILLS: Record<string, [k: string, name: string, shows?: string[] | string][]> = {
  bj: [
    ['smart', 'Smart mix', ['A', '8']],
    ['all', 'Real mix', ['K', '5']],
    ['hard', 'Hard', ['10', '6']],
    ['soft', 'Soft', ['A', '7']],
    ['pairs', 'Pairs', ['8', '8']],
    ['nopeek', 'No peek', ['?', '10']],
    ['lock', 'Dealer card', ['6']],
    ['weak', 'Mistakes'],
  ],
  rl: [
    ['mix', 'Mixed quiz', '32'],
    ['pay', 'Payouts', '35:1'],
    ['odds', 'Odds', '2.7%'],
    ['croup', 'Croupier', '£?'],
    ['call', 'Call bets', '9 chips'],
    ['weak', 'Mistakes'],
  ],
};

export function inG<T extends { g: string }>(x: T | null): T | null {
  return x && x.g === parts.shell.NAV.g ? x : null;
}

export function special() {
  return parts.shell.WARM || inG(UNIT) || inG(PLACE) || inG(STORM) || inG(SUD);
}

export function setFull() {
  const s = SETS[parts.shell.NAV.g];
  return !special() && s && s.n >= 10;
}

function drillMode(g: string): string {
  const set = SETS[g];
  if (set && !parts.shell.WARM && ![UNIT, PLACE, STORM, SUD].some(x => x?.g === g)) return set.m;
  return g === 'bj' ? 'smart' : 'mix';
}

export function pathOf(g: string): { U: Unit[]; P: { u: number; done: number[] } } {
  return g === 'rl' ? { U: RUNITS, P: RPATH } : { U: UNITS, P: PATH };
}

function savePath() {
  ls('ct_path', PATH);
  ls('ct_rpath', RPATH);
}

/* mistakes: blackjack hands due again, roulette questions not yet right 3 times running */
function mistakes(g: string) {
  if (g === 'rl') {
    return Object.keys(RQW)
      .filter(k => RQW[k][1] > 0 && RQW[k][2] < 3)
      .sort((a, b) => RQW[b][1] - RQW[a][1]);
  }
  const td = today();
  return weakKeys()
    .filter(k => SR[k].d <= td)
    .sort((a, b) => SR[b].m - SR[a].m);
}

export const hasMistakes = (g: string) => mistakes(g).length > 0;

function keyLabel(k: string) {
  const p = k.split('|');
  const n = +p[0].slice(1);
  const t = p[0][0];
  const vs = ` vs ${uLbl(+p[1])}`;
  if (t === 'P') return `${uLbl(n)},${uLbl(n)}${vs}`;
  let total = String(n);
  if (n === 8) total = '≤8';
  if (n === 17 && t === 'H') total = '17+';
  return (t === 'S' ? 'Soft ' : 'Hard ') + total + vs;
}

export function runClear() {
  UNIT = PLACE = STORM = SUD = null;
}

function runGo(g: string) {
  parts.shell.NAV.g = g;
  parts.shell.NAV.v = 'prac';
  parts.shell.show();
  gateOff();
  fbOn('fbw', false);
  fbOn('qfbw', false);
  if (g === 'bj') {
    newDrill();
    drShow();
    dealSnd();
  } else {
    Q = null;
    newQ();
  }
  PQ.t = Date.now();
  parts.shell.dayUI();
  haptic('tap');
}

export function saveSets() {
  ls('ct_setc', SETS);
}

export function begin(g: string, m: string, u?: number) {
  runClear();
  SETS[g] = { m, u: u || 0, n: 0, c: 0, coins: 0, p: [] };
  saveSets();
  runGo(g);
}

export function runStop() {
  if (inG(STORM)) {
    stormEnd();
    return;
  }
  if (inG(SUD)) {
    sudEnd();
    return;
  }
  runClear();
  SETS[parts.shell.NAV.g] = null;
  saveSets();
  fbOn('fbw', false);
  fbOn('qfbw', false);
  parts.shell.dayUI();
}

function setTick(ok: boolean, coins: number) {
  const g = parts.shell.NAV.g;
  const s = SETS[g];
  if (special() || !s || s.n >= 10) return;
  s.n++;
  s.p.push(ok ? 1 : 0);
  if (ok) {
    s.c++;
    s.coins += coins;
  }
  saveSets();
  parts.shell.dayUI();
  if (s.n >= 10) {
    setTimeout(() => {
      setPop(g);
    }, 900);
  }
}

export function setPop(g: string) {
  const s = SETS[g];
  if (!s || s.n < 10 || s.pop) return;
  s.pop = 1;
  const n = mistakes(g).length;
  xauto(setOver, { g, name: drillName(g), right: s.c, coins: s.coins, left: n });
}

function drillName(g: string) {
  const s = SETS[g];
  const m = drillMode(g);
  if (m === 'weak') return 'Fix mistakes';
  if (s && m === 'lock') return `Dealer shows ${uLbl(s.u)}`;
  return (DRILLS[g].find(x => x[0] === m) as string[])[1];
}

function pbKey(k: string, g: string) {
  return g === 'rl' ? `r${k}` : k;
}

/* the best Storm or Sudden death, at whichever game it was */
export function gameBest(k: string): number {
  return Math.max(app.PB[pbKey(k, 'bj')] || 0, app.PB[pbKey(k, 'rl')] || 0);
}

export function chalPop(k: string) {
  xmod(challenge, { g: parts.shell.NAV.g, storm: k === 'storm', best: app.PB[pbKey(k, parts.shell.NAV.g)] });
}

/* a dot for each question of a run: right, wrong, the current one, or still to come */
function pips(p: number[], n: number) {
  return Array.from({ length: n }, (_, i) => {
    if (i < p.length) return p[i] ? 'y' : 'n';
    return i === p.length ? 'c' : '';
  });
}

/* the slim bar during a run */
function runBar() {
  const at = inG(PLACE);
  const u = inG(UNIT);
  const s = inG(STORM);
  const d = inG(SUD);
  const o: any = { stop: !parts.shell.WARM, hot: Math.max(0, parts.shell.HOT), gold: parts.shell.GOLD, goal: goalNow() };
  const warm = parts.shell.WARM;
  if (warm) {
    o.title = 'Warm-up';
    o.pips = pips((warm as { p: number[] }).p, 13);
  } else if (u) {
    o.title = `Unit ${u.u + 1}: ${pathOf(u.g).U[u.u].n}`;
    o.pips = pips(u.p, 10);
  } else if (at) {
    o.title = 'Placement';
    o.pips = pips(at.p, at.keys.length);
  } else if (s) {
    const l = Math.ceil(Math.max(0, s.end - Date.now()) / 1000);
    o.title = '⚡ Storm';
    o.hurry = l <= 10;
    o.text = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')} · ${s.c} right`;
  } else if (d) {
    o.title = '💀 Sudden death';
    o.lives = Math.max(0, d.lives);
    o.text = ` · ${d.run} right`;
  } else {
    o.title = drillName(parts.shell.NAV.g);
    o.pips = pips((SETS[parts.shell.NAV.g] as SetRun).p, 10);
  }
  return o;
}

function goalNow() {
  return { done: parts.shell.DAY.cd === today() ? parts.shell.DAY.cnt : 0, goal: parts.shell.DAY.goal };
}

/* the hub */
function coinSum() {
  return app.PCOINS.reduce((t, c) => t + c.a, 0);
}

export function bankCoins(from?: Element | null) {
  const a = coinSum();
  if (!a) return;
  app.PCOINS = [];
  ls('ct_coins', app.PCOINS);
  renderCoins();
  reward(a, 'Coins', from);
  pracUI();
}

/* the big button: fix your mistakes if there are any, or a mixed set */
function hubHero(g: string, mis: string[]) {
  const n = mis.length;
  const bj = g === 'bj';
  const go = `Start 10 ${bj ? 'hands' : 'questions'}`;
  if (n) {
    const first = mis.slice(0, 2).map(bj ? keyLabel : String);
    return {
      v: 'weak',
      t: `Fix ${n}${n === 1 ? ' mistake' : ' mistakes'}`,
      go,
      cards: bj ? kCards(mis[0].split('|')[0]).map(uLbl) : null,
      s: first.join(', ') + (n > 2 ? ' and more' : ''),
    };
  }
  if (bj) return { v: 'smart', t: 'Smart mix', go, cards: ['A', '8'], s: 'Weak spots and tricky hands' };
  return { v: 'mix', t: 'Mixed quiz', go, cards: null, s: 'Payouts, odds and call bets' };
}

function hub() {
  const g = parts.shell.NAV.g;
  const o = pathOf(g);
  const U = o.U;
  const P = o.P;
  const all = P.done.length >= U.length;
  const mis = mistakes(g);
  const wait = coinSum();
  return {
    goal: goalNow(),
    wait: wait ? gbp(wait).replace('.00', '') : '',
    streak: parts.shell.curStreak(),
    streakOn: parts.shell.DAY.last === today(),
    times: parts.shell.coinMult(),
    timed: Date.now() < parts.shell.DAY.dbl,
    hero: hubHero(g, mis),
    three: g === 'rl',
    learn: {
      k: all ? 'path' : 'ustart',
      v: P.u,
      t: all ? 'Path complete' : U[P.u].n,
      s: all ? 'Tap to go over any unit' : `Unit ${P.u + 1} of ${U.length}`,
      dots: U.map((_, i) => unitLook(P, i)),
    },
    drills: DRILLS[g]
      .filter(x => x[0] !== 'nopeek' || !app.RULES.peek)
      .map(x => {
        const w = x[0] === 'weak';
        return { v: x[0], t: x[1], off: w && !mis.length, n: w ? mis.length || '✓' : x[2], cards: !w && g === 'bj' ? x[2] : null };
      }),
    challenges: [
      ['storm', 'Storm', '3 minutes'],
      ['sudden', 'Sudden death', '3 lives'],
    ].map(x => ({ v: x[0], t: x[1], s: x[2], best: app.PB[pbKey(x[0], g)] })),
    after: arcadeRow(),
  };
}

export const head = new Screen();

export function running() {
  return !!(special() || SETS[parts.shell.NAV.g]);
}

export function topNow() {
  return running() ? { run: runBar() } : { hub: hub() };
}

export function pracUI() {
  $(parts.shell.NAV.g === 'bj' ? 's_bd' : 's_rq').classList.toggle('ishub', !running());
  head.redraw();
  arcadeNews();
}

export function wkStat(pre: string[]) {
  let n = 0;
  let m = 0;
  Object.keys(WK).forEach(k => {
    if (pre.some(p => k.startsWith(`${p}|`))) {
      n += WK[k][0];
      m += WK[k][1];
    }
  });
  return [n, n ? (n - m) / n : 0];
}

export function mastPct() {
  let c = 0;
  ALLK.forEach(k => {
    if (mastered(k)) c++;
  });
  return c / ALLK.length;
}

/* croupier payout drill */
export let QKEY = '';

export function qkSet(v: string) {
  QKEY = v;
  quiz.redraw();
}

// ---------- weak-spot tracking
/* by chart square: times asked, times wrong, right in a row */
export const WK: Record<string, number[]> = ls('ct_wk') || {};
/* when each square is due again. b: how well it is known, 0 to 4. d: the day it is due. n: times asked. m: times wrong */
export const SR: Record<string, { b: number; d: number; n: number; m: number }> = ls('ct_sr') || {};

/* days until a square is asked again, by how well it is known */
const SRI = [0, 1, 3, 7, 14];

export function today() {
  const d = new Date();
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}

/* every square of the chart */
const ALLK = (function () {
  const a: string[] = [];
  UPS.forEach(u => {
    for (let t = 8; t <= 17; t++) {
      a.push(`H${t}|${u}`);
    }
    for (let t = 13; t <= 20; t++) {
      a.push(`S${t}|${u}`);
    }
    for (let t = 1; t <= 10; t++) {
      a.push(`P${t}|${u}`);
    }
  });
  return a;
})();

function srRec(k: string, ok: boolean) {
  const e = SR[k] || (SR[k] = { b: 0, d: 0, n: 0, m: 0 });
  const td = today();
  e.n++;
  if (!ok) {
    e.m++;
    e.b = 0;
    e.d = td;
  } else if (e.d <= td) {
    e.b = Math.min(4, e.b + 1);
    e.d = td + SRI[e.b];
  }
  ls('ct_sr', SR);
}

function srDue() {
  const td = today();
  return Object.keys(SR).filter(k => SR[k].d <= td && (SR[k].b > 0 || SR[k].m > 0));
}

function srUnseen() {
  return ALLK.filter(k => !SR[k]);
}

export function mastered(k: string) {
  return SR[k] && SR[k].b >= 2;
}

function cellKey(vals: number[], up: number) {
  let h = 0;
  let a = false;
  vals.forEach(v => {
    h += v;
    if (v === 1) a = true;
  });
  const s = a && h + 10 <= 21;
  const t = s ? h + 10 : h;
  if (vals.length === 2 && vals[0] === vals[1]) return `P${vals[0]}|${up}`;
  if (s) return t >= 13 && t <= 20 ? `S${t}|${up}` : null;
  if (t <= 8) return `H8|${up}`;
  if (t >= 17) return `H17|${up}`;
  return `H${t}|${up}`;
}

export function rec(vals: number[], up: number, a: string, o: Moves, bst: string) {
  const k = cellKey(vals, up);
  if (!k) return;
  const wrong = a !== bst && o[bst] - o[a] >= 0.005;
  const e = WK[k] || (WK[k] = [0, 0, 0]);
  e[0]++;
  if (wrong) {
    e[1]++;
    e[2] = 0;
  } else e[2]++;
  srRec(k, !wrong);
  const de = parts.shell.dh();
  de.bn++;
  if (!wrong) de.bc++;
  de.bx += Math.max(0, o[bst] - o[a]) * 10;
  parts.shell.dhSave();
  ls('ct_wk', WK);
  app.chartDirty = true;
}

function weakKeys() {
  return Object.keys(SR).filter(k => SR[k].m > 0 && SR[k].b < 2 && WK[k]);
}

// ---------- blackjack practice (drill)
(function () {
  let sc = ls('ct_setc') || {};
  /* older versions saved one set for both games */
  if (sc.n) {
    sc = {
      bj: {
        m: 'smart',
        u: 0,
        n: sc.n,
        c: sc.c,
        coins: sc.coins,
        p: Array.from({ length: sc.n }, (_, i) => (i < sc.c ? 1 : 0)),
      },
    };
  }
  ['bj', 'rl'].forEach(g => {
    const x = sc[g];
    if (x && x.n < 10 && Array.isArray(x.p) && DRILLS[g].some(d => d[0] === x.m)) {
      SETS[g] = x;
    }
  });
})();

/* your score at blackjack practice. n: answered. c: right. st: in a row. bs: the best row. cost: what the mistakes cost */
export const DS: { c: number; n: number; st: number; cost?: number; bs?: number; pst?: number; pbs?: number } = { c: 0, n: 0, st: 0, cost: 0, ...ls('ct_t') };

export function drEval() {
  const v = app.DR.p.map((c: TableCard) => rv(c.r));
  app.DR.o = Engine(rv(app.DR.d.r), app.RULES, app.RULES.peek, v).options(v);
  app.DR.best = bestAct(app.DR.o);
}

/* how much better the best move is than the next */
function margin(o: Moves) {
  const a = Object.values(o).sort((x, y) => y - x);
  return a.length > 1 ? a[0] - a[1] : 1;
}

/* a hand for a chart square, such as H16|10 */
function genFromKey(k: string) {
  const p = k.split('|');
  const t = p[0][0];
  const n = +p[0].slice(1);
  const up = +p[1];
  let a, b;
  if (t === 'P') {
    a = b = n;
  } else if (t === 'S') {
    a = 1;
    b = n - 11;
  } else if (n <= 8) {
    const q = [
      [2, 6],
      [3, 5],
      [2, 5],
    ][rnd(3)];
    a = q[0];
    b = q[1];
  } else if (n >= 17) {
    a = 10;
    b = 7;
  } else {
    do {
      a = 2 + rnd(9);
      b = n - a;
    } while (b < 2 || b > 10 || a === b);
  }
  return { p: [mk(rankOf(a)), mk(rankOf(b))], d: mk(rankOf(up)) };
}

function rndUp() {
  return rv(RK[rnd(13)]);
}

/* the last few squares asked, so none comes back at once */
let RECENT: string[] = []; // the tests empty it

function dealKey(k: string) {
  app.DR = genFromKey(k);
  drEval();
}

export function newDrill() {
  PTPEND = false;
  const LOCKU = SETS.bj ? SETS.bj.u : 0;
  if (UNIT?.g === 'bj') {
    dealKey(unitPick(UNIT.u));
    return;
  }
  if (PLACE) {
    dealKey(PLACE.keys[Math.min(PLACE.i, PLACE.keys.length - 1)]);
    return;
  }
  let m = drillMode('bj');
  let tries = 0;
  if (m === 'weak') {
    let wk = mistakes('bj');
    if (!wk.length) {
      wk = weakKeys();
    }
    wk = wk.filter(k => !RECENT.includes(k));
    if (wk.length) {
      dealKey(wk[rnd(Math.min(wk.length, 4))]);
      return;
    }
    /* no mistake to repeat yet: fill the set from the smart mix */
    m = 'smart';
  }
  if (m === 'lock' && LOCKU) {
    const lk = ALLK.filter(k => +k.split('|')[1] === LOCKU && k !== `H17|${LOCKU}` && k !== `H8|${LOCKU}`);
    const ld = lk.filter(k => SR[k] && SR[k].d <= today() && !RECENT.includes(k));
    const pk = ld.length && rnd(2) ? ld[rnd(ld.length)] : lk[rnd(lk.length)];
    dealKey(pk);
    return;
  }
  if (m === 'smart') {
    const du = srDue().filter(k => !RECENT.includes(k));
    const un = srUnseen();
    const r = rnd(100);
    if (du.length && r < 65) {
      du.sort((a, b) => SR[a].b - SR[b].b);
      const pick = du[rnd(Math.min(du.length, 4))];
      dealKey(pick);
      return;
    }
    if (un.length && r < 85) {
      dealKey(un[rnd(un.length)]);
      return;
    }
    m = 'tricky';
  }
  if (m === 'nopeek') {
    const nk = ['H11|10', 'H11|1', 'P8|10', 'P8|1', 'P1|1', 'H10|10', 'H10|1', 'H11|9', 'P8|9', 'P1|10'];
    dealKey(nk[rnd(nk.length)]);
    return;
  }
  if (m === 'pairs') {
    dealKey(`P${1 + rnd(10)}|${rndUp()}`);
    return;
  }
  if (m === 'soft') {
    dealKey(`S${13 + rnd(8)}|${rndUp()}`);
    return;
  }
  do {
    app.DR = { p: [mk(RK[rnd(13)]), mk(RK[rnd(13)])], d: mk(RK[rnd(13)]) };
    const t = info(app.DR.p);
    if (t.t === 21) continue;
    drEval();
    const pr = isPair(app.DR.p);
    if (m === 'hard') {
      if (t.soft || pr || t.t < 8 || (t.t >= 17 && rnd(3))) continue;
      break;
    }
    if (m !== 'tricky') break;
    if (!t.soft && !pr && (t.t <= 8 || t.t >= 17)) continue;
    if (t.soft && t.t >= 20) continue;
    if (margin(app.DR.o) < 0.25 || app.DR.best === 'D' || app.DR.best === 'P') break;
  } while (++tries < 400);
}

/* what the question is worth. t: when it was asked. lk: the chart was looked at, which halves it. amt: the prize, once it is fixed */
export let PQ: { t: number; lk: boolean; amt: number | null } = { t: Date.now(), lk: false, amt: null };

export let PTW = false;

export const cover = new Screen();
let COVER: { on: boolean; resume: boolean } | null = null;

export function coverNow() {
  return COVER;
}

export function ptWaitSet(on: boolean) {
  PTW = on;
  document.body.classList.toggle('ptwait', on);
  if (on) {
    const run = special() || SETS[parts.shell.NAV.g];
    COVER = { on: true, resume: !!run && 'p' in run && run.p.length > 0 };
  } else if (COVER) COVER = { ...COVER, on: false };
  cover.redraw();
}

function ptDone() {
  if (parts.shell.NAV.g === 'bj') return !!app.DR?.locked;
  return !!Q?.done;
}

/* the game whose cover is up, and whether lifting it asks a new question */
let PTG = '';
let PTPEND = false;

export function ptGate() {
  if (inG(STORM) || inG(SUD) || ptDone() || !(special() || SETS[parts.shell.NAV.g])) return;
  if (PTW && PTG === parts.shell.NAV.g) return;
  PTG = parts.shell.NAV.g;
  PTW = true;
  PTPEND = true;
  if (parts.shell.NAV.g === 'bj') {
    SAID.can = () => true;
    drill.redraw();
  } else {
    QSAID.blank = true;
    quiz.redraw();
  }
  ptWaitSet(true);
}

export function ptGo() {
  const pend = PTPEND;
  PTPEND = false;
  PTG = '';
  ptWaitSet(false);
  if (pend) {
    if (parts.shell.NAV.g === 'bj') {
      newDrill();
      drShow();
    } else {
      newQ();
    }
  }
  if (parts.shell.NAV.g === 'bj' && parts.shell.NAV.v === 'prac') {
    dealSnd();
  }
  PQ.t = Date.now();
  if (app.DR && !app.DR.locked) {
    app.DR.t0 = performance.now();
  }
  haptic('tap');
}

function ptReset() {
  PQ = { t: Date.now(), lk: false, amt: null };
}

function ptFrac() {
  if (PTW) return 1;
  const e = (Date.now() - PQ.t) / 1000;
  return Math.max(0, 1 - 0.25 * Math.floor(e / 5));
}

function ptAmt(base: number) {
  if (PQ.amt === null) {
    let a = base * ptFrac();
    if (PQ.lk) {
      a /= 2;
    }
    PQ.amt = Math.max(0.25, Math.round(a * 4) / 4);
  }
  return PQ.amt;
}

export function ptBar() {
  document.querySelectorAll<HTMLElement>('.ptbar>i').forEach(i => {
    let f = PQ.amt === null ? ptFrac() : 0;
    if (PQ.lk) {
      f /= 2;
    }
    i.style.width = `${Math.max(f > 0 ? 6 : 0, f * 100)}%`;
  });
}

/* `hand` draws the cards and `drill` the rest, so an answer never touches a card that is still sliding in */
export const hand = new Screen();
export const drill = new Screen();

/* what the coach says, which moves are open, and the words on the next button */
let SAID: { look: string; html: string; can: (move: string) => boolean; next: string } = {
  look: 'fb',
  html: 'Pick the best play.',
  can: () => true,
  next: '',
};

export function handNow() {
  return app.DR && { dealer: faces([app.DR.d]), mine: faces(app.DR.p), total: parts.blackjack.tl(app.DR.p) };
}

export function drillNow() {
  return { ...SAID };
}

export function drShow() {
  ptReset();
  const o = app.DR.o;
  SAID = {
    look: 'fb',
    html: app.DR.p.length > 2 ? 'Hand continues. Pick the best play.' : `Dealer shows ${upName(rv(app.DR.d.r))}. Pick the best play.`,
    can: a => o[a] !== undefined,
    next: '',
  };
  hand.redraw();
  drill.redraw();
  fbOn('fbw', false);
  app.DR.locked = false;
  app.DR.t0 = performance.now();
  (document.querySelector('#s_bd .dtbl') as HTMLElement).classList.toggle('golden', parts.shell.GOLD);
}

export function drUpd() {
  ls('ct_t', DS);
}
/* a Sudden death run that is over, though its popup is still to come */
function outOfLives() {
  const run = inG(SUD);
  return !!run && run.lives <= 0;
}

type Score = typeof DS;
/* what a right answer earns now, with every fifth in a row worth more. `score` is DS or RQ */
function ptEarn(score: Score) {
  return ptAmt(parts.shell.pr(score.st % 5 === 0 ? 12 : 2) * parts.shell.evMult());
}
function earned(amount: number) {
  const times = parts.shell.coinMult() * parts.shell.evMult();
  const more = times > 1 ? ` (×${times})` : '';
  return `<span class="rwd">+${pTxt(amount)}${more}</span>`;
}

/* a hand answered, in a drill or in an After hours game. True if it puts a mistake right */
export function tallyHand(cards: number[], up: number, a: string, o: Moves, best: string, ok: boolean) {
  const fixed = ok && mistakes('bj').includes(cellKey(cards, up) as string);
  rec(cards, up, a, o, best);
  DS.n++;
  if (ok) {
    DS.c++;
    DS.st++;
    DS.bs = Math.max(DS.bs || 0, DS.st);
  } else {
    DS.st = 0;
    DS.cost = (DS.cost || 0) + (o[best] - o[a]) * 10;
  }
  drUpd();
  return fixed;
}

/* the same for a roulette question of this kind, saved under this key */
export function tallyQuiz(cat: string, key: string, ok: boolean) {
  RQ.n++;
  const tc = (RQT[cat] = RQT[cat] || [0, 0]);
  tc[0]++;
  if (ok) {
    tc[1]++;
  }
  const wk = (RQW[key] = RQW[key] || [0, 0, 0]);
  wk[0]++;
  if (ok) wk[2]++;
  else {
    wk[1]++;
    wk[2] = 0;
  }
  ls('ct_rqt', RQT);
  ls('ct_rqw', RQW);
  const dq = parts.shell.dh();
  dq.qn++;
  if (ok) {
    dq.qc++;
  }
  parts.shell.dhSave();
  if (ok) {
    RQ.c++;
    RQ.st++;
    RQ.bs = Math.max(RQ.bs, RQ.st);
  } else {
    RQ.st = 0;
  }
  if (cat === 'pay') {
    RQ.pst = ok ? (RQ.pst || 0) + 1 : 0;
    RQ.pbs = Math.max(RQ.pbs || 0, RQ.pst);
  }
  qUpd();
  return ok && wk[1] > 0 && wk[2] === 3;
}

/* everything an answer counts towards, in both games, and its reward. `from` is the box the coins fly out of. False when a storm has already moved on */
function answered(ok: boolean, score: Score, amount: number, from: string, fixed: boolean) {
  arcadeCount(ok, !PQ.lk && Date.now() - PQ.t < 3000, fixed);
  const fifth = score.st % 5 === 0;
  const right = fifth ? 'win' : 'good';
  const DAY = parts.shell.DAY;
  setTimeout(() => {
    haptic(ok ? right : 'bad');
    sfx(ok ? 'good' : 'bad');
  }, 30);
  unitAns(ok);
  parts.shell.warmStep(ok);
  if (ok) parts.shell.goalTick();
  if (stormAns(ok)) return false;
  sudAns(ok);
  parts.shell.evUse(ok);
  if (ok && DAY.dw !== today() && DAY.cd === today() && DAY.cnt >= 5 && !special()) setTimeout(parts.shell.dailyWheel, 1000);
  else {
    parts.shell.evCheck(ok);
    parts.shell.nudge();
  }
  setTick(ok, ok ? amount : 0);
  if (!ok) return true;
  if (SET.xcol === 'on') addCoin(amount);
  else reward(amount, fifth ? `🔥 ${score.st} in a row` : '', $(from));
  return true;
}

export function drAnswer(a: string) {
  if (app.DR.locked || PTW || outOfLives()) return;
  app.DR.locked = true;
  const o = app.DR.o;
  const loss = o[app.DR.best] - o[a];
  const close = loss < 0.005;
  const ok = a === app.DR.best || close;
  const up = rv(app.DR.d.r);
  const mine = app.DR.p.map((c: TableCard) => rv(c.r));
  const fixed = tallyHand(mine, up, a, o, app.DR.best, ok);
  const rk0 = cellKey(mine, up);
  if (rk0) {
    RECENT.push(rk0);
    if (RECENT.length > 6) RECENT.shift();
  }
  let head = `<b class="b">✗ Best play: ${NAME[app.DR.best]}</b> <span class="b">(your pick costs ~£${(loss * 10).toFixed(2)} per £10)</span>`;
  if (a === app.DR.best) head = `<b class="g">✓ ${NAME[app.DR.best]}</b>`;
  else if (close) head = `<b class="g">Close call.</b> ${NAME[app.DR.best]} is a hair better, ${NAME[a]} is fine.`;
  const dt = app.DR.t0 ? (performance.now() - app.DR.t0) / 1000 : 0;
  head += `<span class="dtm${dt <= 3 ? ' f' : ''}">${dt.toFixed(1)}s</span>`;
  const ramt = ptEarn(DS);
  if (ok) {
    head += earned(ramt);
  }
  SAID.look = `fb ${ok ? 'good' : 'bad'}`;
  SAID.html =
    `${head}<div class="note" style="color:var(--ink)">${parts.blackjack.why(app.DR.p, up, app.DR.best)}</div>` +
    parts.blackjack.evMaybe(o, app.DR.best, 10, a);
  SAID.can = () => false;
  SAID.next = 'Next hand';
  app.DR.next = null;
  if (a === 'H' && app.DR.best === 'H' && !inG(UNIT) && !inG(PLACE) && !parts.shell.WARM) {
    const np = app.DR.p.concat([parts.blackjack.draw()]);
    const t = info(np);
    if (t.t < 21) {
      app.DR.next = np;
      SAID.next = 'Next card';
    } else {
      SAID.html += `<div class="note">Next card: ${np[np.length - 1].r} → ${t.t > 21 ? 'bust' : '21'}.</div>`;
    }
  }
  drill.redraw();
  fbOn('fbw', true);
  plcAns(ok);
  if (answered(ok, DS, ramt, 'fb', fixed) && ok && DS.st % 5 === 0) {
    parts.shell.celebrate();
  }
}

// ---------- roulette practice (quiz)
export const RQ: Score & { bs: number } = { c: 0, n: 0, st: 0, bs: 0, ...ls('ct_rq') };
export let Q: Question | null = null;
/* asked and right, by kind of question. Then asked, wrong and right in a row, by question */
const RQT: Record<string, number[]> = ls('ct_rqt') || {};
let RQW: Record<string, number[]> = ls('ct_rqw') || {};

export function qUpd() {
  ls('ct_rq', RQ);
}

export const quiz = new Screen();
let QSAID: { look: string; html: string; blank: boolean; pick: string | null } = { look: 'fb', html: 'Pick an answer.', blank: false, pick: null };

/* `blank` is the question waiting under its cover: the answers would give it away */
export function quizNow() {
  const { blank } = QSAID;
  const done = !!Q?.done;
  return {
    html: Q ? Q.html : '',
    keypad: !!Q?.kp && !blank,
    typed: QKEY,
    look: QSAID.look,
    said: QSAID.html,
    done,
    locked: blank || done,
    answers: blank ? [1, 2, 3, 4].map((): Answer => ({ look: '' })) : (Q?.opts || []).map((t): Answer => ({ t, look: done ? answerLook(t) : '' })),
  };
}

interface Answer {
  t?: string;
  look: string;
}

/* once a question is answered: the right one, and yours if it was wrong */
function answerLook(t: string) {
  if (t === Q?.ans) return ' right';
  return t === QSAID.pick ? ' wrong' : '';
}

export function newQ() {
  PTPEND = false;
  ptReset();
  const last = Q?.key;
  let m = drillMode('rl');
  if (UNIT?.g === 'rl') m = RUNITS[UNIT.u].m as string;
  if (parts.shell.WARM) m = 'pay';
  if (m === 'weak') {
    const wk = mistakes('rl').filter(k => k !== last);
    let t = 0;
    do {
      Q = qMake(wk.length ? qCat(wk[rnd(wk.length)]) : 'mix');
    } while (wk.length && !wk.includes(Q.key as string) && ++t < 300);
  } else {
    Q = qMake(m);
  }
  Q.done = false;
  QSAID = { look: 'fb', html: 'Pick an answer.', blank: false, pick: null };
  QKEY = '';
  quiz.redraw();
  $('qcard').classList.toggle('golden', parts.shell.GOLD);
  fbOn('qfbw', false);
}

function qBad(q: Question) {
  return `<b class="b">✗ It's ${q.kp ? '£' : ''}${q.ans}.</b> `;
}

function qExp(q: Question) {
  if (SET.detail === 'short') return '';
  const edge = 'Maths: 37 pockets, but every bet pays as if there were 36. Each £1 comes back as 36/37 = 97.3p on average: a 2.7% house edge.';
  const mx = SET.detail === 'maths' ? `<br><small>${q.mx || edge}</small>` : '';
  return `<div class="note" style="color:var(--ink)">${q.exp}${mx}</div>`;
}

export function hdet(a: string, b: string, c: string) {
  const d = SET.detail || 'why';
  return a + (d === 'short' ? '' : ` ${b}`) + (d === 'maths' ? ` ${c}` : '');
}

export function qAnswer(v: string) {
  const q = Q as Question;
  if (q.done || outOfLives()) return;
  q.done = true;
  const ok = v === q.ans;
  const cat = q.cat as string;
  const key = q.key as string;
  const fixed = tallyQuiz(cat, key, ok);
  const amt = ptEarn(RQ);
  QSAID.pick = v;
  QSAID.look = `fb ${ok ? 'good' : 'bad'}`;
  QSAID.html = (ok ? `<b class="g">✓ Correct.</b>${earned(amt)} ` : qBad(q)) + qExp(q);
  quiz.redraw();
  fbOn('qfbw', true);
  answered(ok, RQ, amt, 'qfb', fixed);
}

/* what this area listens for, once the page is there */
export function init() {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && parts.shell.NAV.v === 'prac') {
      ptGate();
    }
  });
}
