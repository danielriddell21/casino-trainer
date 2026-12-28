/* The roulette table: board, wheel, called bets and the bet plan. */
import { type Bets, botSpin, EVEN, isRed, leastBet, meanRet, retFor, WHEEL } from '@casino/rules';

import {
  $,
  app,
  c2Look,
  chipCls,
  chipThatFits,
  counted,
  fire,
  gbp,
  haptic,
  isFast,
  ls,
  NO_MONEY,
  pace,
  parts,
  rnd,
  rollStart,
  rollStop,
  saveW,
  Screen,
  SET,
  sfx,
  sgn,
  spd,
  winSnd,
} from '@casino/state';

export let RBT = 'n';
export let SPL: number | null = null;

export function rcR(n: number) {
  return { r: Math.ceil(n / 3), c: (n - 1) % 3 };
}

export function adj(a: number, b: number) {
  if (a === 0 || b === 0) {
    const o = a || b;
    return o >= 1 && o <= 3;
  }
  const p = rcR(a);
  const q = rcR(b);
  return (p.r === q.r && Math.abs(p.c - q.c) === 1) || (p.c === q.c && Math.abs(p.r - q.r) === 1);
}

function insideKey(n: number) {
  const p = rcR(n);
  const r = p.r;
  const c = p.c;
  if (RBT === 'street') return `m${[3 * r - 2, 3 * r - 1, 3 * r].join('-')}`;
  if (RBT === 'line') {
    const r1 = r < 12 ? r : r - 1;
    return `m${[0, 1, 2, 3, 4, 5].map(i => 3 * r1 - 2 + i).join('-')}`;
  }
  /* a corner */
  const cl = c === 2 ? 1 : c;
  const rr = r < 12 ? r : r - 1;
  const b = 3 * rr - 2 + cl;
  return `m${[b, b + 1, b + 3, b + 4].join('-')}`;
}

export function insideTap(n: number) {
  document.querySelectorAll('#lay .cell.sel,#lay .cell.cand').forEach(e => {
    e.classList.remove('sel', 'cand');
  });
  if (RBT === 'split') {
    if (SPL === null) {
      SPL = n;
      const se = document.querySelector(`#lay [data-v="n${n}"]`);
      if (se) {
        se.classList.add('sel');
      }
      for (let q = 0; q <= 36; q++) {
        if (q !== n && adj(n, q)) {
          const e = document.querySelector(`#lay [data-v="n${q}"]`);
          if (e) {
            e.classList.add('cand');
          }
        }
      }
      $('rmsg').hidden = true;
      return;
    }
    const s0 = SPL;
    SPL = null;
    RBT = 'n';
    if (s0 === n || !adj(s0, n)) {
      rCoach();
      return;
    }
    const a = Math.min(s0, n);
    const b = Math.max(s0, n);
    placeR(`m${a}-${b}`);
    return;
  }
  if (n === 0) {
    rCoach('Pick Straight or Split for zero.');
    return;
  }
  placeR(insideKey(n));
}

function ringCell(e: PointerEvent) {
  const c = (e.target as Element).closest<HTMLElement>('.cell');
  const bet = c?.dataset.v || '';
  return /^n\d+$/.test(bet) ? +bet.slice(1) : null;
}

export function splClear() {
  SPL = null;
  RBT = 'n';
}

export const ring = new Screen();
interface OpenRing {
  x: number;
  y: number;
  n: number;
  pick: string | null;
  bets: { k: string; t: string; pays: string; x: number; y: number }[];
}
let RING: OpenRing | null = null;

export function ringNow() {
  return RING;
}

function ringSetup() {
  const lay = document.getElementById('lay');
  let T: ReturnType<typeof setTimeout> | undefined;
  /* the finger that is down: where, on which number, and the middle of the ring it opens */
  interface Finger {
    x: number;
    y: number;
    cx: number;
    cy: number;
    n: number;
    id: number;
  }
  let st: Finger | null = null;
  let pick: string | null = null;
  if (!lay) return;
  function draw() {
    RING = { ...RING, pick } as OpenRing;
    ring.redraw();
  }
  function close() {
    clearTimeout(T);
    T = undefined;
    if (RING) {
      RING = null;
      ring.redraw();
    }
    app.RINGON = false;
    st = null;
  }
  function open() {
    T = undefined;
    app.RINGON = true;
    pick = null;
    const at = st as Finger;
    const all: [k: string, t: string, pays: string, x: number, y: number][] = [
      ['split', 'Split', '17:1', 0, -1],
      ['street', 'Street', '11:1', 1, 0],
      ['corner', 'Corner', '8:1', 0, 1],
      ['line', 'Six line', '5:1', -1, 0],
    ];
    at.cx = Math.max(80, Math.min(innerWidth - 80, at.x));
    at.cy = Math.max(80, Math.min(innerHeight - 80, at.y));
    RING = {
      x: at.cx,
      y: at.cy,
      n: at.n,
      pick,
      bets: all.filter(b => at.n || b[0] === 'split').map(([k, t, pays, x, y]) => ({ k, t, pays, x, y })),
    };
    draw();
    haptic('tick');
  }
  lay.addEventListener('contextmenu', e => {
    e.preventDefault();
  });
  lay.addEventListener('pointerdown', e => {
    if (rlShut() || (e.pointerType === 'mouse' && e.button)) return;
    const n = ringCell(e);
    if (n === null) return;
    close();
    st = { x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, n, id: e.pointerId };
    T = setTimeout(open, 450);
  });
  function ringPick(e: PointerEvent, at: Finger, bets: OpenRing['bets']) {
    const rx = e.clientX - at.cx;
    const ry = e.clientY - at.cy;
    let p: string | null = null;
    if (rx * rx + ry * ry > 900) {
      if (Math.abs(rx) > Math.abs(ry)) {
        p = rx > 0 ? 'street' : 'line';
      } else {
        p = ry > 0 ? 'corner' : 'split';
      }
    }
    if (p && !bets.some(b => b.k === p)) {
      p = null;
    }
    if (p !== pick) {
      pick = p;
      draw();
      if (p) {
        haptic('tick');
      }
    }
  }
  document.addEventListener('pointermove', e => {
    if (e.pointerId !== st?.id) return;
    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;
    if (T) {
      if (dx * dx + dy * dy > 100) {
        close();
      }
      return;
    }
    if (RING) {
      ringPick(e, st, RING.bets);
    }
  });
  function up(e: PointerEvent, cancel: boolean) {
    if (e.pointerId !== st?.id) return;
    if (T) {
      close();
      return;
    }
    const n = st.n;
    const p = pick;
    close();
    const kill = function (ev: Event) {
      ev.stopImmediatePropagation();
      ev.preventDefault();
      document.removeEventListener('click', kill, true);
    };
    document.addEventListener('click', kill, true);
    setTimeout(() => {
      document.removeEventListener('click', kill, true);
    }, 250);
    if (cancel || !p) return;
    RBT = p;
    SPL = null;
    insideTap(n);
    if (p !== 'split') {
      RBT = 'n';
    }
  }
  document.addEventListener('pointerup', e => {
    up(e, false);
  });
  document.addEventListener('pointercancel', e => {
    up(e, true);
  });
  document.addEventListener(
    'touchmove',
    e => {
      if (app.RINGON) e.preventDefault();
    },
    { passive: false },
  );
}

