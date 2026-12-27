/* Random events, the daily wheel, celebrations and casino tricks. */
import {
  $,
  app,
  fire,
  fmEq,
  fmFace,
  gbp,
  haptic,
  ls,
  motionOff,
  pace,
  parts,
  popMood,
  popTitle,
  popup,
  renderCoins,
  reward,
  rnd,
  saveSet,
  saveW,
  SET,
  sfx,
  toast,
  xauto,
  xclose,
  xmod,
  xq,
} from '@casino/state';
import { DAY, PSUB, WARM, dayUI, saveDay } from './daily.ts';
import { NAV } from './nav.ts';
import { coachOff, dailySpin, envelope, goldChip, prizeWheel, roughRun, scratch, slot, streakLost as streakGone } from './Popups.svelte';
import { bonus, turn } from './bonus.svelte.ts';
import { dwFill, syncUI } from './settings.ts';
import { pcDraw } from './player-card.ts';

/* milestones */
const MSP: Record<number, number> = { 3: 20, 7: 50, 14: 0, 30: 200 };

export function msType(s: number) {
  const kinds = ['scratch', 'chip', 'wheel', 'env'];
  const first = [3, 7, 14, 30].indexOf(s);
  return first >= 0 ? kinds[first] : kinds[(s / 30) % 4];
}

export function milestone(s: number) {
  if (DAY.ms[s]) return;
  app.MSS = s;
  MSLAB = 'Streak bonus';
  msShow(msType(s), MSP[s] ?? 100, `🔥 ${s}-day streak!`, s);
}

export let MSLAB = 'Streak bonus';

/* random events (none in Coach mode), saved in ct_ev. e: house budget for Play prizes, w: wins in a row in Play, r: right answers in a row in Practice, b: wins
   or right answers at the top chance without an event, each a 5% better chance of a bigger prize (all three reset on leaving the tab), last: last event (never
   twice in a row), cn and ca: hands played in Coach since the last ask to switch, and asks so far */
export const EVP = { e: 0, w: 0, r: 0, b: 0, last: '', cn: 0, ca: 0 };
let EVV = '';
const EVWI = [0.01, 0.03, 0.06, 0.12, 0.24];

/* what each event can pay, and how likely each prize is (of 100) */
const EVT: Record<string, number[][]> = {
  rain: [
    [1, 65],
    [2, 22],
    [5, 10],
    [10, 3],
  ],
  chip: [
    [0.5, 22],
    [1, 42],
    [2, 20],
    [5, 11],
    [10, 4],
    [25, 1],
  ],
  scratch: [
    [0.25, 15],
    [0.5, 20],
    [1, 35],
    [2, 16],
    [5, 9],
    [10, 3],
    [25, 1.3],
    [50, 0.5],
    [100, 0.2],
  ],
  wheel: [
    [0.25, 14],
    [0.5, 18],
    [1, 34],
    [2, 18],
    [5, 10],
    [10, 4],
    [25, 1.5],
    [50, 0.5],
  ],
  slot: [
    [0.25, 12],
    [0.5, 15],
    [1, 35],
    [2, 25],
    [5, 9.5],
    [10, 3],
    [25, 0.5],
  ],
};

/* the least and the most an event pays. EVRN: a coin rain's prize as [a coin's worth, how many] */
const EVMIN: Record<string, number> = { rain: 1, chip: 0.5, scratch: 0.25, wheel: 1, slot: 1 };
const EVCAP: Record<string, number> = { rain: 5, chip: 10, scratch: 50, wheel: 25, slot: 10 };
const EVRN: Record<number, number[]> = { 1: [0.25, 4], 2: [0.25, 8], 5: [0.5, 10], 10: [1, 10] };

function evSave() {
  ls('ct_ev', EVP);
}

function evOff() {
  return SET.level === 'coach' || WARM || DAY.wu < parts.practice.today() || RAIN;
}

function evZero() {
  Object.assign(EVP, { w: 0, r: 0, b: 0 });
  evSave();
}

export function evTab() {
  if (EVV && EVV !== NAV.v) {
    evZero();
  }
  EVV = NAV.v;
}

function evStep(n: number) {
  return EVWI[Math.min(EVWI.length, Math.max(1, n)) - 1];
}

function evMiss(n: number) {
  if (n >= EVWI.length) {
    EVP.b++;
  }
}

