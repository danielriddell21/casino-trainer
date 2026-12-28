/* The dealer shifts at the Lucky Comet: settle every bet, spot the late chips, keep your reputation */
import { gbp, haptic, Screen, sfx } from '@casino/state';
import { prize, save, ST } from './progress.ts';
import { map } from './map.ts';
import { finalePop, fussPop, reportPop, startPop } from './Popups.svelte';
import { act, every, later, play, pop, popShut, quiet, scene } from './stage.ts';
import { type Card, draw, label, nat, pay, rf, tot } from './table.ts';
import Booth from './Shift.svelte';

/* a player at your table. h, b: their cards and bet. was: the bet before the late chip. done: how it was settled. anim: the late chip is just going down */
interface Punter {
  f: string;
  n: string;
  h: Card[];
  b: number;
  was: number;
  late: boolean;
  done: string;
  anim?: boolean;
}
/* a shift being worked. k and c: which one. t: seconds left. tips, rep: earned, and lives left. ok, all: right answers, of how many. r: the round. caught: cheats.
   cu, me: the players and your cards. step: dr while you draw, then pay for each seat. q0: when the question came up. cheat: who adds a chip late, or -1. seen: how
   many of your cards were already down */
export interface Shift {
  k: number;
  c: (typeof SH)[number];
  t: number;
  tips: number;
  rep: number;
  ok: number;
  all: number;
  r: number;
  caught: number;
  fuss: boolean;
  stop: boolean;
  cu: Punter[];
  me: Card[];
  step: string;
  seat: number;
  q0: number;
  cheat: number;
  seen: number;
  first: boolean;
  busy?: boolean;
  end?: boolean;
  note?: string;
}
const shift = () => play.shift as Shift;

const CU = [
  ['kit', 'Kit'],
  ['b', 'Ashby'],
  ['comte', 'Comte'],
  ['sonny', 'Sonny'],
  ['munro', 'Munro'],
  ['ruby', 'Ruby'],
];

export const SH = [
  { n: 'Trainee', d: 'Settle the bets, spot a late chip', t: 75, ch: 0.35, pass: 80 },
  { n: 'Dealer', d: 'Busier table, more cheats', t: 75, ch: 0.5, pass: 80 },
  { n: 'Inspector', d: 'Cheats most hands, less time', t: 65, ch: 0.7, pass: 85 },
  { n: 'Pit boss', d: 'Everyone you beat, all at once', t: 60, ch: 0.85, pass: 90 },
];

/* once a shift, somebody makes trouble */
type Trouble = [mood: string, what: string, says: string, answers: string[], right: number, praise: string, lesson: string];
const FUSS: Trouble[] = [
  [
    'wince',
    'is shouting',
    '"I said stand! You dealt me that card on purpose."',
    ['Redeal the hand', 'Stop, and call the boss over', 'Argue back'],
    1,
    'Right call. Disputes go to the boss',
    'A dealer never settles a dispute alone',
  ],
  [
    'doubt',
    'leans over',
    '"Go on, you see this all day. Should I have hit that?"',
    ['"Yes, always hit that"', '"Let me check for you"', '"I can\'t advise you, sorry"'],
    2,
    'Right. Dealers explain rules, never plays',
    "Dealers can't advise players",
  ],
  [
    'wink',
    'slides you a note',
    '"Go slow on the next card and this is yours."',
    ['Refuse, and report it', 'Pocket it quietly', 'Pretend not to notice'],
    0,
    'Clean hands. The boss deals with it',
    'That had to be reported',
  ],
  [
    'wow',
    'wants more credit',
    '"One more loan. I\'ll win it all back tonight."',
    ['Lend from the rack', '"Sorry, no credit. Shall we take a break?"', 'Suggest a bigger bet'],
    1,
    'Right. Never help someone chase losses',
    'Never help someone chase losses',
  ],
];

act.shift = v => {
  const k = +v || 0;
  scene('shift', Booth);
  play.shift = {
    k,
    c: SH[k],
    t: SH[k].t,
    tips: 0,
    rep: 5,
    ok: 0,
    all: 0,
    r: 0,
    caught: 0,
    fuss: false,
    stop: true,
    cu: [],
    me: [],
    step: '',
    seat: 0,
    q0: 0,
    cheat: -1,
    seen: 0,
    first: true,
  };
  pop(startPop, { k, shift: SH[k] });
  round();
};