/* plan tab */
/* b: budget, s: stake a spin, st: style, sp: spins */
export const PLN: Record<string, any> = { b: 60, s: 10, st: 'red', sp: 6 };

/* a style: its name, its bets in words, and the bets for a stake of S */
const STY: Record<string, [name: string, words: string, bets: (S: number) => Bets]> = {
  red: [
    'Steady',
    '£S on red',
    S => ({ red: S }),
  ],
  doz: [
    'Balanced',
    '£S on a dozen',
    S => ({ d1: S }),
  ],
  num: [
    'Long shot',
    '5 single numbers',
    S => {
      const a = Math.max(2, Math.round(S / 5));
      const o: Bets = {};
      [7, 17, 23, 29, 32].forEach(n => {
        o[`n${n}`] = a;
      });
      return o;
    },
  ],
  voi: [
    'Voisins',
    'Voisins at £C a chip',
    S => {
      const a = Math.max(2, Math.round(S / 9));
      const o: Bets = {};
      CALLS.voisins[1].forEach(x => {
        o[x[0]] = x[1] * a;
      });
      return o;
    },
  ],
};

function simPlan() {
  const B = STY[PLN.st][2](PLN.s);
  const tot = rTotal(B);
  const N = 3000;
  const res = [];
  let up = 0;
  let broke = 0;
  for (let i = 0; i < N; i++) {
    let bank = PLN.b;
    for (let j = 0; j < PLN.sp; j++) {
      if (bank < tot) {
        broke++;
        break;
      }
      const n = rnd(37);
      bank += retFor(B, n, SET.partage) - tot;
    }
    res.push(bank - PLN.b);
    if (bank > PLN.b) up++;
  }
  res.sort((a, b) => a - b);
  const mean = -(tot - meanRet(B, SET.partage)) * PLN.sp;
  return { tot, mean, p10: res[Math.floor(N * 0.1)], p90: res[Math.floor(N * 0.9)], up: up / N, broke: broke / N };
}

function mLoss(win: boolean, n: number, bet: number) {
  if (win) return bet;
  return n === 0 && SET.partage ? -bet / 2 : -bet;
}

function martSim() {
  const runs = [];
  let lost = 0;
  for (let r = 0; r < 12; r++) {
    let bank = 200;
    let bet = 10;
    const pts = [bank];
    for (let s = 0; s < 40; s++) {
      if (bet > bank) break;
      const n = rnd(37);
      const win = n > 0 && isRed(n);
      bank += mLoss(win, n, bet);
      bet = win ? 10 : bet * 2;
      pts.push(bank);
    }
    if (bank < 200) {
      lost++;
    }
    runs.push(pts);
  }
  return { runs, lost };
}

export const plan = new Screen();
interface Plan {
  choices: { t: string; k: string; of: [value: string | number, text: string][]; on: string | number }[];
  style: string;
  bets: string;
  stake: number;
  over: boolean;
  halved: boolean;
  figures: [value: string, text: string][];
  lost: number;
  nights: { lost: boolean; points: string }[];
}
let PLAN: Plan | null = null;

export function planNow() {
  return PLAN;
}

const CHOICES: Omit<Plan['choices'][number], 'on'>[] = [
  {
    t: 'Budget',
    k: 'b',
    of: [
      [30, '£30'],
      [60, '£60'],
      [100, '£100'],
      [200, '£200'],
    ],
  },
  {
    t: 'Per spin',
    k: 's',
    of: [
      [10, '£10'],
      [20, '£20'],
      [50, '£50'],
    ],
  },
  {
    t: 'Spins',
    k: 'sp',
    of: [
      [6, '6'],
      [10, '10'],
      [20, '20'],
    ],
  },
  {
    t: 'Style',
    k: 'st',
    of: [
      ['red', 'Steady'],
      ['doz', 'Balanced'],
      ['num', 'Long shot'],
      ['voi', 'Voisins'],
    ],
  },
];

/* the sessions are played again each time something is picked */
export function renderPlan() {
  const r = simPlan();
  const m = martSim();
  const round = (v: number) => sgn(v).replace('.00', '');
  PLAN = {
    choices: CHOICES.map(c => ({ ...c, on: PLN[c.k] })),
    style: STY[PLN.st][0],
    bets: STY[PLN.st][1].replace('£S', `£${PLN.s}`).replace('£C', `£${Math.max(2, Math.round(PLN.s / 9))}`),
    stake: r.tot,
    over: r.tot > PLN.b,
    halved: SET.partage && PLN.st === 'red',
    figures: [
      [`£${(-r.mean).toFixed(2)}`, 'avg cost'],
      [`${Math.round(r.up * 100)}%`, 'finish up'],
      [`${Math.round(r.broke * 100)}%`, 'run out'],
      [`${round(r.p10)} to ${round(r.p90)}`, 'usual range'],
    ],
    lost: m.lost,
    nights: m.runs.map(p => ({
      lost: (p.at(-1) as number) < 200,
      points: p.map((v, j) => `${((j / 40) * 300).toFixed(1)},${(90 - (Math.max(0, Math.min(400, v)) / 400) * 90).toFixed(1)}`).join(' '),
    })),
  };
  plan.redraw();
}

// ---------- roulette play
const BNAME: Record<string, string> = {
  red: 'Red',
  black: 'Black',
  odd: 'Odd',
  even: 'Even',
  low: '1-18',
  high: '19-36',
  d1: '1st 12',
  d2: '2nd 12',
  d3: '3rd 12',
  c1: 'Column 1',
  c2: 'Column 2',
  c3: 'Column 3',
};
/* the other players' roulette bets: seat -> {t: kind, b: {bet: stake}}. They never touch your bets, pot or stats. A Pro takes one even-money bet, the cheapest
   on the table; Casual a dozen and a few numbers; the Hunch player chases the last number and scatters the rest */

function rbPick(t: string): Bets {
  return botSpin(t, app.RHIST[0], rnd);
}

/* new: everyone bets again. Otherwise only people who just sat down do, and those who left take their chips with them */
export function rbSync(all?: boolean) {
  if (app.RSPIN || parts.shell.frOn()) return;
  if (all) {
    app.RBB = {};
    app.RBNEW = false;
  }
  const was = app.RBB;
  app.RBB = {};
  parts.blackjack.others().forEach(o => {
    const w = was[o.at];
    app.RBB[o.at] = w && w.t === o.type ? w : { t: o.type, b: rbPick(o.type) };
  });
}

