/* Money, saving, haptics, popups and the settings in force. Everything else leans on it. */
import type { Snippet } from 'svelte';
import { Screen } from './screen.svelte.ts';
import { popupShow } from './popup.svelte.ts';
import { app } from './state.svelte.ts';
import { wentWrong } from './log.ts';
import { sfx, soundRenew } from './sound.ts';
import { bestAct, Engine, HOUSE_RULES, P0, probs, SU } from '@casino/rules';
import { parts } from './parts.ts';

/* moments that a file loaded later can join in with: hook('drawn', f) there, fire('drawn') here. A name nothing has joined does nothing.
   season: it may have started or ended, or the setting changed     drawn: a table was redrawn     shown: another page or game
   dealing: a hand or spin of your own starts     wheelTurns     bigWin: 'blackjack', or 'number' for a number that came up     celebrated: with the win effect
   swept: cards or chips go off the table, with their path, seconds and size     dragged, letGo, leaving, arrived: a page or card under a finger    
   shakeWanted: its switch went on
   soundNew: there is a new sound to play on, see sound.ts     unsaved: the phone wouldn't save something */
type Hook = (...about: any[]) => void;
const HOOKS: Record<string, Hook[]> = {};
export function hook(name: string, run: Hook) {
  HOOKS[name] ||= [];
  HOOKS[name].push(run);
}
export function fire(name: string, ...about: unknown[]) {
  (HOOKS[name] || []).forEach(run => run(...about));
}

export function fbOn(id: string, on: boolean) {
  const w = $(id);
  if (on) {
    const n = document.querySelector<HTMLElement>('.nav');
    if (n) document.documentElement.style.setProperty('--navh', `${n.offsetHeight}px`);
  }
  w.classList.toggle('on', on);
}

export let HSW: HTMLLabelElement | null = null;

function walFit() {
  const v = document.getElementById('walv');
  if (!v) return;
  const n = v.textContent.length;
  let fs = '';
  if (n > 7) {
    fs = '14px';
  }
  if (n > 8) {
    fs = '12px';
  }
  v.style.fontSize = fs;
}

const GSND: Record<string, number> = { bounce: 1, tick: 1, land: 1, coin: 1 };
/* FLY: money still in the air. It is in WALLET already, but the counter only adds it as each chip or coin lands */
let FLY = 0;

function walDraw() {
  $('walv').textContent = walFmt(Math.max(0, app.WALLET - FLY));
}

function walLand(v: number) {
  FLY = Math.max(0, Math.round((FLY - v) * 100) / 100);
  walDraw();
}

/* got: what this win has just added to the pot, stake included */
export function winSnd(net: number, from: Element | null, got: number) {
  if (net > 0) {
    sfx('chips');
    chipFly(from, net, got);
  }
}

export function chipFly(from: Element | null, net: number, got: number) {
  const w = document.getElementById('wal');
  if (got <= 0 || motionOff() || !from || !w?.animate) return;
  const fr = from.getBoundingClientRect();
  const n = net >= 30 ? 8 : 4;
  const x = fr.left + fr.width / 2;
  const y = fr.top + fr.height / 2;
  FLY += got;
  walDraw();
  function upTo(k: number) {
    return k === n ? got : Math.floor((got * k) / n);
  }
  for (let i = 0; i < n; i++) {
    const v = upTo(i + 1) - upTo(i);
    const cls = i % 2 ? 'c5' : 'c2';
    flyToPot(
      `flyc ${i % 3 === 0 ? 'c10' : cls}`,
      x + (Math.random() - 0.5) * 60,
      y + (Math.random() - 0.5) * 30,
      0,
      [0.7, 1.1],
      { duration: 650, delay: i * 60, easing: 'ease-in' },
      () => {
        walLand(v);
        sfx('chip');
      },
    );
  }
}