function evKind(L: string[]) {
  const o = L.filter(k => k !== EVP.last);
  return o[rnd(o.length)];
}

function evDraw(t: string, b: number, max: number) {
  const T = EVT[t];
  let x = Math.random() * 100;
  let k = 0;
  while (k < T.length - 1 && x >= T[k][1]) {
    x -= T[k][1];
    k++;
  }
  if (k < T.length - 1 && Math.random() < 0.05 * b) {
    k++;
  }
  while (k > 0 && T[k][0] > max) {
    k--;
  }
  return T[k][0];
}

function evEdge() {
  if (NAV.g !== 'rl') return app.EDGE;
  return SET.partage ? 0.0135 : 0.027;
}

function evHead() {
  return EVP.w >= 3 ? 'On a roll! A little extra' : 'One from the house';
}

/* Practice prizes stop at half the event's Play maximum (EVCAP) */
export function evPrac(t: string, b: number) {
  return Math.min(EVCAP[t], evDraw(t, b, 100));
}

/* the wheel and slot only show prizes this event can pay */
function evTops(t: string, max: number, pr?: boolean) {
  return EVT[t].map(x => (pr ? Math.min(EVCAP[t], x[0]) : x[0])).filter(v => v <= max);
}

function evSeg(max: number, pr?: boolean) {
  const a = evTops('wheel', max, pr);
  const o = [];
  for (let i = 0; i < 8; i++) {
    o.push(a[a.length < 8 ? i % a.length : (i * 3) % 8]);
  }
  return o;
}

function evShow(t: string, amt: number, hd: string, max: number, pr?: boolean) {
  if (t === 'rain') {
    coinRain(EVRN[amt][0], EVRN[amt][1]);
    return;
  }
  if (t === 'slot') {
    slotShow(amt, evTops('slot', max, pr).pop() as number, pr);
    return;
  }
  xq(() => {
    MSLAB = 'Bonus';
    if (t === 'wheel') {
      MWS = evSeg(max, pr);
      MWK = MWS.indexOf(amt);
    }
    msShow(t, amt, hd);
  });
}

export function evPlay(net: number, st: number) {
  setTimeout(parts.practice.badgeCheck, 1200);
  const P = EVP;
  if (SET.level === 'coach') {
    coachAsk();
    evZero();
    return;
  }
  if (net < 0) {
    P.w = 0;
    P.b = 0;
  }
  P.e += 0.75 * st * Math.max(0.003, evEdge());
  if (net > 0) {
    P.w++;
    if (!evPick()) {
      evMiss(P.w);
    }
  }
  evSave();
}

export function lvlSet(v: string) {
  SET.level = v;
  saveSet();
  syncUI();
  if (parts.blackjack.G.phase !== 'confirm' && parts.blackjack.G.phase !== 'pause') {
    if (v !== 'coach' && parts.blackjack.G.coach && parts.blackjack.G.coach.hd === 'Hint') parts.blackjack.G.coach = null;
    parts.blackjack.render();
  }
  if (!app.RSPIN) parts.roulette.rCoach();
}

/* after 25 hands or spins in Coach, then every 100, three times at most: events only happen with the coach off */
function coachAsk() {
  const P = EVP;
  P.cn++;
  if (P.ca > 2 || P.cn < (P.ca ? 100 : 25) || WARM || DAY.wu < parts.practice.today() || !$('xmod').hidden) return;
  P.cn = 0;
  P.ca++;
  setTimeout(() => {
    xauto(coachOff);
  }, 1500);
}

function evPick() {
  const P = EVP;
  const max = P.e;
  if (evOff() || !$('xmod').hidden || max < 0.25 || Math.random() >= evStep(P.w)) return false;
  const t = evKind(Object.keys(EVT).filter(k => EVMIN[k] <= max));
  if (!t) return false;
  const amt = evDraw(t, P.b, max);
  const hd = evHead();
  P.e -= amt;
  P.last = t;
  P.b = 0;
  setTimeout(() => {
    evShow(t, amt, hd, max);
  }, 1500);
  return true;
}

const MWB = [50, 75, 100, 60, 150, 80, 120, 90];
var MWS = MWB;
var MWK = 0;