/* the ball has landed: losing bets go, winning ones stay until the next bets are down. Returns what each one won or lost */
function rbSettle(n: number) {
  app.RBNEW = true;
  return parts.blackjack
    .others()
    .filter(o => app.RBB[o.at])
    .map(o => {
      const b = app.RBB[o.at].b;
      const net = retFor(b, n, SET.partage) - rTotal(b);
      Object.keys(b).forEach(k => {
        if (retFor({ [k]: b[k] }, n, SET.partage) <= b[k]) {
          delete b[k];
        }
      });
      return `${o.name} ${parts.history.hNet(net)}`;
    })
    .join(' · ');
}

/* everyone else's chips: for each bet, the look of each chip on it */
function rbLooks() {
  const out: Record<string, string[]> = {};
  const who: Record<string, string> = {};
  if (parts.shell.NAV.g === 'rl' && parts.shell.NAV.v === 'play') {
    parts.blackjack.others().forEach(o => {
      who[o.at] = c2Look(o.c2);
    });
    Object.keys(app.RBB).forEach(at => {
      const b = app.RBB[at].b;
      if (who[at]) {
        Object.keys(b).forEach(k => {
          if (b[k]) {
            out[k] ||= [];
            out[k].push(who[at]);
          }
        });
      }
    });
  }
  return out;
}

let WANG = 0;
/* ends the wait for the wheel at once */
let RSP: ((value?: unknown) => void) | null = null;
app.RHIST = ls('ct_rh') || [];
/* your roulette so far. st: staked. ex: what it cost on average. exst, sm: for the value bets figure. bull: single numbers hit */
export const RS: Record<string, number> = { spins: 0, net: 0, ...(ls('ct_rs') || {}) };
let RSS = 0;
/* the last spin */
let RLR: { tot: number; net: number } | null = null;
let RLOSS = 0;

export const LS = window.matchMedia('(orientation:landscape) and (max-height:600px),(min-width:900px)');

export const LZ = window.matchMedia('(orientation:landscape)');

/* how much bigger a screen shows the app than a phone would: on its side, or upright from 700px wide (a tablet, a narrow window) */
function screenZoom() {
  if (LZ.matches) return Math.min(innerHeight / 560, innerWidth / 900, 2);
  return innerWidth < 700 ? 1 : Math.min(innerHeight / 850, innerWidth / 430, 2);
}

function lzoom() {
  let z = screenZoom();
  const r = document.documentElement;
  z = z >= 1.15 ? Math.round(z * 100) / 100 : 1;
  [document.querySelector('.wrap'), document.querySelector('.nav')].forEach(e => {
    if (e) e.style.zoom = z > 1 ? z : '';
  });
  if (z > 1) r.style.setProperty('--z', z);
  else {
    r.style.removeProperty('--z');
  }
  const t = Math.min(z, 1.35);
  r.style.setProperty('--zt', t);
  r.style.setProperty('--zr', t / z);
  const hd = document.querySelector('.top');
  if ((LZ.matches || z > 1) && hd) r.style.setProperty('--hb', `${Math.round(hd.getBoundingClientRect().bottom + 6)}px`);
  else r.style.removeProperty('--hb');
}

export function ncls(n: number) {
  if (n === 0) return 'zr';
  return isRed(n) ? 'rd' : 'bk';
}

export function colName(n: number) {
  if (n === 0) return 'green';
  return isRed(n) ? 'red' : 'black';
}

export function bName(k: string): string {
  if (k.startsWith('m')) {
    const ns = k.slice(1).split('-');
    const names: Record<number, string> = { 2: 'Split ', 3: ns.includes('0') ? 'Trio ' : 'Street ', 4: 'Corner ', 6: 'Six line ' };
    return (names[ns.length] || '') + (ns.length === 6 ? `${ns[0]}–${ns[5]}` : ns.join('/'));
  }
  return k.startsWith('n') ? k.slice(1) : BNAME[k];
}

/* the equipped wheel and ball, drawn again when they change */
export const wheel = new Screen();

export function buildWheel() {
  wheel.redraw();
}

/* the layout: `wide` in landscape. Where each bet lies in the grid, as grid-column and grid-row */
export const layout = new Screen();

export function buildLay() {
  layout.redraw();
}

type Place = string | number;
interface Cell {
  look: string;
  k: string;
  t: Place;
  col: Place;
  row: Place;
  under?: string;
}

/* how an outside bet is drawn: red and black in their own colour */
function outsideLook(k: string) {
  if (k === 'red') return 'o rd';
  return k === 'black' ? 'o bk' : 'o';
}

export function cells() {
  const wide = LS.matches;
  const L: Cell[] = [];
  let n, c;
  const ev = [
    ['low', '1-18'],
    ['even', 'EVEN'],
    ['red', 'RED'],
    ['black', 'BLACK'],
    ['odd', 'ODD'],
    ['high', '19-36'],
  ];
  function cell(look: string, k: string, t: Place, col: Place, row: Place, under?: string) {
    L.push({ look, k, t, col, row, under });
  }
  if (wide) {
    cell('zr', 'n0', 0, '1', '1/4');
    for (n = 1; n <= 36; n++) {
      cell(ncls(n), `n${n}`, n, 2 + Math.floor((n - 1) / 3), 3 - ((n - 1) % 3));
    }
    for (c = 1; c <= 3; c++) {
      cell('o', `c${c}`, '2:1', '14', 4 - c);
    }
    ['1st 12', '2nd 12', '3rd 12'].forEach((t, i) => {
      cell('o', `d${i + 1}`, t, `${2 + i * 4}/span 4`, '4');
    });
    ev.forEach((e, i) => {
      cell(outsideLook(e[0]), e[0], e[1], `${2 + i * 2}/span 2`, '5');
    });
  } else {
    cell('zr', 'n0', 0, '3/6', '1');
    ev.forEach((e, i) => {
      cell(outsideLook(e[0]), e[0], e[1], '1', `${2 + i * 2}/span 2`);
    });
    ['1st', '2nd', '3rd'].forEach((t, i) => {
      cell('o', `d${i + 1}`, t, '2', `${2 + i * 4}/span 4`, '12');
    });
    for (let r = 1; r <= 12; r++) {
      for (c = 0; c < 3; c++) {
        n = 3 * r - 2 + c;
        cell(ncls(n), `n${n}`, n, 3 + c, r + 1);
      }
    }
    for (c = 0; c < 3; c++) {
      cell('o', `c${c + 1}`, '2:1', 3 + c, '14');
    }
  }
  return { wide, cells: L };
}

function rSweep(n: number) {
  if (app.RB[`n${n}`]) {
    fire('bigWin', 'number');
  }
  const m = SET.ride || 'ride';
  if (m === 'auto') return;
  app.RCALL = {};
  if (m === 'clear') {
    app.RB = {};
    return;
  }
  Object.keys(app.RB).forEach(b => {
    if (retFor({ [b]: app.RB[b] }, n, SET.partage) <= app.RB[b]) {
      delete app.RB[b];
    }
  });
}