/* one chip or coin on its way to the pot, from x and y. drift: how far it may stray halfway. sizes: at the start and halfway */
function flyToPot(look: string, x: number, y: number, drift: number, sizes: [number, number], time: KeyframeAnimationOptions, landed: () => void) {
  const pot = $('wal');
  const to = pot.getBoundingClientRect();
  const piece = document.createElement('i');
  const dx = to.left + to.width / 2 - x;
  const dy = to.top + to.height / 2 - y;
  piece.className = look;
  piece.style.cssText = `left:${x - 11}px;top:${y - 11}px;opacity:0`;
  document.body.appendChild(piece);
  const steps = [
    { opacity: 1, transform: `translate(0,0) scale(${sizes[0]})` },
    { opacity: 1, transform: `translate(${dx * 0.35 + (Math.random() - 0.5) * drift}px,${dy * 0.35 - 40}px) scale(${sizes[1]})`, offset: 0.35 },
    { opacity: 1, transform: `translate(${dx}px,${dy}px) scale(.55)` },
  ];
  piece.animate(steps, { ...time, duration: Number(time.duration) * spd(), delay: Number(time.delay) * spd() }).onfinish = () => {
    piece.remove();
    landed();
    pot.classList.add('bump');
    setTimeout(() => {
      pot.classList.remove('bump');
    }, 120);
  };
}

let DSND = 0;

export function dealSnd(kind: 'deal' | 'turn' = 'deal') {
  if (parts.practice.PTW) return;
  const n = Date.now();
  if (n - DSND < 70) return;
  DSND = n;
  sfx(kind);
}

/* how long the phone buzzes for, or buzzes and pauses in turn */
const BUZZ: Record<string, number | number[]> = {
  tap: 8,
  chip: 12,
  good: [15, 60, 25],
  bad: [40, 50, 40],
  win: [20, 40, 20, 40, 60],
  big: [30, 40, 30, 40, 30, 40, 90],
  lose: [60],
  coin: 6,
  hold: 30,
  bounce: 18,
  tick: 5,
  brush: 5,
  land: 35,
};

export function haptic(kind: string) {
  if (GSND[kind]) sfx(kind);
  if (SET.hap === 'off') return;
  const P = BUZZ[kind] || 10;
  try {
    if (navigator.vibrate?.(P)) return;
  } catch {
    /* no buzzer: the switch below may do it */
  }
  try {
    if (!HSW) {
      const l = document.createElement('label');
      l.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none';
      l.innerHTML = '<input type="checkbox" switch>';
      document.body.appendChild(l);
      HSW = l;
    }
    const buzzer = HSW;
    const n = Array.isArray(P) ? Math.ceil(P.length / 2) : 1;
    buzzer.click();
    for (let i = 1; i < n; i++) {
      setTimeout(() => {
        buzzer.click();
      }, i * 90);
    }
  } catch {
    /* no buzz */
  }
}

/* where a coin lands, in % of the table: near an edge, and away from the others */
function coinPos() {
  let best = { x: 0, y: 0 };
  let bd = -1;
  for (let i = 0; i < 14; i++) {
    const l = Math.random() < 0.5;
    const p = { x: l ? 4 + Math.random() * 10 : 86 + Math.random() * 10, y: 12 + Math.random() * 72 };
    const d = app.PCOINS.reduce((m, c) => Math.min(m, Math.hypot(c.x - p.x, (c.y - p.y) * 0.6)), 99);
    if (d > bd) {
      bd = d;
      best = p;
    }
    if (d > 14) break;
  }
  return best;
}

export const PIECES = [50, 25, 10, 5, 2, 1, 0.5, 0.25];

export function pieces(a: number) {
  a = Math.round(a * 4) / 4;
  const out: number[] = [];
  PIECES.forEach(v => {
    while (a >= v - 1e-9) {
      out.push(v);
      a = Math.round((a - v) * 4) / 4;
    }
  });
  return out;
}

export function pcls(a: number) {
  const v = PIECES.find(x => a >= x - 1e-9) || 0.25;
  if (v >= 5) return `nt n${v}`;
  return v < 1 ? `m${Math.round(v * 100)}` : `m${v}`;
}

export function pTxt(a: number) {
  return a < 1 ? `${Math.round(a * 100)}p` : gbp(a);
}

export function addCoin(a: number) {
  pieces(a).forEach((v, i) => {
    const p = coinPos();
    if (v >= 5) {
      p.x = Math.max(13, Math.min(87, p.x));
    }
    app.PCOINS.push({ id: `${Date.now()}${i}${Math.floor(Math.random() * 1e4)}`, a: v, x: p.x, y: p.y, nw: 1, ts: Date.now() });
  });
  ls('ct_coins', app.PCOINS);
  renderCoins();
}

/* the coins lying on the practice tables */
export const coins = new Screen();

export function coinsNow() {
  return app.PCOINS.map(c => ({ ...c }));
}

export function renderCoins() {
  coins.redraw();
  app.PCOINS.forEach(c => {
    c.nw = 0;
  });
}