function msShow(t: string, amt: number, head: string, s?: number) {
  haptic('big');
  celebrate();
  const p = { title: popTitle(head), mood: popMood(head), amt };
  turn('ready');
  if (t === 'scratch') {
    xmod(scratch, p);
    setTimeout(scratchInit, 50);
  } else if (t === 'chip') {
    xmod(goldChip, { title: head, amt });
  } else if (t === 'wheel') {
    if (s) {
      MWS = MWB;
      MWK = rnd(8);
    }
    xmod(prizeWheel, Object.assign(p, { prizes: MWS }));
  } else {
    xmod(envelope, { title: head, days: s, amt });
  }
}

export function scratchOpen() {
  const c = $('scc');
  c.style.transition = 'opacity .4s';
  c.style.opacity = '0';
  if (bonus.step !== 'done') {
    turn('done');
    haptic('win');
  }
}

/* the first tap turns the chip or opens the envelope; a moment later it can be collected, unless another popup has taken its place */
function later(ms: number) {
  const n = popup.now;
  setTimeout(() => {
    if (popup.now === n) {
      turn('done');
    }
  }, ms);
}

export function chipFlip() {
  if (bonus.step !== 'ready') return;
  turn('busy');
  haptic('tap');
  sfx('chip');
  later(pace(250));
}

export function envOpen() {
  if (bonus.step !== 'ready') return;
  turn('busy');
  haptic('good');
  sfx('deal');
  later(700);
}

function scratchInit() {
  const w = $('scr');
  const c = $('scc');
  if (!w || !c) return;
  const r = w.getBoundingClientRect();
  const dpr = devicePixelRatio || 1;
  c.width = r.width * dpr;
  c.height = r.height * dpr;
  const x = c.getContext('2d');
  x.scale(dpr, dpr);
  const g = x.createLinearGradient(0, 0, r.width, r.height);
  g.addColorStop(0, '#bfc5cc');
  g.addColorStop(0.5, '#eef1f4');
  g.addColorStop(1, '#9aa2ab');
  x.fillStyle = g;
  x.fillRect(0, 0, r.width, r.height);
  x.fillStyle = 'rgba(0,0,0,.35)';
  x.font = '700 13px system-ui';
  x.textAlign = 'center';
  for (let i = 0; i < 3; i++) x.fillText('SCRATCH', (r.width * (i * 2 + 1)) / 6, r.height / 2 + 4);
  x.globalCompositeOperation = 'destination-out';
  x.fillStyle = '#000';
  let down = false;
  let last = 0;
  function at(e: PointerEvent) {
    const b = c.getBoundingClientRect();
    x.beginPath();
    x.arc(e.clientX - b.left, e.clientY - b.top, 18, 0, 7);
    x.fill();
    const n = performance.now();
    if (n - last > 60) {
      last = n;
      haptic('brush');
      check();
    }
  }
  function check() {
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let cl = 0;
    let tot = 0;
    for (let i = 3; i < d.length; i += 64) {
      tot++;
      if (d[i] < 40) cl++;
    }
    if (cl / tot > 0.55) {
      scratchOpen();
    }
  }
  c.addEventListener('pointerdown', e => {
    down = true;
    c.setPointerCapture(e.pointerId);
    at(e);
  });
  c.addEventListener('pointermove', e => {
    if (down) at(e);
  });
  c.addEventListener('pointerup', () => {
    down = false;
    check();
  });
}

/* a spinning wheel or slot (els) that settles after ms, then done(). Tapping it or its button skips: it eases to its place in a quarter second. Taps in the
   first 400ms don't count, so a double tap on Spin can't skip */
export let FXSK: (() => void) | null = null;

function fxRun(els: HTMLElement[], ms: number, done: () => void) {
  const run = { go: false };
  const t0 = Date.now();
  const t = setTimeout(fin, ms);
  function fin() {
    FXSK = null;
    done();
  }
  if (ms > 400) {
    turn('skip');
  }
  FXSK = function () {
    if (run.go || Date.now() - t0 < 400) return;
    run.go = true;
    clearTimeout(t);
    app.FXT = Date.now() + 270;
    els.forEach(el => {
      const to = el.style.transform;
      const at = getComputedStyle(el).transform;
      el.style.transition = 'none';
      el.style.transform = at;
      el.getBoundingClientRect();
      el.style.transition = 'transform .25s ease-out';
      el.style.transform = to;
    });
    setTimeout(fin, 270);
  };
  return run;
}
/* a prize wheel ticks as each prize passes the pointer, so it slows down as the wheel does. The first turns pass too fast to hear them all */
const TICKGAP = 70;
function wheelTicks(wheel: HTMLElement) {
  const run = FXSK;
  let prize = 0;
  let last = 0;
  requestAnimationFrame(function look(time) {
    if (FXSK !== run || !wheel.isConnected) return;
    const turned = new DOMMatrix(getComputedStyle(wheel).transform);
    const at = Math.round(Math.atan2(turned.b, turned.a) / (Math.PI / 4));
    if (at !== prize && time - last > TICKGAP) {
      haptic('tick');
      last = time;
      prize = at;
    }
    requestAnimationFrame(look);
  });
}