export function rTotal(b: Bets = app.RB) {
  let t = 0;
  for (const k in b) t += b[k];
  return t;
}

function winPct(x: number) {
  return `${((x / 37) * 100).toFixed(1)}%`;
}

function streak() {
  if (!app.RHIST.length || app.RHIST[0] === 0) return null;
  const c = isRed(app.RHIST[0]);
  let n = 0;
  for (let i = 0; i < app.RHIST.length && app.RHIST[i] !== 0 && isRed(app.RHIST[i]) === c; i++) n++;
  return { col: c ? 'red' : 'black', opp: c ? 'black' : 'red', len: n };
}

export function rWarn(B: Bets, tot: number) {
  const w: string[] = [];
  [
    ['red', 'black'],
    ['odd', 'even'],
    ['low', 'high'],
  ].forEach(([one, other]) => {
    if (B[one] && B[other]) {
      const zero = SET.partage ? 'gives back only half of each.' : 'loses both.';
      w.push(`${BNAME[one]} and ${BNAME[other]} together can't make money. One always loses, and zero ${zero}`);
    }
  });
  if (tot > app.WALLET * 0.1) w.push(`That's over 10% of your pot on one spin. The plan is about ${parts.blackjack.rPlan()} a spin.`);
  if (RLR && RLR.net < 0 && tot >= RLR.tot * 2) {
    w.push('Raising after a loss is chasing. Doubling up (Martingale) can wipe out your pot in one bad run.');
  }
  const s = streak();
  if (s && s.len >= 3) {
    if (B[s.opp]) w.push(`${BNAME[s.col]} came up ${s.len} times in a row. ${BNAME[s.opp]} isn't "due". It's still 48.6%.`);
    else if (B[s.col]) w.push(`${BNAME[s.col]} isn't "hot" either. Every spin is 48.6%.`);
  }
  if (Object.keys(B).filter(k => k.startsWith('n')).length >= 10) {
    w.push('Covering lots of single numbers just means frequent small wins and steady losses.');
  }
  if (RSS >= 6) w.push(`${RSS} spins this session. A good plan is 6 spins, then switch to blackjack.`);
  return w;
}

export function rCoach(pre?: string) {
  const tot = rTotal();
  let h = pre ? `<div>${pre}</div>` : '';
  let w: string[] = [];
  if (!tot) {
    if (!pre) {
      $('rmsg').hidden = true;
      return;
    }
  } else {
    let win = 0;
    let lose = 0;
    let best = 0;
    const mean = meanRet(app.RB, SET.partage);
    for (let n = 0; n <= 36; n++) {
      const r = retFor(app.RB, n, SET.partage);
      if (r > tot) {
        win++;
      }
      if (r === 0) {
        lose++;
      }
      if (r > best) {
        best = r;
      }
    }
    if (SET.level !== 'coach') {
      if (!pre) {
        $('rmsg').hidden = true;
        return;
      }
      parts.blackjack.rShow(h, pre);
      return;
    }
    const dt = SET.detail || 'why';
    const rc = tot - mean;
    const cost = Math.round(rc * 100) / 100;
    h +=
      dt === 'short'
        ? `Win chance <b>${winPct(win)}</b>`
        : `Win chance <b>${winPct(win)}</b> · best <b class="g">${sgn(best - tot).replace('.00', '')}</b> · avg cost <b>${gbp(cost)}</b>`;
    if (dt === 'maths') {
      const edge = ((rc / tot) * 100).toFixed(2).replace(/0$/, '');
      h += `<div class="note">${win} of 37 pockets win. You lose ${edge}% of £${tot} on average, ` +
        `because the wheel has 37 pockets but pays as if it had 36.</div>`;
    }
    w = rWarn(app.RB, tot);
    if (dt === 'short') w = w.slice(0, 1);
    h += w.map(x => `<div class="note" style="color:var(--red)">⚠ ${x}</div>`).join('');
  }
  parts.blackjack.rShow(h, pre);
}

let RSPT = 0;
/* the last number to come up since the app was opened */
let LANDED: number | null = null;

/* chips as they went down, for Undo: one bet, or a called bet that is several at once. cb: which */
type Put = [bet: string, amount: number];
interface Called {
  g: Put[];
  cb?: string;
  tot: number;
}
type Placed = Put | Called;
const puts = (e: Placed) => ('g' in e ? e.g : [e]);

/* what is left of them now that some bets are off the layout */
export function stkKeep(stk: Placed[]) {
  const out: Placed[] = [];
  const keep = app.RCALL;
  stk.forEach(e => {
    const g = puts(e);
    const on = g.filter(x => app.RB[x[0]] !== undefined);
    if (!on.length) return;
    if ('g' in e && on.length === g.length && (!e.cb || keep[e.cb])) {
      out.push({ g: e.g.slice(), cb: e.cb, tot: e.tot });
    } else {
      on.forEach(x => {
        out.push([...x]);
      });
    }
  });
  const used: Bets = {};
  out.forEach(e => {
    puts(e).forEach(x => {
      used[x[0]] = (used[x[0]] || 0) + x[1];
    });
  });
  Object.keys(app.RB).forEach(k => {
    if ((used[k] || 0) < app.RB[k]) out.push([k, app.RB[k] - (used[k] || 0)]);
  });
  app.RCALL = {};
  out.forEach(e => {
    if ('g' in e && e.cb) app.RCALL[e.cb] = (app.RCALL[e.cb] || 0) + e.tot;
  });
  return out;
}
/* takes the last chips put down off the layout again. False when there were none */
export function rTakeBack() {
  const last = app.RSTK.pop();
  if (!last) return false;
  for (const [bet, amount] of puts(last)) {
    app.RB[bet] -= amount;
    if (app.RB[bet] <= 0) delete app.RB[bet];
  }
  app.RSTK = stkKeep(app.RSTK);
  return true;
}

function rChips(k: string) {
  const l: number[] = [];
  app.RSTK.forEach((e: Placed) => {
    puts(e).forEach(x => {
      if (x[0] === k) l.push(x[1]);
    });
  });
  return parts.blackjack.fitChips(l, app.RB[k]);
}

/* renderR() works out the whole table, measuring where it has to, then draws it at once */
export const table = new Screen();

/* all the table draws, worked out by renderR(). bets: the chips on each bet. others: the looks of everyone else's */
interface TableView {
  bets: Record<string, number[]>;
  others: Record<string, string[]>;
  between: { k: string; x: number; y: number; list: number[] }[];
  covered: number[];
  track: TrackChip[];
  past: number[];
  last?: { n: number; back: string } | null;
  stats: { v: string; t: string; look?: string }[];
  go: { t: string; k: string; pri?: boolean; off?: boolean };
  total: string;
  any?: boolean;
  chip?: number;
  shut?: boolean;
  broke?: boolean;
}
let TABLE: TableView = {
  bets: {},
  others: {},
  between: [],
  covered: [],
  track: [],
  past: [],
  stats: [],
  go: { t: 'Spin', k: 'rspin', pri: true },
  total: '£0',
};