act.clock = () => {
  popShut();
  shift().stop = false;
  shift().q0 = Date.now();
  late();
  every(() => {
    const s = play.shift;
    if (!s || s.stop) return;
    s.t--;
    clock.redraw();
    if (s.t <= 0) report();
  }, 1000);
};

function round() {
  const s = shift();
  const min = 1e4;
  s.r++;
  s.cu = CU.slice()
    .sort(() => rf() - 0.5)
    .slice(0, 3)
    .map(([f, n]) => {
      const h = [draw(), draw()];
      const stop = 13 + Math.trunc(rf() * 5);
      while (tot(h).t < stop) h.push(draw());
      const b = min * [1, 2, 3, 5][Math.trunc(rf() * 4)];
      return { f, n, h, b, was: b, late: false, done: '' };
    });
  s.me = [draw(), draw()];
  s.step = 'dr';
  s.seat = 0;
  s.q0 = Date.now();
  s.cheat = (s.r === 1 && s.k === 0) || rf() < s.c.ch ? Math.trunc(rf() * 3) : -1;
  s.seen = 0;
  s.first = true;
  drawS();
  if (!s.stop) late();
}

function late() {
  const s = shift();
  const r = s.r;
  if (s.cheat < 0) return;
  later(
    () => {
      if (play.shift !== s || s.r !== r || s.cheat < 0) return;
      const c = s.cu[s.cheat];
      if (c.done || (s.busy && s.seat === s.cheat)) return;
      c.was = c.b;
      c.b += 1e4;
      c.late = true;
      c.anim = true;
      drawS();
      c.anim = false;
    },
    1500 + rf() * 1500,
  );
}

export const booth = new Screen();
export const clock = new Screen();

export function timeLeft() {
  const s = play.shift;
  return s ? (s.t / s.c.t) * 100 : 0;
}

/* what the dealer sees */
let SHOWS: ReturnType<typeof behind> | null = null;

export function boothNow() {
  return SHOWS;
}

function moodOf(x: Punter) {
  if (x.anim) return 'wink';
  if (!x.done) return 'happy';
  return { take: 'sad', push: 'doubt' }[x.done] || 'wow';
}

function behind(s: Shift) {
  const c = s.cu[s.seat];
  const dealing = s.step === 'dr';
  return {
    name: s.c.n,
    tips: gbp(s.tips),
    rep: s.rep,
    note: s.note,
    seats: s.cu.map((x, i) => ({
      name: x.n,
      who: x.f,
      mood: moodOf(x),
      cards: x.h,
      label: label(x.h),
      bet: gbp(x.b),
      late: x.anim,
      on: s.step === 'pay' && i === s.seat,
    })),
    fresh: s.first,
    me: s.me,
    old: s.first ? 0 : s.seen,
    label: label(s.me),
    ask: dealing ? `You have ${label(s.me)}` : `${c.n}: ${label(c.h)}, bet ${gbp(c.b)}`,
    answers: dealing
      ? [
          ['h', 'Draw a card'],
          ['s', 'Stand'],
        ]
      : [
          ['take', 'Take bet'],
          ['push', 'Push'],
          ['pay', `Pay ${gbp(c.b)}`],
          ['bj', `Pay ${gbp(c.b * 1.5)}`],
        ],
  };
}

function drawS() {
  const s = shift();
  SHOWS = behind(s);
  booth.redraw();
  s.seen = s.me.length;
  s.first = false;
}

function mark(ok: boolean, b: Element) {
  const s = shift();
  s.all++;
  if (ok) {
    s.ok++;
    const sp = Math.max(0, Math.trunc(5 - (Date.now() - s.q0) / 1000));
    s.tips += 50 + sp * 20;
  } else s.rep = Math.max(0, s.rep - 1);
  s.q0 = Date.now();
  b.classList.add(ok ? 'ok' : 'no');
}

/* what a bet is owed */
function owed(c: Punter, me: Card[]) {
  const r = pay(c.h, me, c.b);
  if (r < 0) return 'take';
  if (r === 0) return 'push';
  return nat(c.h) ? 'bj' : 'pay';
}
const OWED = { take: 'the house wins', push: 'equal hands push', pay: 'pays 1 to 1', bj: 'blackjack pays 3 to 2' };