/* right after a skip the result buttons ignore taps, so a second tap can't collect or pay by accident */
export function fxHold() {
  return Date.now() - app.FXT < 400;
}

export function wheelSpin() {
  const seg = MWS;
  const k = MWK;
  const sv = $('mwsv');
  turn('busy');
  const rot = 360 * 5 + (360 - k * 45);
  const dur = pace(3.2);
  sv.style.transition = dur ? `transform ${dur}s cubic-bezier(.15,.7,.1,1)` : 'none';
  sv.style.transform = `rotate(${rot}deg)`;
  fxRun([sv], dur * 1000 + 100, () => {
    haptic('big');
    turn('done', { won: seg[k] });
  });
  if (dur) {
    wheelTicks(sv);
  }
}

/* ---------- celebrations ---------- */
function celXtra(t: string, p: HTMLElement, i: number) {
  const sp = p.style;
  if (t === 'flames') {
    sp.left = `${35 + Math.random() * 30}vw`;
    sp.top = '72vh';
    sp.setProperty('--dx', `${(Math.random() - 0.5) * 70}px`);
    sp.setProperty('--dy', `${-140 - Math.random() * 220}px`);
    sp.background = ['#ff7a1a', '#ffb02e', '#ff3d2e', '#ffd76a'][i % 4];
    sp.color = sp.background;
  } else if (t === 'snow') {
    const z = Math.random();
    const w = 6 + z * 16;
    sp.left = `${Math.random() * 104 - 2}vw`;
    sp.top = '-5vh';
    sp.width = sp.height = `${w}px`;
    sp.setProperty('--dx', `${(Math.random() - 0.5) * 150}px`);
    sp.setProperty('--dy', `${innerHeight * (0.55 + z * 0.55)}px`);
    sp.setProperty('--r', `${(Math.random() - 0.5) * 420}deg`);
    sp.animationDuration = `${3.1 - z * 1.1}s`;
    sp.animationDelay = `${Math.random() * 0.25}s`;
    if (z < 0.45) {
      p.classList.add('dot');
    }
  } else if (t === 'goldrain') {
    sp.left = `${Math.random() * 100}vw`;
    sp.top = '-2vh';
    sp.setProperty('--dx', `${(Math.random() - 0.5) * 30}px`);
    sp.setProperty('--dy', `${320 + Math.random() * 380}px`);
    sp.background = ['#ffd76a', '#e0bf63', '#fff1b8'][i % 3];
  }
}

export function celebrate(force?: boolean) {
  const t = parts.shop.SHOP.eq.cel;
  if (t === 'none' || motionOff()) return;
  const n = t === 'fireworks' ? 3 : 1;
  const host = document.body;
  sfx(t === 'flames' || t === 'goldrain' || t === 'snow' ? 'sparks' : t);
  fire('celebrated', t);
  const many = { confetti: 40, snow: 54 }[t] ?? 28;
  for (let b = 0; b < n; b++) {
    setTimeout(() => {
      const cx = t === 'fireworks' ? 20 + Math.random() * 60 : 50;
      const cy = t === 'fireworks' ? 20 + Math.random() * 30 : 35;
      for (let i = 0; i < many; i++) {
        const p = document.createElement('i');
        p.className = `cfx ${t}`;
        const a = Math.random() * Math.PI * 2;
        const d = 80 + Math.random() * 140;
        p.style.left = `${cx}vw`;
        p.style.top = `${cy}vh`;
        p.style.setProperty('--dx', `${Math.cos(a) * d}px`);
        p.style.setProperty('--dy', `${Math.sin(a) * d + (t === 'confetti' ? 160 : 40)}px`);
        p.style.setProperty('--r', `${Math.random() * 720}deg`);
        if (t === 'confetti') p.style.background = ['#ff5d8f', '#ffd76a', '#7af', '#86e0ac', '#c58aff'][i % 5];
        if (t === 'fireworks') p.style.background = ['#ffd76a', '#7af', '#ff7a7a', '#86e0ac'][b % 4];
        celXtra(t, p, i);
        host.appendChild(p);
        setTimeout(() => p.remove(), t === 'snow' ? 3400 : 1500);
      }
    }, b * 350);
  }
}