export function tableNow() {
  return TABLE;
}

export function renderR() {
  const B = Object.keys(app.RB);
  const none = !rTotal();
  const low = B.some(k => app.RB[k] < leastBet(k));
  const broke = !app.RSPIN && none && app.WALLET < 2;
  const value = RS.exst ? Math.round(((RS.sm || 0) / RS.exst) * 100) : null;
  let go = broke
    ? { t: 'Practice', k: 'earn', pri: true }
    : { t: none ? 'Sit out' : 'Spin', k: 'rspin', pri: !none, off: app.RSPIN || low || rTotal() > app.WALLET };
  if (parts.shell.frOn()) {
    go = app.Friends.board(broke) || go;
  }
  TABLE = {
    bets: Object.fromEntries(B.filter(k => !k.startsWith('m')).map(k => [k, rChips(k)])),
    others: rbLooks(),
    between: $('lay').hidden
      ? []
      : B.filter(k => k.startsWith('m'))
          .map(between)
          .filter(b => b !== null),
    covered: WHEEL.filter(n => B.some(k => covers1(k, n))),
    track: trackChips(),
    total: gbp(rTotal()),
    any: !none,
    chip: app.RCHIP,
    shut: rlShut(),
    broke,
    go,
    past: app.RHIST.slice(),
    last: LANDED === null ? null : { n: LANDED, back: rBg(LANDED) },
    stats: [
      { v: String(RS.spins), t: 'spins' },
      { v: parts.blackjack.pmSign(RS.net) + parts.blackjack.stm(RS.net), t: 'net', look: parts.blackjack.netCls(RS.net) },
      { v: value === null ? '-' : `${value}%`, t: 'value bets', look: parts.blackjack.vbCls(value) },
    ],
  };
  table.redraw();
  parts.blackjack.fitBars();
  fire('drawn');
}

function covers1(k: string, n: number) {
  return k === `n${n}` || (k.startsWith('m') && k.slice(1).split('-').map(Number).includes(n));
}

/* a bet on several numbers lies between their cells; a street or six line on the edge of the layout, beside its first number */
function between(k: string) {
  const lay = $('lay');
  const lr = lay.getBoundingClientRect();
  const ns = k.slice(1).split('-').map(Number);
  const R = ns
    .map(n => lay.querySelector(`[data-v="n${n}"]`))
    .filter(e => e !== null)
    .map(e => e.getBoundingClientRect());
  if (!R.length) return null;
  let x = R.reduce((m, b) => m + b.left + b.width / 2, 0) / R.length;
  let y = R.reduce((m, b) => m + b.top + b.height / 2, 0) / R.length;
  if ((ns.length === 3 || ns.length === 6) && ns[0] % 3 === 1 && ns.every((v, i) => v === ns[0] + i)) {
    if (LS.matches) {
      y = R[0].bottom;
    } else {
      x = R[0].left;
    }
  }
  return { k, x: x - lr.left - lay.clientLeft, y: y - lr.top - lay.clientTop, list: rChips(k) };
}

/* the racetrack is a drawing, so its chips borrow their colours from a real one */
interface TrackChip {
  x: number;
  y: number;
  r: number;
  a: number;
  look: { f: string; b: string; st: string; t: string };
  dash?: string;
  dots: boolean;
  size: number;
}

function trackChips() {
  const looks: Record<string, TrackChip['look']> = {};
  const out: TrackChip[] = [];
  function look(v: number) {
    const c = chipCls(v);
    if (!looks[c]) {
      const e = document.createElement('span');
      e.className = `chip ${c}`;
      e.style.cssText = 'position:absolute;left:-99px;top:0;width:20px;height:20px';
      document.body.appendChild(e);
      const s = getComputedStyle(e);
      looks[c] = { f: s.backgroundColor, b: s.borderTopColor, st: s.borderTopStyle, t: s.color };
      e.remove();
    }
    return looks[c];
  }
  function chip(x: number, y: number, list: number[], a: number, big?: boolean) {
    const L = look(Math.max.apply(null, list.concat(0)) || a);
    const r = big ? 11 : 8;
    out.push({
      x,
      y,
      r,
      a,
      look: L,
      dash: ({ dashed: '2.5 2', dotted: '0.1 2.4' } as Record<string, string>)[L.st],
      dots: L.st === 'dotted',
      size: Math.min(big ? 8.5 : 7, (r * 2 - 3) / (`£${a}`.length * 0.58)),
    });
  }
  Object.keys(app.RB).forEach(k => {
    const q = k.startsWith('n') && TPOS[+k.slice(1)];
    if (q) {
      const dx = 180 - q[0];
      const dy = 88 - q[1];
      const d = Math.hypot(dx, dy) || 1;
      chip(q[0] + (dx / d) * 12, q[1] + (dy / d) * 12, rChips(k), app.RB[k]);
    }
  });
  Object.keys(app.RCALL).forEach(k => {
    const q = TSEC[k];
    if (q) {
      chip(q[0], q[1] + 4, [], app.RCALL[k], true);
    }
  });
  return out;
}

let CALLS: Record<string, [name: string, bets: Put[]]> = {
  voisins: [
    'Voisins du zéro',
    [
      ['m0-2-3', 2],
      ['m4-7', 1],
      ['m12-15', 1],
      ['m18-21', 1],
      ['m19-22', 1],
      ['m32-35', 1],
      ['m25-26-28-29', 2],
    ],
  ],
  tiers: [
    'Tiers du cylindre',
    [
      ['m5-8', 1],
      ['m10-11', 1],
      ['m13-16', 1],
      ['m23-24', 1],
      ['m27-30', 1],
      ['m33-36', 1],
    ],
  ],
  orph: [
    'Orphelins',
    [
      ['n1', 1],
      ['m6-9', 1],
      ['m14-17', 1],
      ['m17-20', 1],
      ['m31-34', 1],
    ],
  ],
  zero: [
    'Jeu zéro',
    [
      ['m0-3', 1],
      ['m12-15', 1],
      ['n26', 1],
      ['m32-35', 1],
    ],
  ],
};

let RVIEW = 'grid';

export function rlShut() {
  return app.RSPIN || (parts.shell.frOn() && app.Friends.shut());
}

/* where each number and each called bet is on the racetrack */
type Spot = [x: number, y: number];
const TPOS: Record<number, Spot> = {};
const TSEC: Record<string, Spot> = {};