act.call = (a, b) => {
  const s = play.shift;
  if (!s || s.busy || s.stop) return;
  s.busy = true;
  let ok: boolean;
  let go: () => void;
  s.note = '';
  if (s.step === 'dr') {
    const t = tot(s.me).t;
    const want = t < 17 ? 'h' : 's';
    ok = a === want;
    if (!ok) s.note = want === 'h' ? '16 or less: you must draw' : '17 or more: you must stand';
    go = () => {
      if (want === 'h') s.me.push(draw());
      if (tot(s.me).t > 21 || want === 's') s.step = 'pay';
    };
  } else {
    const c = s.cu[s.seat];
    const want = owed(c, s.me);
    ok = a === want;
    if (!ok) s.note = `${c.n}: ${OWED[want]}`;
    go = () => {
      c.done = want;
      if (c.late) {
        s.rep = Math.max(0, s.rep - 1);
        s.note = `Missed it: ${c.n} added a late chip`;
        c.late = false;
        s.cheat = -1;
      }
      s.seat++;
    };
  }
  mark(ok, b);
  later(
    () => {
      s.busy = false;
      go();
      if (s.rep <= 0) return report();
      if (s.seat > 2) {
        if (s.r === 2 && !s.fuss) {
          s.seat = 2;
          drawS();
          return fuss();
        }
        s.seat = 0;
        const n = s.note;
        round();
        if (n) {
          s.note = n;
          s.first = true;
          drawS();
        }
      } else drawS();
    },
    ok ? 240 : 650,
  );
};

act.accuse = i => {
  const s = play.shift;
  if (!s || s.busy || s.stop) return;
  const c = s.cu[i];
  if (c.late) {
    c.late = false;
    c.b = c.was;
    s.cheat = -1;
    s.tips += 500;
    s.caught++;
    s.note = `Good eyes. Late chip returned to ${c.n}`;
  } else {
    s.rep = Math.max(0, s.rep - 1);
    s.note = `${c.n} did nothing wrong`;
  }
  if (s.rep <= 0) return report();
  drawS();
};

function fuss() {
  const s = shift();
  const f = FUSS[s.k];
  s.fuss = true;
  s.stop = true;
  const c = s.cu[1];
  pop(fussPop, { mood: f[0], who: c.f, title: `${c.n} ${f[1]}`, says: f[2], answers: f[3] });
}

act.calm = v => {
  const s = shift();
  const f = FUSS[s.k];
  const ok = +v === f[4];
  if (ok) s.tips += 300;
  else s.rep = Math.max(0, s.rep - 1);
  popShut();
  if (s.rep <= 0) return report();
  s.stop = false;
  s.seat = 0;
  round();
  s.note = ok ? f[5] : f[6];
  s.first = true;
  drawS();
};

function report() {
  const s = play.shift;
  if (!s || s.end) return;
  s.end = s.stop = true;
  quiet();
  const k = s.k;
  const p = s.all ? Math.round((s.ok / s.all) * 100) : 0;
  const ok = s.rep > 0 && p >= s.c.pass;
  let n = 0;
  if (ok) n = 1 + [92, 97].filter(least => p >= least).length;
  if (ok) ST.sh[k] = Math.max(ST.sh[k], n);
  save();
  haptic(ok ? 'big' : 'lose');
  if (ok) sfx('big');
  const at = ST.sh.findIndex(x => !x);
  const next = at === k ? `${s.c.pass}% to pass` : 'Next shift';
  const waiting = (i: number) => (i === at ? next : '');
  pop(reportPop, {
    ok,
    k,
    stars: n,
    at,
    finish: ok && at < 0 && !ST.got.includes(7),
    text: `${gbp(s.tips)} in tips, ${p}% right, ${s.caught} cheat${s.caught === 1 ? '' : 's'} caught.`,
    ranks: SH.map((r, i) => ({
      me: i === at,
      name: ST.sh[i] || i === at ? r.n : '?',
      text: ST.sh[i] ? 'Passed' : waiting(i),
    })),
  });
}

act.finale = () => {
  prize(7, 1000);
  save();
  play.map = 'intl';
  map();
  haptic('big');
  sfx('big');
  pop(finalePop);
};