/* ---------- daily wheel ---------- */
const DWP = [
  [0.25, 30],
  [50, 0.5],
  [0.5, 20],
  [10, 5],
  [1, 18],
  [25, 1.5],
  [2, 15],
  [5, 10],
];

export function dailyWheel() {
  if (app.DWQ || DAY.dw === parts.practice.today()) return;
  app.DWQ = true;
  const seg = DWP.map(x => x[0]);
  xq(() => {
    turn('ready');
    xmod(dailySpin, { prizes: seg, fill: dwFill });
  });
}

let DWROT = 0;

export function dwSpin() {
  const r = Math.random() * 100;
  let acc = 0;
  let k = 0;
  for (let i = 0; i < DWP.length; i++) {
    acc += DWP[i][1];
    if (r < acc) {
      k = i;
      break;
    }
  }
  const v = DWP[k][0];
  const sv = $('mwsv');
  turn('busy');
  let off = 0;
  if (v < 5 && Math.random() < 0.4) {
    const nb = [(k + 1) % 8, (k + 7) % 8];
    const big = nb.filter(j => DWP[j][0] >= 10)[0];
    if (big !== undefined) off = (big === (k + 1) % 8 ? -1 : 1) * 19;
  }
  const base = DWROT - (DWROT % 360) + 360 * 5 + ((360 - k * 45) % 360);
  DWROT = base;
  const dur = pace(3);
  sv.style.transition = dur ? `transform ${dur}s cubic-bezier(.15,.7,.1,1)` : 'none';
  sv.style.transform = `rotate(${base + off}deg)`;
  fxRun([sv], dur * 1000 + 100, () => {
    haptic(v >= 10 ? 'big' : 'good');
    if (v >= 10) {
      celebrate(true);
    }
    turn('done', { won: v, near: !!off });
  });
  if (dur) {
    wheelTicks(sv);
  }
}

/* ---------- random events ---------- */
export let GOLD = false;
export let HOT = 0;

export function evCheck(ok: boolean) {
  if (
    !ok ||
    parts.practice.inG(parts.practice.STORM) ||
    parts.practice.inG(parts.practice.UNIT) ||
    parts.practice.inG(parts.practice.PLACE) ||
    evOff()
  ) {
    return;
  }
  if (Math.random() >= evStep(EVP.r)) {
    if (!parts.practice.PQ.lk) {
      evMiss(EVP.r);
    }
    evSave();
    return;
  }
  const t = evKind(Object.keys(EVT).concat('gold', 'hot'));
  const b = EVP.b;
  EVP.last = t;
  EVP.b = 0;
  EVP.r = 0;
  evSave();
  setTimeout(() => {
    if (t === 'gold') {
      GOLD = true;
      evToast('Golden hand next: get it right for 5× coins');
      dayUI();
    } else if (t === 'hot') {
      HOT = 5;
      evToast('🔥 Hot streak: your next 5 right answers pay double');
      dayUI();
    } else evShow(t, evPrac(t, b), 'One from the house', 50, true);
  }, 700);
}

export function evToast(t: string, sad?: boolean) {
  toast(t);
  haptic(sad ? 'bad' : 'good');
}

export function noMoney() {
  evToast('Not enough in the pot', true);
}

export function evMult() {
  let m = 1;
  if (GOLD) m *= 5;
  if (HOT > 0) m *= 2;
  return m;
}

const T0 = Date.now();
let SESSN = 0;
let SALECHK = 0;

function warmed() {
  return SESSN >= 15 && Date.now() - T0 >= 5 * 60000;
}

export function evUse(ok: boolean) {
  SESSN++;
  if (!ok || SET.level === 'coach') {
    EVP.r = 0;
    EVP.b = 0;
  } else if (!parts.practice.PQ.lk) {
    EVP.r++;
  }
  evSave();
  if (!SALECHK && warmed() && !PSUB) {
    SALECHK = 1;
    setTimeout(saleMaybe, 1500);
  }
  if (GOLD) {
    GOLD = false;
    const tb = document.querySelector('.panel:not([hidden]) .dtbl');
    if (tb) {
      tb.classList.remove('golden');
    }
  }
  if (ok && HOT > 0) {
    HOT--;
  }
  dayUI();
}