function placeGroup(list: Put[], label: string, cb?: string) {
  if (rlShut()) return;
  let tot = 0;
  list.forEach(x => {
    tot += x[1];
  });
  if (rTotal() + tot > app.WALLET) {
    rCoach(NO_MONEY);
    return;
  }
  list.forEach(x => {
    app.RB[x[0]] = (app.RB[x[0]] || 0) + x[1];
  });
  if (cb) {
    app.RCALL[cb] = (app.RCALL[cb] || 0) + tot;
  }
  app.RSTK.push({ g: list, cb, tot });
  sfx('chip');
  renderR();
  rCoach(`<b>${label}</b>: ${list.length} bets, £${tot} total.`);
}

export function rtTap(v: string) {
  const p = v.split(':');
  if (p[0] === 'nb') {
    const i = WHEEL.indexOf(+p[1]);
    const l: Put[] = [];
    for (let d = -2; d <= 2; d++) {
      l.push([`n${WHEEL[(i + d + 37) % 37]}`, app.RCHIP]);
    }
    placeGroup(l, `${p[1]} and neighbours (${l.map(x => x[0].slice(1)).join(', ')})`);
  } else {
    const c = CALLS[p[1]];
    placeGroup(
      c[1].map(x => [x[0], x[1] * app.RCHIP]),
      c[0],
      p[1],
    );
  }
}

const SECTIONS: [k: string, name: string, chips: number][] = [
  ['zero', 'Zéro', 4],
  ['voisins', 'Voisins', 9],
  ['orph', 'Orphelins', 5],
  ['tiers', 'Tiers', 6],
];

/* the racetrack's shape: each number's place round it, and the four called bets in the middle */
export const track = (function () {
  const W = 360;
  const H = 176;
  const m = 13;
  const R = H / 2 - m;
  const cx1 = m + R;
  const cx2 = W - m - R;
  const cy = H / 2;
  const L = cx2 - cx1;
  const P = 2 * L + 2 * Math.PI * R;
  const off = -L / 2 - P / 74;
  const w = (L + 64) / 4;
  function pos(s: number): Spot {
    s = ((s % P) + P) % P;
    if (s < L) return [cx1 + s, cy - R];
    s -= L;
    if (s < Math.PI * R) {
      const a = -Math.PI / 2 + s / R;
      return [cx2 + R * Math.cos(a), cy + R * Math.sin(a)];
    }
    s -= Math.PI * R;
    if (s < L) return [cx2 - s, cy + R];
    s -= L;
    const b = Math.PI / 2 + s / R;
    return [cx1 + R * Math.cos(b), cy + R * Math.sin(b)];
  }
  return {
    w: W,
    h: H,
    r: R,
    numbers: WHEEL.map((n, i) => {
      const q = (TPOS[n] = pos(off + ((i + 0.5) * P) / 37));
      const dark = isRed(n) ? '#b3262c' : '#1b1b1b';
      return { n, x: q[0], y: q[1], fill: n === 0 ? '#1f8a4c' : dark };
    }),
    sections: SECTIONS.map(([k, name, chips], i) => {
      const x = cx1 - 32 + i * w;
      TSEC[k] = [x + w / 2, cy + 24];
      return { k, name, chips, x, w };
    }),
  };
})();

let LAYH = 0;

export function viewNow() {
  return { show: RVIEW, height: LAYH ? `${LAYH}px` : '' };
}

export function setRView(v: string) {
  if ($('lay').offsetHeight) LAYH = $('lay').offsetHeight;
  RVIEW = v;
  layout.redraw();
  renderR();
}

export function placeR(k: string) {
  if (rlShut()) return;
  document.querySelectorAll('#lay .hit').forEach(e => {
    e.classList.remove('hit');
  });
  const rroom = app.WALLET - rTotal();
  if (app.RCHIP > rroom) {
    const rf = chipThatFits([2, 5, 10, 25, 100], rroom);
    if (rf) {
      app.RCHIP = rf;
    }
  }
  const amt = app.RCHIP;
  let note = '';
  if ((app.RB[k] || 0) + amt < leastBet(k)) {
    note = `Outside bets are £10 minimum. Add another £${10 - (app.RB[k] || 0) - amt} before you spin.`;
  }
  if (rTotal() + amt > app.WALLET) {
    rCoach(NO_MONEY);
    return;
  }
  app.RB[k] = (app.RB[k] || 0) + amt;
  app.RSTK.push([k, amt]);
  sfx('chip');
  renderR();
  rCoach(note);
}

function rNet(net: number) {
  return net ? `<b class="${parts.blackjack.netCls(net)}">${sgn(net)}</b>` : 'Break even';
}

/* pays the bets on the layout for number n and writes the spin down. Also used on opening, for a spin the app was closed on */
export function rlBook(n: number) {
  const tot = rTotal();
  const ret = retFor(app.RB, n, SET.partage);
  const net = ret - tot;
  const ex = tot - meanRet(app.RB, SET.partage);
  app.WALLET += ret;
  saveW();
  ls('ct_stake', 0);
  RS.spins++;
  RS.net += net;
  RS.st = (RS.st || 0) + tot;
  RS.exst = (RS.exst || 0) + tot;
  RS.sm = (RS.sm || 0) + (SET.partage ? Object.keys(EVEN).reduce((a, k) => a + (app.RB[k] || 0), 0) : 0);
  RS.ex = (RS.ex || 0) + ex;
  if (app.RB[`n${n}`]) {
    RS.bull = (RS.bull || 0) + 1;
  }
  const d = parts.shell.dh();
  d.sp++;
  d.sx += ex;
  parts.shell.dhSave();
  RSS++;
  ls('ct_rs', RS);
  parts.history.histRl(n, net, ex);
  app.RHIST = [n].concat(app.RHIST).slice(0, 20);
  ls('ct_rh', app.RHIST);
  return net;
}

/* may these chips be played? Says why not, and asks about a big bet */
export function rOk() {
  const tot = rTotal();
  const under = Object.keys(app.RB).filter(k => app.RB[k] < leastBet(k));
  if (under.length) {
    rCoach(
      `<span class="b">Outside bets (red/black, odd/even, high/low, dozens, columns) are £10 minimum each. Top up ${under
        .map(bName)
        .join(', ')}.</span>`,
    );
    return false;
  }
  if (tot > app.WALLET) {
    rCoach('<span class="b">Not enough in the pot.</span>');
    return false;
  }
  if (SET.level === 'coach' && tot > app.WALLET * 0.1 && !app.RBOK) {
    parts.blackjack.panShow(
      document.querySelector('#s_rp .laywrap'),
      'Coach',
      `${gbp(tot)} is over 10% of your pot on one spin. The plan is about ${parts.blackjack.rPlan()}.`,
      [
        { k: 'rbigok', t: 'Keep bet' },
        { k: 'rlow', t: 'Lower it', pri: true },
      ],
    );
    return false;
  }
  return true;
}