export function takeCoin(id: string, el: Element) {
  let i = -1;
  app.PCOINS.forEach((c, j) => {
    if (c.id === id) i = j;
  });
  if (i < 0) return;
  const c = app.PCOINS.splice(i, 1)[0];
  ls('ct_coins', app.PCOINS);
  const r = el.getBoundingClientRect();
  const g = document.createElement('div');
  g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none`;
  document.body.appendChild(g);
  renderCoins();
  reward(c.a, '', g);
  setTimeout(() => {
    g.remove();
  }, 100);
}
export const APPV = '2.5.0';
export const BUILD = 1;

/* how the £2 chip looks in the equipped set with colour v, for its swatch */
export function c2Look(v: string) {
  const e = document.createElement('span');
  c2Put(v);
  e.className = 'chip c2';
  e.style.cssText = 'position:absolute;left:-99px';
  document.body.appendChild(e);
  const c = getComputedStyle(e);
  const b = `background:${c.backgroundColor} ${c.backgroundImage};border-color:${c.borderTopColor}`;
  e.remove();
  c2Put(parts.shell.c2Mine());
  return b;
}

/* £2 colours: flat, name, then the versions for Neon, Noir and the career sets */
export const C2S = [
  ['#7b4bb3', 'Purple'],
  ['#e0a019', 'Yellow', '#ffb000', '#ffe75e', '#a87312'],
  ['#e2701e', 'Orange', '#ff7a1f', '#ff8d3f', '#a8461a'],
  ['#1f9aa0', 'Teal', '#00c2a8', '#38d6d0', '#0f6e73'],
  ['#2f8a3c', 'Green', '#a6f01e', '#5fdc72', '#23703a'],
  ['#8a8f98', 'Grey', '#dfe3f5', '#e4e8ee', '#626977'],
];

export function c2Put(v: string) {
  const h = document.documentElement;
  const c = C2S.find(x => x[0] === v) || [];
  h.toggleAttribute('data-c2', v !== C2S[0][0]);
  [
    ['--chip2', v],
    ['--chip2t', v === '#e0a019' ? '#2a1c00' : '#fff'],
    ['--c2n', c[2]],
    ['--c2l', c[3]],
    ['--c2j', c[4]],
  ].forEach(p => {
    h.style.setProperty(p[0], p[1] || '');
  });
}

export function setSel(id: string, v: string) {
  const e = $(id);
  if (!e) return;
  e.value = v;
  if (e.onchange) e.onchange(new Event('change'));
  else e.dispatchEvent(new Event('change'));
  if (id === 's_hap' && v === 'on') {
    setTimeout(() => {
      haptic('good');
    }, 50);
  }
  if (id === 's_snd' && v !== 'off') {
    soundRenew();
    setTimeout(() => {
      sfx('land', true);
    }, 50);
  }
  parts.shell.renderSet();
}

/* the popup: one snippet from a Popups.svelte file, and what it is given */
export function xmod(what: Snippet<[any]>, given?: object) {
  const m = $('xmod');
  m.classList.remove('inv');
  popupShow(what, given);
  m.hidden = false;
}

const FMLEAD = /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+/u;

function fmMood(t: string) {
  t = t.slice(0, 240);
  if (/💀|😬|Almost|Not enough|Rough|lost|Reset/.test(t)) return 'sad';
  return /🎉|🎡|🎟|✨|🏅|passed|Jackpot|Coin rain|Golden/.test(t) ? 'wow' : 'happy';
}

/* beside the floor manager a title drops its leading emoji: his face says it instead */
export function popTitle(t: string) {
  return t.replace(FMLEAD, '');
}

export function popMood(t: string) {
  return fmMood(t);
}

export function tipMood(l: string, h: string) {
  if (/class="b"|⚠|✗|var\(--red\)/.test(h)) return 'sad';
  return /^(Result|Spin|Blackjack)/.test(l) && h.includes('class="g"') ? 'wow' : 'happy';
}

export function xclose() {
  $('xmod').hidden = true;
  const next = XQ.shift();
  if (next) setTimeout(next, 450);
}

/* popups waiting for the open one to close */
export const XQ: (() => void)[] = [];

export function xq(f: () => void) {
  if ($('xmod').hidden && !parts.shell.WEL) f();
  else XQ.push(f);
}

export function xauto(what: Snippet<[any]>, given?: object) {
  xq(() => {
    xmod(what, given);
  });
}

/* a prize for the pot. lab: what it is for. from: where the coins fly from */
export function reward(amt: number, lab: string, from?: Element | null) {
  if (amt > 0) amt = Math.max(0.25, Math.round(amt * 4) / 4);
  const w = $('wal');
  app.WALLET += amt;
  ls('ct_w', app.WALLET);
  parts.shell.rPot();
  function txt() {
    const r = w.getBoundingClientRect();
    const f = document.createElement('span');
    f.className = 'ftx';
    const what = lab ? `${lab} ` : '';
    f.textContent = `${what}+${pTxt(amt)}`;
    document.body.appendChild(f);
    f.style.top = `${r.bottom + 4}px`;
    f.style.left = `${Math.max(4, Math.min(innerWidth - f.offsetWidth - 4, r.left + r.width / 2 - f.offsetWidth / 2))}px`;
    if (f.animate) {
      f.animate(
        [
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none', offset: 0.2 },
          { opacity: 1, offset: 0.75 },
          { opacity: 0, transform: 'translateY(-8px)' },
        ],
        { duration: (lab ? 2200 : 1300) * spd(), easing: 'ease-out' },
      ).onfinish = () => {
        f.remove();
      };
    } else {
      setTimeout(() => {
        f.remove();
      }, 1200);
    }
  }
  if (motionOff() || !from || !w.animate) {
    sfx('coin');
    walDraw();
    if (SET.anim !== 'off') {
      txt();
    }
    return;
  }
  const PS = pieces(amt).slice(0, 8);
  const fr = from.getBoundingClientRect();
  const n = PS.length || 1;
  const x = fr.left + fr.width / 2;
  const y = fr.top + Math.min(40, fr.height / 2);
  let left = n;
  let rest = amt;
  FLY += amt;
  walDraw();
  for (let i = 0; i < n; i++) {
    const v = i === n - 1 ? rest : PS[i];
    rest -= v;
    flyToPot(
      `flyk ${pcls(PS[i] || amt)}`,
      x + (Math.random() - 0.5) * 60,
      y + (Math.random() - 0.5) * 20,
      50,
      [0.6, 1.15],
      { duration: 700, delay: i * 70, easing: 'cubic-bezier(.45,0,.7,1)', fill: 'both' },
      () => {
        walLand(v);
        haptic('coin');
        w.classList.add('win');
        if (--left === 0) {
          txt();
          setTimeout(() => {
            w.classList.remove('win');
          }, 350);
        }
      },
    );
  }
}

type TableRules = Parameters<typeof probs>[0];

/* the house edge at HOUSE_RULES, as edgeOf works it out (tests/events.mjs checks it). Most players never change the rules, and working it out made every opening wait */
const HOUSE_EDGE = 0.0055706;

export function houseEdge(R: TableRules) {
  const house = (Object.keys(HOUSE_RULES) as (keyof TableRules)[]).every(k => R[k] === HOUSE_RULES[k]);
  return house ? HOUSE_EDGE : edgeOf(R);
}

/* what a hand of c1 and c2 is worth against the dealer's u with perfect play, for each £1 bet */
function handWorth(R: TableRules, u: number, c1: number, c2: number) {
  const q = probs(R, [c1, c2]);
  let pb = 0; // the chance of a dealer's blackjack
  if (u === 1) pb = q[10];
  else if (u === 10) pb = q[1];
  if ((c1 === 1 && c2 === 10) || (c1 === 10 && c2 === 1)) return (1 - pb) * 1.5;
  const o = Engine(u, R, R.peek, [c1, c2]).options([c1, c2]);
  const b = o[bestAct(o)];
  return R.peek ? -pb + (1 - pb) * b : b;
}

// overall player return with perfect play (fraction of initial bet)
export function edgeOf(R: TableRules) {
  let tot = 0;
  for (let u = 1; u <= 10; u++) {
    for (let c1 = 1; c1 <= 10; c1++) {
      for (let c2 = 1; c2 <= c1; c2++) { // the same two cards the other way round are worth the same
        const pr = P0[u] * P0[c1] * P0[c2] * (c1 === c2 ? 1 : 2);
        tot += pr * handWorth(R, u, c1, c2);
      }
    }
  }
  return -tot;
}

/* an element of the page by its id. It is taken to be there: ask document.getElementById for one that may not be */
export let $ = (id: string) => document.getElementById(id) as HTMLElement;

/* a file that is only needed later, by its name. An iPhone never asks again for an import that failed, so the import waits until the file has arrived. The
   page's head names them all */
export async function fetched<T>(name: string, load: () => Promise<T>) {
  const named = document.head.innerHTML.matchAll(new RegExp(String.raw`assets/${name}-[\w-]+\.(?:js|css)`, 'g'));
  const files = new Set(Array.from(named, m => m[0]));
  try {
    await Promise.all([...files].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); })));
    return await load();
  } catch (e) {
    wentWrong(`${name} not loaded: ${e}`);
    throw e;
  }
}

/* what is saved under a ct_ key, or null. With v it saves that instead. What a save holds is up to the area that owns the key */
export function ls(k: string, v?: unknown): any {
  try {
    if (v === undefined) {
      const x = JSON.parse(localStorage.getItem(k) as string);
      if (x !== null && lsBad(k, x)) return null;
      return x;
    }
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    /* storage blocked or bad JSON: treat as unset */
    if (v !== undefined) {
      wentWrong(`${k} not saved: ${(e as Error).name}`);
      fire('unsaved');
    }
    return null;
  }
}

/* the saves that are lists, and those that are objects: one of the wrong kind counts as unset */
const LISTS = ' ct_bdg ct_coins ct_fmu ct_hist ct_m ct_pin ct_rh ct_shu ';
const OBJECTS =
  ' ct_arc ct_career ct_ck ct_day ct_dh ct_ev ct_gs ct_me ct_nav ct_path ct_pb ct_rpath ct_r ct_rq ct_rqt ct_rqw ct_rs ct_set ct_setc ct_shop ct_sr ct_wk ';

function lsBad(k: string, x: unknown) {
  if (LISTS.includes(` ${k} `)) return !Array.isArray(x);
  return OBJECTS.includes(` ${k} `) && (typeof x !== 'object' || Array.isArray(x));
}

export function rnd(n: number) {
  return crypto.getRandomValues(new Uint32Array(1))[0] % n;
}

export function rankOf(v: number) {
  if (v === 1) return 'A';
  return v === 10 ? ['10', 'J', 'Q', 'K'][rnd(4)] : String(v);
}

export function mk(r: string) {
  return { r, s: SU[rnd(4)] };
}

export function walFmt(a: number) {
  if (a < 1000) return gbp(a);
  if (a < 1e6) return `£${Math.floor(a).toLocaleString('en-GB')}`;
  return `£${(Math.floor(a / 1e4) / 100).toFixed(2)}m`;
}

/* 1 hand, 2 hands */
export function counted(n: number, what: string) {
  return `${n} ${what}${n > 1 ? 's' : ''}`;
}

export function gbp(x: number) {
  const s = x < 0 ? '-' : '';
  const p = (Math.abs(x) % 1 ? Math.abs(x).toFixed(2) : Math.abs(x).toFixed(0)).split('.');
  p[0] = Number(p[0]).toLocaleString('en-GB');
  return `${s}£${p.join('.')}`;
}

export function sgn(x: number) {
  let sign = '';
  if (x > 0) sign = '+';
  else if (x < 0) sign = '-';
  return `${sign}£${Math.abs(x).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function upName(u: number) {
  return u === 1 ? 'Ace' : String(u);
}

export const NAME: Record<string, string> = { H: 'Hit', S: 'Stand', D: 'Double', P: 'Split' };
export const VERB: Record<string, string> = { H: 'Hits', S: 'Stands', D: 'Doubles', P: 'Splits' };

// ---------- settings & state
const DEF = {
  level: 'coach',
  detail: 'why',
  bots: ['pro', 'bad', '', ''],
  coach: 'warn',
  explain: 'all',
  tiph: '10',
  text: 'normal',
  ride: 'ride',
  anim: 'on',
  partage: true,
  xcol: 'on',
  swipe: 'on',
  snd: 'on',
  mus: 'on',
  xmas: 'on',
};

export const SET = { ...DEF, ...ls('ct_set') };

/* the table's four seats by number: a kind of player (BOTT), or '' for an empty one. From left to right they are 3, 1, 2, 4 (SEATS in rules.js), so the first
   two players sit in the middle.
   Before v2.1.6 the first nbots of the list played: having that number marks an old save. You always act first, so the old choice of seat goes */
if (SET.nbots !== undefined || SET.seat !== undefined) {
  if (SET.nbots !== undefined) {
    SET.bots = [0, 1, 2, 3].map(i => (i < SET.nbots ? SET.bots[i] || 'avg' : ''));
  }
  delete SET.nbots;
  delete SET.seat;
  ls('ct_set', SET);
}

app.RULES = { ...HOUSE_RULES, csm: true, ...ls('ct_r') };

app.WALLET = ls('ct_w');
if (typeof app.WALLET !== 'number') app.WALLET = 200;

export function saveW() {
  ls('ct_w', app.WALLET);
  const w = $('wal');
  walDraw();
  w.classList.add('bump');
  setTimeout(() => {
    w.classList.remove('bump');
  }, 200);
  parts.shell.rPot();
}

/* how things move. Every movement asks here, so Settings and the iPhone's Reduce Motion count everywhere. The pauses of a hand (wait) aren't movement: they
   only go with the setting */
export function motionOff() {
  return SET.anim === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches;
}

export function isFast() {
  return SET.anim === 'fast';
}

export function spd() {
  return isFast() ? 0.5 : 1;
}

/* how long a movement takes, 0 for none */
export function pace(time: number) {
  return motionOff() ? 0 : time * spd();
}

export function applyAnim() {
  document.body.classList.toggle('noanim', SET.anim === 'off');
  document.body.classList.toggle('bigtext', SET.text === 'large');
  document.documentElement.style.setProperty('--spd', spd());
}

export function saveSet() {
  ls('ct_set', parts.shell.frOn() ? app.Friends.own() : SET);
  applyAnim();
}

// ---------- timing (skippable)
export let WAITR: (() => void) | null = null; // ends the pause that is on

export function wait(ms: number) {
  if (SET.anim === 'off' || app.SKIP) {
    return new Promise<void>(r => {
      setTimeout(r, 0);
    });
  }
  return new Promise<void>(r => {
    const t = setTimeout(() => {
      WAITR = null;
      r();
    }, ms * spd());
    WAITR = () => {
      clearTimeout(t);
      WAITR = null;
      r();
    };
  });
}

export function input() {
  app.SKIP = false;
  document.body.classList.remove('skipping');
  return new Promise<void>(r => {
    app.PEND = r;
  });
}

export function give(v?: unknown) {
  if (app.PEND) {
    const r = app.PEND;
    app.PEND = null;
    r(v);
  }
}

/* gives every button under root an iPhone switch to tap, now and later. buttons: how to find them */
const watched: [HTMLElement, string][] = [];

export function hapWatch(root: HTMLElement, buttons: string) {
  watched.push([root, buttons]);
  hapScan(root, buttons);
  const seen = (change: MutationRecord) => {
    const nodes = change.type === 'attributes' ? [change.target] : [...change.addedNodes];
    nodes.forEach(node => {
      if (node instanceof HTMLElement) hapScan(node, buttons);
    });
  };
  new MutationObserver(changes => {
    changes.forEach(seen);
  }).observe(root, { childList: true, subtree: true, attributeFilter: ['data-k', 'data-x', 'data-a'] });
}
function hapScan(root: HTMLElement, buttons: string) {
  if (SET.hap === 'off') return;
  if (root.matches(buttons)) hapAdd(root);
  root.querySelectorAll(buttons).forEach(hapAdd);
}
function hapAdd(button: Element) {
  if (button.__hp || !(button instanceof HTMLElement) || ['SELECT', 'INPUT'].includes(button.tagName)) return;
  button.__hp = 1;
  if (getComputedStyle(button).position === 'static') button.style.position = 'relative';
  const label = document.createElement('label');
  label.className = 'hpl';
  label.setAttribute('aria-hidden', 'true');
  label.innerHTML = '<input class="hpi" type="checkbox" switch tabindex="-1">';
  /* its own click follows the button's, and nobody else should hear the same tap twice */
  label.firstElementChild?.addEventListener('click', e => { e.stopPropagation(); });
  button.appendChild(label);
}
function hapRemove(label: Element) {
  if (label.parentNode) label.parentNode.__hp = 0;
  label.remove();
}
/* the Haptics setting changed */
export function hapSync() {
  if (SET.hap === 'off') {
    watched.forEach(([root]) => { root.querySelectorAll('.hpl').forEach(hapRemove); });
    return;
  }
  watched.forEach(([root, buttons]) => { hapScan(root, buttons); });
  hapAdd($('wov'));
}

/* what this area listens for, once the page is there */
export function init() {
  const v = document.getElementById('walv');
  if (v) {
    new MutationObserver(walFit).observe(v, { childList: true, characterData: true, subtree: true });
    walFit();
  }
  hapWatch(document.body, '[data-k],[data-x]');
  hapSync();
}