/* floor manager's slot machine: the prize is drawn first, the reels are set to show it; 40% of pairs stage a near miss on 7s */
/* the slot that is open. v: the prize drawn. top: the best it could pay. re: it can be pulled again. on: it has been pulled. o: how it came out */
interface Slot {
  v: number;
  top: number;
  re?: boolean;
  on?: number;
  o?: ReturnType<typeof slOut>;
}
export let SLM: Slot | null = null;
const SLT: Record<number, string> = { 0.25: 'mix', 0.5: 'mix', 1: 'pair', 2: 'pair', 5: 'three', 10: 'three' };

export function slSym(k: string) {
  const w = fmEq();
  if (k === '7') return '<b class="s7">7</b>';
  if (k.charAt(0) === 'f') {
    const m = k.split(':');
    return fmFace(m[1], 38, m[2] || w);
  }
  return `<b class="${'♥♦'.includes(k) ? 'sr' : 'sb'}">${k}</b>`;
}

function slBase() {
  const w = fmEq();
  const o = ['j', 'g', 'b', 'h'].filter(x => x !== w)[0];
  return ['7', '♠', '♥', '♦', '♣', `f:happy:${w}`, `f:wow:${o}`];
}

function slOut(v: number, top: number) {
  const t = v === top && v >= 5 ? '777' : SLT[v];
  const B = slBase();
  const nb = B.slice(1);
  const a = nb[rnd(nb.length)];
  let line: string[];
  let near = false;
  if (t === '777') {
    line = ['7', '7', '7'];
  } else if (t === 'three') {
    line = [a, a, a];
  } else if (t === 'pair') {
    near = Math.random() < 0.4;
    if (near) {
      line = ['7', '7', `f:wink:${fmEq()}`];
    } else {
      const b = nb.filter(x => x !== a)[rnd(nb.length - 1)];
      line = [a, a, b];
      line.splice(rnd(3), 0, line.pop() as string);
    }
  } else {
    line = [];
    const pool = B.slice();
    for (let i = 0; i < 3; i++) {
      line.push(pool.splice(rnd(pool.length), 1)[0]);
    }
  }
  return { t, v, line, near };
}

function slStrip(fin: string, n: number, near: boolean) {
  const B = slBase();
  const c: string[] = [];
  for (let i = 0; i < n; i++) {
    c.push(B[rnd(B.length)]);
  }
  c[0] = B[1 + rnd(4)];
  c[1] = fin;
  c[2] = near ? '7' : B[1 + rnd(4)];
  return c;
}

/* v: the prize drawn for the free pull, top: the best it could pay, re: offer the paid re-pull (Practice only) */
function slotShow(v: number, top: number, re?: boolean) {
  xq(() => {
    SLM = { v, top, re };
    MSLAB = 'Slot';
    const B = slBase();
    turn('ready', {
      mood: 'happy',
      title: 'One on the house',
      text: 'Fancy a free pull?',
      lit: [],
      reels: [0, 1, 2].map(i => [B[1 + i], B[(i + 5) % 7], B[2 + i]]),
    });
    xmod(slot, { again: re });
  });
}

export function slPull() {
  if (!SLM || SLM.on) return;
  SLM.on = 1;
  const o = slOut(SLM.v, SLM.top);
  const lv = document.querySelector('#xmod .slv');
  SLM.o = o;
  turn('busy');
  if (lv) {
    lv.classList.add('dn');
    setTimeout(() => {
      lv.classList.remove('dn');
    }, 300);
  }
  haptic('tap');
  sfx('chip');
  const strips = [...document.querySelectorAll<HTMLElement>('#slw .sls')];
  let last = 0;
  const h = (strips[0].firstChild as HTMLElement).offsetHeight || 46;
  const len = (i: number) => 18 + i * 6 + (o.near && i === 2 ? 8 : 0);
  turn('busy', {
    reels: o.line.map((k, i) => slStrip(k, len(i), o.near && i === 2)),
  });
  strips.forEach((st, i) => {
    const slow = o.near && i === 2;
    const n = len(i);
    const d = pace(slow ? 3.6 : 1.1 + i * 0.45);
    st.style.transition = 'none';
    st.style.transform = `translateY(${-(n - 3) * h}px)`;
    st.getBoundingClientRect();
    st.style.transition = d ? `transform ${d}s ${slow ? 'cubic-bezier(.1,.6,.05,1)' : 'cubic-bezier(.2,.75,.25,1.02)'}` : 'none';
    st.style.transform = 'translateY(0)';
    last = Math.max(last, d);
    setTimeout(() => {
      if (!run.go) {
        haptic('tick');
        sfx('tap');
      }
    }, d * 1000);
  });
  const run = fxRun(strips, last * 1000 + 150, slDone);
}