export async function spinR() {
  if (app.RSPIN || !rOk()) return;
  const tot = rTotal();
  app.RBOK = false;
  parts.blackjack.tipClose();
  parts.blackjack.rmsgHide();
  if (Date.now() - RSPT < 400) return;
  fire('dealing');
  /* no chips down: the wheel spins without you, and only the number is kept */
  const out = !tot;
  if (!out) {
    parts.blackjack.coolTick(tot);
  }
  const ws = out ? [] : rWarn(app.RB, tot);
  const stk0 = app.RSTK.map((e: Placed): Placed => ('g' in e ? { g: e.g.slice(), cb: e.cb, tot: e.tot } : [...e]));
  if (app.RBNEW) {
    rbSync(true);
  }
  app.RSPIN = true;
  if (!out) {
    parts.blackjack.favNext();
    app.WALLET -= tot;
    saveW();
    app.RLAST = { ...app.RB };
  }
  renderR();
  const n = rnd(37);
  if (!out) {
    ls('ct_stake', { g: 'rl', a: tot, n, b: app.RB });
  }
  await wheelGo(n, SET.xdrop === 'on');
  rlLand(n, tot, ws, stk0);
}

export function rBg(n: number) {
  if (n === 0) return '#1f8a4c';
  return isRed(n) ? '#b3262c' : '#161616';
}

/* the wheel turns and the ball lands on n. xd: you drop the ball yourself. still: show the result at once */
export async function wheelGo(n: number, xd: boolean, still?: boolean) {
  document.querySelectorAll('#lay .hit').forEach(e => {
    e.classList.remove('hit');
  });
  $('rhub').textContent = '';
  $('rhub').style.background = '';
  const k = WHEEL.indexOf(n);
  const st = 360 / 37;
  const jit = (Math.random() - 0.5) * st * 0.6;
  WANG = WANG - (((WANG % 360) + 360) % 360) + 360 * (isFast() ? 4 : 7) + ((360 - k * st) % 360) + jit;
  const w = $('wheel');
  const dur = still ? 0 : pace(4.6);
  if (dur) {
    const W0 = WANG - 360 * (isFast() ? 4 : 7) - ((360 - k * st) % 360) - jit;
    $('wov').hidden = false;
    w.style.transition = 'none';
    w.style.transform = `rotate(${W0}deg)`;
    w.getBoundingClientRect();
    w.style.transition = `transform ${dur}s cubic-bezier(.12,.6,.08,1)`;
    w.style.transform = `rotate(${WANG}deg)`;
    const bp = ballAnim(dur, k, st, W0, WANG, xd);
    fire('wheelTurns');
    if (xd) {
      await new Promise(r => {
        RSP = r;
        void bp.then(r);
      });
    } else {
      await new Promise(r => {
        RSP = r;
        setTimeout(r, dur * 1000 + 60);
      });
    }
    RSP = null;
    BALLEND = true;
    rollStop();
    $('wskip').textContent = 'Tap to skip';
    $('wskip').classList.remove('drop');
    app.DROPGO = null;
    app.DROPARM = false;
    $('rhub').textContent = String(n);
    $('rhub').style.background = rBg(n);
    await new Promise(r => {
      RSP = r;
      setTimeout(r, 1000 * spd());
    });
    RSP = null;
    $('wov').hidden = true;
  } else {
    w.style.transition = 'none';
    w.style.transform = `rotate(${WANG}deg)`;
  }
}

/* the ball is on n: pay the bets, say what happened and clear the board. At a shared table without the extras between spins */
export function rlLand(n: number, tot: number, ws: string[], stk0: Placed[]) {
  let net = 0;
  const out = !tot;
  const fr = parts.shell.frOn();
  if (out) {
    app.RHIST = [n].concat(app.RHIST).slice(0, 20);
    ls('ct_rh', app.RHIST);
  } else {
    net = rlBook(n);
    parts.shell.psnAdd(net);
    if (!fr) {
      parts.shell.winBack();
    }
    RLR = { tot, net };
    haptic(parts.shell.hapNet(net, tot * 5));
    RLOSS = net < 0 ? RLOSS + 1 : 0;
    if (!fr) {
      parts.shell.evPlay(net, tot);
    }
    winSnd(net, document.querySelector('#s_rp .laywrap'), net + tot);
  }
  LANDED = n;
  const cell = document.querySelector(`#lay [data-v="n${n}"]`);
  if (cell) cell.classList.add('hit');
  let lost = 0;
  let nl = 0;
  const lines = Object.keys(app.RB)
    .map(b => {
      const r = retFor({ [b]: app.RB[b] }, n, SET.partage);
      const d = r - app.RB[b];
      if (r === 0) {
        lost += app.RB[b];
        nl++;
        return null;
      }
      const came = d > 0 ? `<span class="g">+£${d}</span>` : 'half back';
      return `${bName(b)} £${app.RB[b]}: ${came}`;
    })
    .filter(l => l !== null);
  if (nl) {
    const which = nl === 1 && !lines.length ? bName(Object.keys(app.RB)[0]) : counted(nl, 'losing bet');
    lines.push(`<span class="b">${which} -£${lost}</span>`);
  }
  const came = out ? 'You sat this one out.' : `${rNet(net)} this spin.`;
  let pre = `<b>${n} ${colName(n)}.</b> ${came}<div class="note" style="color:var(--ink)">${lines}</div>`;
  if (SET.level === 'score' && !out) {
    pre += ws.length
      ? `<div style="margin-top:4px"><b class="b">Your bet: ${counted(ws.length, 'issue')}</b></div>${ws
          .map(x => `<div class="note" style="color:var(--red)">✗ ${x}</div>`)
          .join('')}`
      : '<div style="margin-top:4px"><b class="g">Your bet: sensible ✓</b></div>';
  }
  if (SET.level === 'coach' && !out) {
    if (RLOSS >= 3) {
      pre += `<div class="note">${RLOSS} losses in a row is normal. Even red/black loses about half the time. Keep the same stake.</div>`;
    } else if (net >= 50) pre += '<div class="note">Nice win. Wins don\'t make the next spin any luckier, so don\'t raise your stake.</div>';
    if (n === 0 && !SET.partage && Object.keys(app.RB).some(b => EVEN[b])) {
      pre += '<div class="note">Zero is how the house wins. Some tables give half back on even-money bets. Ask.</div>';
    }
  }
  const lw = document.querySelector('#s_rp .laywrap') as HTMLElement;
  const of = parts.blackjack.offTake(lw, '.stk,.rbd,#tchips circle');
  const bots = rbSettle(n);
  rSweep(n);
  if (bots) {
    pre += `<div class="note">${bots}</div>`;
  }
  setTimeout(() => {
    if (app.RBNEW && !app.RSPIN) {
      rbSync(true);
      renderR();
    }
  }, pace(2200));
  if (rTotal(app.RB) > app.WALLET) {
    app.RB = {};
    app.RCALL = {};
  }
  app.RSTK = stkKeep(stk0);
  app.RSPIN = false;
  RSPT = Date.now();
  renderR();
  parts.blackjack.offSweep(of, lw, '.stk,.rbd,#tchips circle');
  rCoach(pre);
  if (!fr) {
    parts.blackjack.tipAsk(net, document.querySelector('#s_rp .laywrap'));
  }
}