/* how the floor manager takes it: his mood, a title and a few words */
const SLSAY: Record<string, [mood: string, title: string, text: string]> = {
  near: ['wink', 'So close…', 'Two sevens. The third one just rolled by.'],
  777: ['wow', 'Jackpot!', "Three sevens. Don't get used to it."],
  three: ['wow', 'Three of a kind!', 'Not bad at all.'],
  pair: ['happy', 'A pair', 'Small win.'],
  mix: ['wink', 'No line', 'Have a little something anyway.'],
};

function slDone() {
  const o = SLM?.o;
  if (!o || !$('slw')) return;
  const big = o.t === '777' || o.t === 'three';
  const hd = SLSAY[o.near ? 'near' : o.t];
  turn('done', {
    won: o.v,
    mood: hd[0],
    title: hd[1],
    text: hd[2],
    lit: o.t === 'mix' ? [] : o.line.map((k, i) => o.t !== 'pair' || o.line.indexOf(k) !== i || o.line.lastIndexOf(k) !== i),
  });
  haptic(big ? 'big' : 'good');
  if (big) {
    celebrate(true);
  }
}

function coinRain(cv: number, n: number) {
  const all = n * cv;
  if (motionOff()) {
    reward(all, 'Coin rain');
    evToast(`Coin rain! ${gbp(all)} to your pot`);
    return;
  }
  const L = document.createElement('div') as HTMLElement as Rain;
  L.className = 'rainl';
  document.body.appendChild(L);
  let got = 0;
  sfx('rain');
  evToast('Coin rain! Tap or swipe the coins');
  const fl = L.getBoundingClientRect().height + 4;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('button');
    c.className = 'rcoin';
    c.dataset.k = 'rain';
    c.style.left = `${5 + Math.random() * 85}%`;
    L.appendChild(c);
    rainGone(
      c,
      c.animate([{ transform: 'translateY(0) rotate(0deg)' }, { transform: `translateY(${Math.round(fl - Math.random() * 40)}px) rotate(360deg)` }], {
        duration: 1600 + Math.random() * 800,
        delay: Math.random() * 2200,
        easing: 'cubic-bezier(.45,0,.9,.6)',
        fill: 'both',
      }),
    );
  }
  RAIN = {
    add(el) {
      if (!el.isConnected) return;
      got++;
      el.remove();
      app.WALLET += cv;
      saveW();
      haptic('coin');
      rainLeft(L);
    },
  };
  rainSweep(L);
  L.end = function () {
    L.end = function () {};
    L.classList.add('out');
    setTimeout(() => {
      L.remove();
      RAIN = null;
      if (got) {
        evToast(`🪙 You grabbed ${gbp(got * cv)}`);
      }
    }, 400);
  };
  setTimeout(() => {
    L.end();
  }, 5200);
}

/* a landed coin can be grabbed for half a second, then it's gone */
function rainGone(c: Element, a: Animation) {
  a.onfinish = function () {
    setTimeout(() => {
      const L = c.parentNode as Rain | null;
      c.remove();
      if (L) {
        rainLeft(L);
      }
    }, 500);
  };
}

type Rain = HTMLElement & { end: () => void };

function rainLeft(L: Rain) {
  if (!L.querySelector('.rcoin')) {
    L.end();
  }
}

/* a finger anywhere on the rain layer grabs every coin within 30px of it, so a swipe sweeps them up */
function rainSweep(L: Rain) {
  let on = false;
  function hit(e: PointerEvent) {
    if (!RAIN) return;
    L.querySelectorAll('.rcoin').forEach(c => {
      const r = c.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (dx * dx + dy * dy < 900) {
        RAIN?.add(c);
      }
    });
  }
  L.addEventListener('pointerdown', e => {
    on = true;
    hit(e);
  });
  L.addEventListener('pointermove', e => {
    if (on) hit(e);
  });
  L.addEventListener('pointerup', () => {
    on = false;
  });
  L.addEventListener('pointercancel', () => {
    on = false;
  });
}