let BALLEND = false;

/* the curve CSS calls cubic-bezier, so the ball can follow the wheel */
function cbzAt(a1: number, a2: number, t: number) {
  return 3 * a1 * t * (1 - t) * (1 - t) + 3 * a2 * t * t * (1 - t) + t * t * t;
}

function cbz(x1: number, y1: number, x2: number, y2: number) {
  return function (x: number) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 30; i++) {
      t = (lo + hi) / 2;
      if (cbzAt(x1, x2, t) < x) lo = t;
      else hi = t;
    }
    return cbzAt(y1, y2, t);
  };
}

const WEASE = cbz(0.12, 0.6, 0.08, 1);

/* rolls the ball round for dur seconds and into pocket k. st: degrees a pocket takes. W0, W1: where the wheel starts and stops.
   xd: you drop the ball yourself */
function ballAnim(dur: number, k: number, st: number, W0: number, W1: number, xd: boolean) {
  let res!: (value?: unknown) => void;
  const pr = new Promise(r => {
    res = r;
  });
  const b = $('ball');
  if (!b) {
    res();
    return pr;
  }
  let hb = -1;
  let hp: number | null = null;
  let ht = 0;
  let hl = false;
  const t0 = performance.now();
  const spins = isFast() ? 3 : 5;
  let pd: number | null = null;
  /* the ball going round while it waits for you: since when, from which angle and how fast */
  let held: { t: number; a: number; w: number } | null = null;
  let drop = 0;
  let a0 = 0;
  let dT = 0;
  let pk0 = 0;
  BALLEND = false;
  function rot(t: number) {
    return W0 + (W1 - W0) * WEASE(t);
  }
  function E(t: number) {
    return 1 - Math.pow(1 - t, 2.2);
  }
  function pocket(t: number) {
    return k * st - 90 + rot(t);
  }
  const th0 = pocket(0.8) + 360 * spins * E(0.8) + (Math.random() * 0.6 - 0.3) * st;
  rollStart(xd ? dur * 0.55 + 7.5 : dur * 0.58);
  app.DROPEARLY = false;
  app.DROPARM = xd;
  if (xd) {
    $('wskip').textContent = 'Tap to drop the ball';
    $('wskip').classList.add('drop');
  }
  function land() {
    if (!hl) {
      hl = true;
      rollStop();
      haptic('land');
    }
  }
  function put(ang: number, r: number) {
    const a = (ang * Math.PI) / 180;
    b.setAttribute('cx', (r * Math.cos(a)).toFixed(2));
    b.setAttribute('cy', (r * Math.sin(a)).toFixed(2));
  }
  /* you drop it yourself: it goes round until your tap. False while it is not waiting yet */
  function waiting(now: number, tw: number) {
    if (!held && tw >= 0.55) {
      held = { t: now, a: th0 - 360 * spins * E(0.55), w: (360 * spins * 2.2 * Math.pow(0.45, 1.2)) / (dur * 1000) };
      $('wskip').textContent = 'Tap to drop the ball';
      $('wskip').classList.add('drop');
      app.DROPARM = false;
      app.DROPGO = function () {
        drop = now;
      };
      if (app.DROPEARLY) {
        app.DROPGO = null;
        drop = now;
      }
    }
    if (!held) return false;
    if (drop && !dT) {
      $('wskip').textContent = 'Tap to skip';
      $('wskip').classList.remove('drop');
      rollStop();
      a0 = held.a - held.w * Math.max(0, performance.now() - held.t);
      pk0 = pocket(tw);
      dT = (((a0 - pk0) % 360) + 360) % 360;
      if (dT < 120) {
        dT += 360;
      }
      drop = performance.now();
    }
    if (!dT) {
      const el = now - held.t;
      put(held.a - held.w * el, 141);
      requestAnimationFrame(frame);
      return true;
    }
    const u = Math.min(1, (now - drop) / 500);
    if (u > 0.5 && hb < 0) {
      hb = 0;
      haptic('bounce');
    }
    const eu = 1 - Math.pow(1 - u, 2.2);
    let ang = a0 - dT * eu + (pocket(tw) - pk0) * eu;
    let r = 141 - 37 * u + 7 * Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u);
    if (u >= 1) {
      ang = pocket(tw);
      r = 104;
      land();
    }
    put(ang, r);
    if (u >= 1 && tw >= 1) {
      res();
      return true;
    }
    requestAnimationFrame(frame);
    return true;
  }
  function frame(now: number) {
    const tw = BALLEND ? 1 : Math.min(1, (now - t0) / (dur * 1000));
    if (BALLEND) {
      put(pocket(1), 104);
      land();
      res();
      return;
    }
    if (xd && waiting(now, tw)) return;
    const t = tw;
    const free = th0 - 360 * spins * E(t);
    const pk = pocket(t);
    let bl = Math.max(0, Math.min(1, (t - 0.7) / 0.2));
    bl = bl * bl * (3 - 2 * bl);
    let d = ((((pk - free) % 360) + 540) % 360) - 180;
    if (t >= 0.7) {
      if (pd !== null) {
        while (d - pd > 180) d -= 360;
        while (pd - d > 180) d += 360;
      }
      pd = d;
    }
    const to = free + d * bl;
    let far = 104;
    if (t < 0.58) far = 141;
    else if (t < 0.86) {
      const u2 = (t - 0.58) / 0.28;
      far = 141 - 37 * u2 + 8 * Math.abs(Math.sin(u2 * Math.PI * 3)) * (1 - u2);
    }
    if (t >= 0.58 && !xd) rollStop();
    if (t >= 0.58 && t < 0.86) {
      const bn = Math.floor(((t - 0.58) / 0.28) * 3);
      if (bn > hb) {
        hb = bn;
        haptic('bounce');
      }
    }
    if (t >= 0.86 && t < 1) {
      const pq = Math.round(to / st);
      if (hp !== null && pq !== hp && now - ht > 70) {
        ht = now;
        haptic('tick');
      }
      hp = pq;
    }
    if (t >= 1) land();
    put(to, far);
    if (t < 1) requestAnimationFrame(frame);
    else res();
  }
  requestAnimationFrame(frame);
  return pr;
}

export function skipSpin() {
  BALLEND = true;
  if (RSP) {
    const w = $('wheel');
    w.style.transition = 'none';
    w.style.transform = `rotate(${WANG}deg)`;
    RSP();
  }
}

/* what this area listens for, once the page is there */
export function init() {
  ringSetup();
  addEventListener('resize', lzoom);
  lzoom();
}