/* the coin rain that is falling */
export let RAIN: { add: (coin: Element) => void } | null = null;

/* ---------- dark patterns ---------- */
function repairCost() {
  return 50 * Math.pow(2, DAY.rep || 0);
}

export function streakLost() {
  const td = parts.practice.today();
  if (!DAY.streak || DAY.last >= td - 1 || DAY.lostSeen === td) return;
  const lost = DAY.streak;
  const canFix = DAY.last === td - 2;
  DAY.lostSeen = td;
  if (!canFix) {
    DAY.streak = 0;
  }
  saveDay();
  xauto(streakGone, { days: lost, repair: canFix ? repairCost() : 0 });
}

export function streakRepair() {
  const c = repairCost();
  if (app.WALLET < c) {
    noMoney();
    return;
  }
  app.WALLET -= c;
  saveW();
  DAY.last = parts.practice.today() - 1;
  DAY.rep = (DAY.rep || 0) + 1;
  saveDay();
  xclose();
  dayUI();
  celebrate(true);
  evToast(`🔥 ${DAY.streak}-day streak repaired. Next repair costs £${repairCost()}`);
}

/* flash sales */
export interface Sale {
  c: string;
  id: string;
  pct: number;
  until: number;
}
export function saleGet(): Sale | null {
  const s = ls('ct_sale');
  if (s && s.until > Date.now()) return s;
  return null;
}

function saleMaybe(force?: boolean) {
  if (saleGet()) return;
  if (!force && Math.random() > 0.35) return;
  const cats = Object.keys(parts.shop.SHOPI);
  const pool: [kind: string, id: string, name: string][] = [];
  cats.forEach(c => {
    parts.shop.SHOPI[c].it.forEach(x => {
      if (x[2] > 0 && !parts.shop.SHOP.own[`${c}.${x[0]}`] && parts.shop.uOpen(c, x[0])) pool.push([c, x[0], x[1]]);
    });
  });
  if (!pool.length) return;
  const p = pool[rnd(pool.length)];
  const pct = [30, 40, 50][rnd(3)];
  ls('ct_sale', { c: p[0], id: p[1], pct, until: Date.now() + (1 + rnd(3)) * 3600000 });
  setTimeout(() => {
    evToast(`🛍 Flash sale: ${p[2]} ${pct}% off. Ends soon!`);
  }, 2500);
}

export function salePrice(c: string, id: string, base: number) {
  const s = saleGet();
  return s && s.c === c && s.id === id ? Math.round((base * (100 - s.pct)) / 100) : base;
}

export function saleLeft() {
  const s = saleGet();
  if (!s) return '';
  const m = Math.max(0, Math.round((s.until - Date.now()) / 60000));
  return `${Math.floor(m / 60)}h ${`0${m % 60}`.slice(-2)}m`;
}

/* expiring coins */
export function coinExpire() {
  const now = Date.now();
  const n = app.PCOINS.length;
  const nts = app.PCOINS.some(c => !c.ts);
  app.PCOINS = app.PCOINS.filter(c => {
    c.ts = c.ts || now;
    return now - c.ts < 7 * 864e5;
  });
  if (nts && app.PCOINS.length === n) {
    ls('ct_coins', app.PCOINS);
  }
  if (app.PCOINS.length < n) {
    ls('ct_coins', app.PCOINS);
    renderCoins();
    evToast(`💨 ${n - app.PCOINS.length} uncollected coin${n - app.PCOINS.length > 1 ? 's' : ''} expired`);
  }
}

/* win-back */
let PSN = 0;
let WBK = false;

export function psnAdd(n: number) {
  PSN += n;
}

export function hapNet(n: number, big: number) {
  if (n >= big) return 'big';
  if (n > 0) return 'win';
  return n < 0 ? 'lose' : 'tap';
}

export function winBack() {
  if (WBK || PSN > -30) return;
  WBK = true;
  const dn = -PSN;
  setTimeout(() => {
    if (PSN > -30) {
      WBK = false;
      return;
    }
    xauto(roughRun, { down: dn });
  }, 1200);
}

export function badgeNow() {
  app.BCT = 0;
  parts.practice.badgeCheck();
  pcDraw();
}
