/* The header, the bottom bar, swiping between pages, the pull-down cards, and what every button does. */
import {
  $,
  addSwipe,
  app,
  chipThatFits,
  csSlide,
  curPanel,
  fbOn,
  fire,
  follow,
  gbp,
  give,
  haptic,
  HSW,
  isFast,
  ls,
  motionOff,
  NO_MONEY,
  parts,
  reward,
  saveSet,
  saveW,
  Screen,
  SET,
  setSel,
  sfx,
  sideBetsClear,
  snapBack,
  spd,
  swapAnim,
  takeCoin,
  WAITR,
  xclose,
} from '@casino/state';
import { probeTap } from './probe.svelte.ts';
import { PBACK, SFLIP, frOn, meName, pxHome, pxLoad, pxOut, renderSet, setAsk, setFace, setFlip, setJump, setSpy, syncUI } from './settings.ts';
import { WEL, welAid, welEnd, welStep } from './welcome.ts';

import {
  FXSK,
  chipFlip,
  envOpen,
  MSLAB,
  RAIN,
  SLM,
  dwSpin,
  evPrac,
  evTab,
  evToast,
  fxHold,
  lvlSet,
  noMoney,
  scratchOpen,
  slPull,
  streakRepair,
  wheelSpin,
} from './events.ts';
import { DAY, WARM, creditDay, dayUI, pushOff, pushOn, saveDay, warmAsk, warmDone, warmStart } from './daily.ts';
import { pcDraw, pinGet, pinSet } from './player-card.ts';
import { csRender, drawChart } from './strategy-card.ts';
import { arcadeOpen, bootRest } from './start.ts';

export function dh() {
  if (!app.DH) app.DH = ls('ct_dh') || {};
  const td = parts.practice.today();
  const e = app.DH[td] || (app.DH[td] = { bn: 0, bc: 0, bx: 0, qn: 0, qc: 0, sp: 0, sx: 0 });
  const ks = Object.keys(app.DH)
    .map(Number)
    .sort((a, b) => a - b);
  while (ks.length > 30) {
    delete app.DH[ks.shift() as number];
  }
  return e;
}

export function dhSave() {
  ls('ct_dh', app.DH);
}

// ---------- navigation & clicks
export const NAV = { g: 'bj', v: 'play', ...ls('ct_nav') };

/* ---- chip bar: one position P (0 Play, 1 Practice, 2 History, fractions while moving) draws everything ---- */
const PGS = ['play', 'prac', 'hist'];
export let CP = 0;
let CRAF = 0;
let CW = 0;

const CCOL = [
  [168, 35, 44],
  [36, 86, 184],
  [31, 122, 70],
];

/* red Play, blue Practice, green History */
export function chipCol(p: number) {
  p = Math.max(0, Math.min(2, p));
  const i = Math.min(1, Math.floor(p));
  const f = p - i;
  return `rgb(${CCOL[i].map((c, n) => Math.round(c + (CCOL[i + 1][n] - c) * f)).join()})`;
}

function navBtn(i: number) {
  return $(`v_${PGS[i]}`);
}

/* the bar's first picture follows the game */
export const bar = new Screen();

function navIcons() {
  bar.redraw();
  chipDraw(CP);
}

function chipDraw(p: number) {
  CP = p;
  const R = p % 1 ? Number : Math.round; /* whole pixels at rest keep the text sharp */
  const w = CW || (CW = ($('cbar').parentNode as HTMLElement).clientWidth);
  const u = w / 3.5;
  const ic = $('cchip').querySelectorAll('svg');
  const nm = $('cbar').querySelectorAll('b');
  let x = 0;
  const r = $('cchip').offsetWidth / 2 || 21;
  for (let i = 0; i < 3; i++) {
    const t = Math.max(0, 1 - Math.abs(i - p));
    const bw = u * (1 + 0.5 * t);
    const b = navBtn(i);
    b.style.width = `${Math.round(u)}px`;
    b.style.transform = `translateX(${R(x + bw / 2 - u / 2)}px)`;
    b.style.opacity = String(Math.max(0, 1 - 1.7 * t));
    x += bw;
    ic[i].style.opacity = nm[i].style.opacity = String(Math.max(0, 2 * t - 1));
  }
  $('cbar').style.width = `${Math.round(1.5 * u)}px`;
  $('cbar').style.transform = `translateX(${R(p * u)}px)`;
  $('cchip').style.backgroundColor = chipCol(p);
  $('cedge').style.transform = `rotate(${(p * u) / r}rad)`;
}

function chipTo(i: number, v?: number) {
  cancelAnimationFrame(CRAF);
  if (motionOff()) {
    chipDraw(i);
    return;
  }
  let x = CP;
  let vel = v || 0;
  const k = isFast() ? 520 : 260;
  const c = 2 * Math.sqrt(k) * 0.78;
  let last = performance.now();
  if (Math.abs(x - i) < 0.001 && !vel) {
    chipDraw(i);
    return;
  }
  (function step(n) {
    const dt = Math.min(0.032, Math.max(0, (n - last) / 1000));
    last = n;
    for (let q = 0; q < 4; q++) {
      vel += ((-k * (x - i) - c * vel) * dt) / 4;
      x += (vel * dt) / 4;
    }
    if (Math.abs(x - i) < 0.002 && Math.abs(vel) < 0.02) {
      chipDraw(i);
      return;
    }
    chipDraw(x);
    CRAF = requestAnimationFrame(step);
  })(last);
}

function pgIdx() {
  return Math.max(0, PGS.indexOf(NAV.v));
}

export function pgEl() {
  return NAV.v === 'hist' ? $('histin') : curPanel();
}

export let PGT = -1;

export function pgGo(j: number, v?: number) {
  parts.shop.shShut();
  const i = pgIdx();
  chipTo(j, v);
  if (PGT >= 0) {
    PGT = j;
    return;
  }
  if (j === i) {
    snapBack(pgEl());
    return;
  }
  PGT = j;
  swapAnim(pgEl, j > i ? 1 : -1, () => {
    NAV.v = PGS[PGT];
    PGT = -1;
    show();
  });
}

/* a sideways swipe changes page anywhere between the header and the bar, except where a thumb is busy: the roulette board, the answer buttons and card, and Hit
   or Stand in a live hand */
function pgFree(e: PointerEvent) {
  if (app.RSPIN || WEL || PGT >= 0 || (e.target as Element).closest('#hsec,.hscard,#s_bd .acts,#qopts,#fbw,#qfbw,select')) return false;
  return !(NAV.g === 'bj' && NAV.v === 'play' && !['bet', 'done', 'broke'].includes(parts.blackjack.G.phase) && (e.target as Element).closest('#ctl'));
}

function histTab(on: boolean) {
  if (!on) {
    $('hist').hidden = true;
    return;
  }
  parts.history.histOpen();
  histFit();
}

function histFit() {
  const h = $('hist');
  const z = +getComputedStyle(h).zoom || 1;
  const n = (document.querySelector('.nav') as HTMLElement).getBoundingClientRect();
  h.style.top = `${(document.querySelector('.top') as HTMLElement).getBoundingClientRect().bottom / z}px`;
  h.style.bottom = `${(parts.roulette.LZ.matches ? 0 : innerHeight - n.top) / z}px`;
  parts.history.hTurn();
}

export function gameGo(g: string) {
  parts.shop.shShut();
  if (!(frOn() && app.Friends.game(g))) {
    NAV.g = g;
  }
  show();
}
/* what a tap on a button feels like, and a switch or the bar ticks as it does under a finger */
function tapKind(button: HTMLElement) {
  const { k, v } = button.dataset;
  if (k === 'game' && v !== NAV.g) return 'tick';
  if (k === 'view' && v !== NAV.v) return 'tick';
  if (button.closest('.cs,#hsec') && !button.classList.contains('on')) return 'tick';
  return /^(spot|behind|bchip|rb|rch)$/.test(k as string) ? 'chip' : 'tap';
}

/* the gold half of the game switch: 0 blackjack, 1 roulette, fractions while a finger drags it. Says if it has reached the other game */
export function segDraw(p: number, drag?: boolean) {
  const s = document.querySelector('.seg') as HTMLElement;
  const was = $('g_rl').getAttribute('aria-pressed') === 'true';
  s.style.setProperty('--gp', p);
  s.classList.toggle('drag', !!drag);
  $('g_bj').setAttribute('aria-pressed', p <= 0.5);
  $('g_rl').setAttribute('aria-pressed', p > 0.5);
  return was !== p > 0.5;
}

/* swipe the page: the page follows the finger and the chip rolls with it */
export function pageSwipe(el: HTMLElement) {
  let t0 = 0;
  addSwipe(el, {
    axis: 'x',
    slop: 22,
    ok(e) {
      t0 = e.timeStamp;
      return pgFree(e) && e.clientX > 22 && e.clientX < innerWidth - 22;
    },
    move(d) {
      const i = pgIdx();
      const j = i + (d < 0 ? 1 : -1);
      const can = j >= 0 && j < 3;
      follow(pgEl(), d, can);
      cancelAnimationFrame(CRAF);
      chipDraw(i - Math.max(-1, Math.min(1, d / Math.min(innerWidth, 600))) * (can ? 1 : 0.12));
    },
    end(d, e) {
      const i = pgIdx();
      const j = i + (d < 0 ? 1 : -1);
      const fast = Math.abs(d) > 28 && Math.abs(d) / Math.max(1, e.timeStamp - t0) > 0.45;
      if ((Math.abs(d) < 70 && !fast) || j < 0 || j > 2) {
        snapBack(pgEl());
        chipTo(i);
        return;
      }
      haptic('tick');
      pgGo(j);
    },
  });
}

/* where a card hangs from its small copy in the header. w, h: the small one's size. r, b: its right and bottom edge. a: how far it is tilted. z: the page's zoom.
   W, R, B: the big one's width and edges. s: how much it is scaled */
interface Hang {
  w: number;
  h: number;
  r: number;
  b: number;
  z: number;
  a: number;
  W: number;
  R: number;
  B: number;
  s: number;
}
/* one of the two cards. y: 1 put away, 0 down, fractions on the way. at: when it last opened. f: the small copy that fades as it grows */
interface Card {
  y: number;
  raf: number;
  at: number;
  g?: Hang;
  f?: HTMLElement | null;
  draw: (y: number, tilt?: number) => void;
  to: (y: number) => void;
  open: () => void;
}
/* the finger that has hold of one. o: it began on the small card. x, y: where. ly: how low it is now. t: when. mv: it has moved. a: the card's y then */
interface Held {
  id: number;
  o: boolean;
  x: number;
  y: number;
  ly: number;
  t: number;
  mv: boolean;
  a: number;
}

/* ---- the two cards: tap one, or pull it down; swipe up, tap outside or Escape puts it back ---- */
function hangCard(btn: HTMLElement, sheet: HTMLElement, fill: () => void, grab: (e: PointerEvent) => boolean) {
  const c = { y: 1, raf: 0, at: 0 } as Card;
  let m: Held | null = null;
  /* in landscape it hangs at the side as well, so pulling it to the left opens it too */
  function pull(x: number, y: number, m: Held) {
    const d = y - m.y;
    return m.o && parts.roulette.LZ.matches && d > -8 ? Math.max(d, m.x - x) : d;
  }
  /* one card: it leaves the chip at its small size, its bottom edge stays with the finger, and it grows on the way down */
  function box(): Hang {
    const z = +getComputedStyle(document.documentElement).getPropertyValue('--z') || 1;
    const q = btn.getBoundingClientRect();
    const m = new DOMMatrix(getComputedStyle(btn).transform);
    const w = btn.offsetWidth;
    const h = btn.offsetHeight;
    const k = sheet.style.transform;
    sheet.style.transform = 'none';
    const o = sheet.getBoundingClientRect();
    sheet.style.transform = k;
    return {
      w,
      h,
      r: q.left + (q.width + w * z) / 2,
      b: q.top + (q.height + h * z) / 2,
      z,
      a: (Math.atan2(m.b, m.a) * 180) / Math.PI,
      W: o.width,
      R: o.right,
      B: o.bottom,
      s: o.width / sheet.offsetWidth,
    };
  }
  c.draw = (y, w) => {
    const s = sheet.style;
    const p = 1 - y;
    const d = $('cdim');
    if (y < 1 && (!c.g || c.y >= 1 || c.y <= 0)) {
      c.g = box();
    }
    const g = c.g as Hang; // a card that was never down has none, and nothing below asks for it
    c.y = y;
    s.visibility = y >= 1 ? 'hidden' : 'visible';
    d.style.opacity = String(0.6 * Math.max(0, Math.min(1, p)));
    d.style.pointerEvents = y < 0.5 ? 'auto' : 'none';
    btn.style.opacity = y < 1 ? '0' : '1';
    holdLift();
    /* its right and bottom edge, its width and its tilt now */
    let R = 0;
    let B = 0;
    let W = 0;
    let a = 0;
    if (y >= 1 || y === 0) {
      s.transform = s.borderRadius = '';
      if (!app.PSWP && !SFLIP) {
        s.transformOrigin = '';
      }
    } else {
      const e = Math.sin((Math.min(1, p) * Math.PI) / 2);
      W = g.w * g.z + (g.W - g.w * g.z) * e;
      R = g.r + (g.R - g.r) * e;
      B = g.b + (g.B - g.b) * p;
      a = g.a * Math.max(0, 1 - p * 1.15) + (w || 0) * 0.5;
      const k = W / g.W;
      const q = (8 + 11 * e) / k / g.s;
      s.transformOrigin = '100% 100%';
      s.transform = `translate(${(R - g.R) / g.s}px,${(B - g.B) / g.s}px) rotate(${a}deg) scale(${k})`;
      s.borderRadius = `0 0 ${q}px ${q}px`;
    }
    let f = c.f;
    const o = 1 - (p - 0.05) / 0.1;
    if (y >= 1 || o <= 0) {
      if (f) {
        f.remove();
        c.f = null;
      }
      return;
    }
    if (!f) {
      f = btn.cloneNode(true) as HTMLElement;
      c.f = f;
      f.className = `${btn.id}f hface`;
      f.setAttribute('aria-hidden', 'true');
      f.tabIndex = -1;
      [f, ...f.querySelectorAll<HTMLElement>('[id]')].forEach(x => {
        x.removeAttribute('id');
        delete x.dataset.k;
      });
      f.style.width = `${g.w}px`;
      f.style.height = `${g.h}px`;
      $('hang').appendChild(f);
    }
    f.style.left = `${R - g.w}px`;
    f.style.top = `${B - g.h}px`;
    f.style.transform = `rotate(${a}deg) scale(${W / g.w})`;
    f.style.opacity = String(Math.min(1, o));
  };
  c.to = t => {
    cancelAnimationFrame(c.raf);
    sheet.toggleAttribute('inert', !!t);
    if (motionOff()) {
      c.draw(t);
      return;
    }
    const a = c.y;
    const s = performance.now();
    const d = (t ? 220 : 420) * spd();
    (function f(n) {
      const k = Math.max(0, Math.min(1, (n - s) / d));
      const e = 1 - Math.pow(1 - k, 3);
      c.draw(a + (t - a) * e, t ? 0 : -2.4 * Math.sin(Math.PI * k) * k * Math.min(1, a * 2));
      if (k < 1) {
        c.raf = requestAnimationFrame(f);
      }
    })(s);
  };
  c.open = () => {
    CARDS.forEach(o => {
      if (o !== c && o.y < 1) {
        o.to(1);
      }
    });
    c.at = Date.now();
    fill();
    c.to(0);
  };
  function reach() {
    const g = c.g && c.y > 0 && c.y < 1 ? c.g : box();
    return Math.max(120, g.B - g.b);
  }
  function start(o: boolean) {
    return (e: PointerEvent) => {
      if (e.isPrimary === false || (e.pointerType === 'mouse' && e.button) || (!o && !grab(e))) return;
      m = { id: e.pointerId, o, y: e.clientY, x: e.clientX, ly: e.clientY, t: e.timeStamp, mv: false, a: o ? 1 : 0 };
      cancelAnimationFrame(c.raf);
    };
  }
  btn.addEventListener('pointerdown', start(true));
  $('hold').addEventListener('pointerdown', e => {
    if (e.clientX > $('scard').getBoundingClientRect().left === (btn.id === 'scard')) {
      start(true)(e);
    }
  });
  sheet.addEventListener('pointerdown', start(false));
  addEventListener('pointermove', e => {
    if (e.pointerId !== m?.id) return;
    m.ly = e.clientY;
    const d = pull(e.clientX, e.clientY, m);
    if (!m.mv) {
      if (document.querySelector('.cs.drag') || app.PSWP || Math.abs(d) < 8 || Math.abs(e.clientX - m.x) > Math.abs(d) + 1) return;
      m.mv = true;
      if (m.o) {
        fill();
      }
    }
    const y = m.a - d / reach();
    c.draw(y < 0 ? y * 0.12 : Math.min(1, y));
  });
  function up(e: PointerEvent) {
    if (e.pointerId !== m?.id) return;
    const q = m;
    m = null;
    if (!q.mv) {
      if (q.o && e.type !== 'pointercancel' && Math.abs(e.clientX - q.x) < 12) {
        c.open();
      } else if (!q.o) {
        c.to(0);
      }
      return;
    }
    app.SWIPED = Date.now();
    const ok = e.type === 'pointerup';
    const d = ok ? pull(e.clientX, e.clientY, q) : q.ly - q.y;
    const f = ok && Math.abs(d) / Math.max(1, e.timeStamp - q.t) > 0.4;
    const far = q.o ? d : -d;
    const goes = far > 90 || (f && far > 20);
    c.to(goes === q.o ? 0 : 1);
  }
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  btn.addEventListener('click', () => {
    if (Date.now() - c.at > 700) {
      c.open();
    }
  }); /* keyboard and VoiceOver: a finger has already opened it */
  c.draw(1);
  sheet.inert = true;
  CARDS.push(c);
  return c;
}

export const CARDS: Card[] = [];
let HCHIP: HTMLElement | null = null;
let HCUP = 0; // how far the copy goes up

/* the chip lifts out of the way of whichever card is lowest, and comes back with it. It is a copy, because the real one sits under the cards */
function holdLift() {
  const p = 1 - Math.min(1, ...CARDS.map(c => c.y));
  const h = $('hold');
  if (p <= 0 || p > 0.55) {
    if (HCHIP) {
      HCHIP.remove();
      HCHIP = null;
    }
    h.style.visibility = p > 0 ? 'hidden' : '';
    return;
  }
  if (!HCHIP) {
    const o = h.getBoundingClientRect();
    HCHIP = h.cloneNode(true) as HTMLElement;
    HCHIP.removeAttribute('id');
    HCHIP.setAttribute('class', 'hchip');
    HCHIP.style.cssText = `left:${o.left}px;top:${o.top}px;width:${o.width}px;height:${o.height}px`;
    $('hang').appendChild(HCHIP);
    HCUP = o.bottom + 16;
    h.style.visibility = 'hidden';
  }
  HCHIP.style.transform = `translateY(${(-HCUP * p) / 0.55}px)`;
}

export function cardsShut() {
  CARDS.forEach(c => {
    if (c.y < 1) {
      c.to(1);
    }
  });
}

export let CSC: Card;
/* player card: the frame you equip in the Shop is the colour of the card */
export let PSC: Card;

export function shTitle() {
  const t = parts.shop.SHOPI.title.it.find(x => x[0] === parts.shop.SHOP.eq.title);
  return t ? t[1] : 'Rookie';
}

export const club = new Screen();

export function clubName() {
  club.redraw();
}

export function rPot() {
  const sp = $('rspin');
  if (!sp || !app.RB) return;
  const low = !app.RSPIN && !parts.roulette.rTotal() && app.WALLET < 2;
  if ((sp.dataset.k === 'earn') !== low) {
    parts.roulette.renderR();
  }
}

function bjPot() {
  if (parts.blackjack.G.phase === 'broke' && app.WALLET >= 10) {
    parts.blackjack.G.phase = 'bet';
    parts.blackjack.G.bet = 0;
    parts.blackjack.previewSeats();
    parts.blackjack.render();
    return;
  }
  if ((parts.blackjack.G.phase === 'bet' || parts.blackjack.G.phase === 'done') && app.WALLET < 10) {
    parts.blackjack.G.phase = 'broke';
    parts.blackjack.G.bet = 0;
    sideBetsClear();
    app.BSTK = [];
    parts.blackjack.previewSeats();
    parts.blackjack.render();
  }
}

function showPre() {
  if (frOn() && NAV.v === 'play') {
    NAV.g = app.Friends.at;
  }
  if (app.RSPIN && (NAV.g !== 'rl' || NAV.v !== 'play')) {
    NAV.g = 'rl';
    NAV.v = 'play';
  }
}

export function show() {
  parts.blackjack.offClear();
  parts.practice.pracUI();
  setTimeout(() => {
    parts.blackjack.fitBars();
    parts.blackjack.fitMine();
  }, 0);
  showPre();
  if (!PGS.includes(NAV.v)) {
    NAV.v = 'play';
  }
  evTab();
  const ids: Record<string, Record<string, string>> = { bj: { play: 's_bp', prac: 's_bd' }, rl: { play: 's_rp', prac: 's_rq' } };
  const id = ids[NAV.g][NAV.v];
  document.querySelectorAll('section.panel').forEach(s => {
    s.hidden = s.id !== id;
  });
  parts.blackjack.tipClose();
  if (id !== 's_rp') {
    $('rmsg').hidden = true;
  }
  if (id === 's_rp') {
    parts.roulette.rbSync();
    parts.roulette.renderR();
    rPot();
  }
  if (id === 's_bp') {
    bjPot();
    parts.blackjack.renderCoach();
  } else {
    $('bdrop').hidden = true;
  }
  segDraw(NAV.g === 'rl' ? 1 : 0);
  PGS.forEach(v => {
    $(`v_${v}`).setAttribute('aria-selected', NAV.v === v);
  });
  if (id === 's_rq' && !parts.practice.Q && app.PTLAST === 'rlprac') parts.practice.newQ();
  const pk = NAV.g + NAV.v;
  if (NAV.v === 'prac' && app.PTLAST !== pk) {
    parts.practice.ptGate();
  }
  app.PTLAST = pk;
  ls('ct_nav', NAV);
  window.scrollTo(0, 0);
  histTab(NAV.v === 'hist');
  navIcons();
  if (Math.abs(CP - pgIdx()) > 0.001) {
    chipTo(pgIdx());
  }
  fire('shown');
}

/* what this area listens for, once the page is there */
export function init() {
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (
      (t && ((t.tagName === 'INPUT' && !t.classList.contains('hpi')) || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    ) {
      return;
    }
    /* career mode covers the page and has its own buttons */
    if ($('career') && !$('career').hidden) return;
    if (app.Arcade?.keys(e)) return;
    const k = e.key;
    const K = k.toUpperCase();
    function cl(sel: string) {
      const b = document.querySelector<HTMLButtonElement>(sel);
      if (b && !b.disabled && b.offsetParent !== null && !(parts.practice.PTW && NAV.v === 'prac')) {
        b.click();
        e.preventDefault();
        return true;
      }
      return false;
    }
    if (k === 'Escape') {
      const shut = ['xmod', 'seatpop', 'hround', 'shop'].some(id => {
        const m = $(id);
        if (m && !m.hidden) {
          if (id === 'xmod') {
            const xc = document.querySelector('#xmod [data-k=xclose]');
            if (xc) {
              xc.click();
            }
            return true;
          }
          if (id === 'shop') {
            parts.shop.shShut();
            return true;
          }
          m.hidden = true;
          return true;
        }
      });
      if (!shut) {
        if (PSC.y < 1 && PBACK) {
          setFlip(false);
        } else {
          cardsShut();
        }
      }
      return;
    }
    if (!$('xmod').hidden) {
      /* a button that has the focus is the one pressed */
      if (t?.closest?.('#xmod :is(button,[role=button])')) return;
      if (k === 'Enter' || k === ' ') cl('#xmod .btn.pri');
      return;
    }
    const v = NAV.v;
    const g = NAV.g;
    if (g === 'bj' && v === 'play') {
      if ('HSDP'.includes(K) && K.length === 1) {
        cl(`#s_bp [data-k=in][data-v=${K}]`);
        return;
      }
      if (k === 'Enter' || k === ' ') {
        cl('#s_bp [data-k=deal]');
        return;
      }
    }
    if (g === 'bj' && v === 'prac') {
      if ('HSDP'.includes(K) && K.length === 1) {
        cl(`#s_bd [data-k=dr][data-v=${K}]`);
        return;
      }
      if (k === 'Enter' || k === ' ') {
        cl('#drnx');
        return;
      }
    }
    if (g === 'rl' && v === 'play') {
      if (k === 'Enter' || k === ' ') {
        cl('[data-k=rspin]');
        return;
      }
    }
    if (g === 'rl' && v === 'prac') {
      const asked = parts.practice.Q;
      const open = asked && !asked.done;
      if (open && asked.kp) {
        if (/^\d$/.test(k)) {
          cl(`[data-k=qkey][data-v="${k}"]`);
          return;
        }
        if (k === 'Backspace') {
          cl('[data-k=qkey][data-v="⌫"]');
          return;
        }
        if (k === 'Enter') {
          cl('[data-k=qkey][data-v=OK]');
          return;
        }
      }
      if (/^[1-4]$/.test(k) && open) {
        cl(`#qopts [data-k=qa]:nth-child(${k})`);
        return;
      }
      if (k === 'Enter' || k === ' ') {
        cl('#qnx');
        return;
      }
    }
  });
  /* drag the chip along the bar: always on, it is a slider */
  {
    const n = document.querySelector('.nav') as HTMLElement;
    let on: number | null = null;
    let mv = false;
    let sx = 0;
    let p0 = 0;
    let lx = 0;
    let lt = 0;
    let v = 0;
    function u() {
      return ($('cbar').parentNode as HTMLElement).getBoundingClientRect().width / 3.5;
    }
    n.addEventListener('pointerdown', e => {
      if (e.isPrimary === false || app.RSPIN) return;
      on = e.pointerId;
      mv = false;
      sx = lx = e.clientX;
      lt = e.timeStamp;
      v = 0;
      p0 = CP;
    });
    addEventListener('pointermove', e => {
      if (on === null || e.pointerId !== on) return;
      let dx = e.clientX - sx;
      if (!mv) {
        if (Math.abs(dx) < 7) return;
        mv = true;
        cancelAnimationFrame(CRAF);
        p0 = CP;
        sx = e.clientX;
        dx = 0;
        try {
          n.setPointerCapture(e.pointerId);
        } catch {
          /* that finger is already off the glass */
        }
      }
      let p = p0 + dx / u();
      const o = Math.round(CP);
      if (p < 0) {
        p *= 0.2;
      }
      if (p > 2) {
        p = 2 + (p - 2) * 0.2;
      }
      if (e.timeStamp > lt) {
        v = 0.6 * v + (0.4 * (e.clientX - lx)) / u() / ((e.timeStamp - lt) / 1000);
      }
      lx = e.clientX;
      lt = e.timeStamp;
      chipDraw(p);
      if (Math.round(p) !== o) {
        haptic('tick');
      }
    });
    function up(e: PointerEvent) {
      if (on === null || e.pointerId !== on) return;
      on = null;
      if (!mv) return;
      app.SWIPED = Date.now();
      if (e.timeStamp - lt > 80) {
        v = 0;
      }
      const i = pgIdx();
      let j = Math.max(0, Math.min(2, Math.round(CP)));
      if (j === i && Math.abs(v) > 1.2) {
        j = Math.max(0, Math.min(2, i + (v > 0 ? 1 : -1)));
      } /* a flick counts, but never skips a page */
      if (j !== Math.round(CP)) {
        haptic('tick');
      }
      pgGo(j, v);
    }
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }
  addEventListener('resize', () => {
    CW = 0;
    setTimeout(() => {
      CW = 0;
      chipDraw(pgIdx());
      if (NAV.v === 'hist') {
        histFit();
      }
      if (!$('shop').hidden) {
        parts.shop.shAll();
      }
    }, 60);
  });
  /* iPhone reports its safe areas a moment after a cold start, with no resize event: the header grows, so History has to move down with it */
  if (window.ResizeObserver) {
    (function () {
      const o = new ResizeObserver(() => {
        if (NAV.v === 'hist') {
          histFit();
        }
      });
      ['.top', '.nav'].forEach(q => {
        o.observe(document.querySelector(q) as Element, { box: 'border-box' });
      });
    })();
  }
  /* the page never slides about: iPhone bounces all of it, the top bar too, when a drag starts where nothing can scroll. A list that does scroll keeps its own
     drags; one in a sheet or a card never hands them to the page behind. A long sheet scrolls back to its top first; from there a drag down moves the sheet
     itself */
  (function () {
    let on = false;
    let sx = false;
    let top = false;
    let x = 0;
    let y = 0;
    document.addEventListener(
      'touchstart',
      e => {
        const a = e.composedPath() as any[];
        let i, q, c;
        on = e.touches.length === 1;
        sx = top = false;
        x = e.touches[0].clientX;
        y = e.touches[0].clientY;
        for (i = 0; on && i < a.length; i++) {
          q = a[i];
          if (q.nodeType !== 1) continue;
          if (q.matches('input,select') || (q === document.documentElement && q.scrollHeight > innerHeight + 2)) {
            on = false;
            break;
          }
          c = getComputedStyle(q);
          if (/auto|scroll/.test(c.overflowY) && q.scrollHeight > q.clientHeight + 1) {
            if (q.matches('.sheet>.sh,#sheet>div') && q.scrollTop <= 0) {
              top = true;
            } else {
              on = false;
            }
          } else if (/auto|scroll/.test(c.overflowX) && q.scrollWidth > q.clientWidth + 1) {
            sx = true;
          }
          if (c.position === 'fixed') break;
        }
      },
      { passive: true },
    );
    /* two fingers never zoom: iPhone can ignore touch-action and the viewport line, so its own pinch events are stopped as well */
    ['gesturestart', 'gesturechange'].forEach(k => {
      window.addEventListener(
        k,
        e => {
          e.preventDefault();
        },
        { capture: true, passive: false },
      );
    });
    document.addEventListener(
      'touchmove',
      e => {
        if (!e.cancelable) return;
        if (e.touches.length > 1) {
          e.preventDefault();
          return;
        }
        if (!on) return;
        if (top) {
          if (e.touches[0].clientY <= y) {
            on = false;
            return;
          }
          top = false;
        }
        if (sx && Math.abs(e.touches[0].clientX - x) >= Math.abs(e.touches[0].clientY - y)) return;
        e.preventDefault();
      },
      { passive: false },
    );
  })();
  $('cdim').addEventListener('click', () => {
    cardsShut();
  });
  $('profbody').addEventListener('scroll', setSpy, { passive: true });
  csSlide($('hsec'));
  parts.history.hwkSwipe($('histbody'));

  CSC = hangCard(
    $('scard'),
    $('csheet'),
    () => {
      csRender(true);
    },
    e => !(e.target as Element).closest('.csr'),
  );
  document.addEventListener('click', e => {
    if (CSC.y < 0.5 && (e.target as Element).closest('#csheet')) {
      setTimeout(() => {
        csRender(false);
      }, 0);
    }
  });
  /* player card: the frame you equip in the Shop is the colour of the card */
  PSC = hangCard(
    $('wal'),
    $('psheet'),
    () => {
      app.PCS = '';
      app.PCP = null;
      app.BCT = 0;
      parts.practice.badgeCheck();
      setFace(false);
    },
    e => !(e.target as Element).closest('#profbody'),
  );
  document.addEventListener('click', e => {
    if (HSW?.contains(e.target as Node)) return;
    if ((e.target as Element).classList?.contains('hpi')) return;
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-k]');
    if (b && !b.disabled) haptic(tapKind(b));
    if (!b) {
      if ((e.target as Element).closest('#coach')) {
        if (parts.blackjack.G.phase === 'pause') give('c');
        else if (parts.blackjack.G.coach && !parts.blackjack.G.coach.btns) {
          parts.blackjack.G.coach = null;
          parts.blackjack.renderCoach();
        }
        return;
      }
      if ((e.target as Element).closest('#tnote,#bdrop')) {
        if (parts.blackjack.G.coach && !parts.blackjack.G.coach.btns) {
          parts.blackjack.G.coach = null;
          parts.blackjack.renderCoach();
        }
        return;
      }
      if ((e.target as Element).closest('#tbl') && parts.blackjack.G.phase === 'busy') {
        app.SKIP = true;
        document.body.classList.add('skipping');
        if (WAITR) WAITR();
      }
      if (FXSK && (e.target as Element).closest('.mwh,.slm')) {
        haptic('tap');
        FXSK();
        return;
      }
      if ((e.target as Element).closest('#wov')) {
        if (app.DROPGO) {
          const dg = app.DROPGO;
          app.DROPGO = null;
          haptic('tap');
          dg();
        } else if (app.DROPARM) {
          app.DROPARM = false;
          app.DROPEARLY = true;
          haptic('tap');
          $('wskip').textContent = 'Tap to skip';
          $('wskip').classList.remove('drop');
        } else parts.roulette.skipSpin();
      }
      if ((e.target as Element).id === 'seatpop') $('seatpop').hidden = true;
      if ((e.target as Element).id === 'hround') $('hround').hidden = true;
      return;
    }
    if (b.disabled) return;
    const k = b.dataset.k;
    const v = b.dataset.v as string; // every button that needs one has it
    if (app.Friends?.tap(k, v)) return;
    switch (k) {
      case 'game':
        gameGo(v);
        break;
      case 'view':
        pgGo(PGS.indexOf(v));
        break;
      case 'open':
        syncUI();
        setFlip(true);
        break;
      case 'setback':
        setFlip(false);
        break;
      case 'probe':
        probeTap();
        break;
      case 'setrow':
        app.SROW = app.SROW === v ? '' : v;
        renderSet();
        break;
      case 'setjump':
        setJump(v);
        break;
      case 'setask':
        setAsk(v);
        break;
      case 'rcsec':
        app.RCSEC = v;
        break;
      case 'rlkp':
        app.CSEL = app.CSEL === v ? null : v;
        break;

      case 'sv':
        setSel(v.slice(0, v.indexOf('|')), v.slice(v.indexOf('|') + 1));
        break;
      case 'bchip':
        app.CHIPB = +v;
        if (parts.blackjack.G.phase === 'done') parts.blackjack.bjKeep();
        parts.blackjack.render();
        break;
      case 'seatv':
        parts.blackjack.showSeat(v);
        break;
      case 'seatadd':
        if (parts.blackjack.seatOpen()) {
          parts.blackjack.showFree(+v);
        }
        break;
      case 'seatset':
        parts.blackjack.seatSet(+v[0], v.slice(2));
        break;
      case 'spin':
      case 'bhchip':
      case 'bhnew':
      case 'bhdone':
      case 'bhspot':
      case 'bhundo':
      case 'bhclr':
        parts.blackjack.bhTap(k, v);
        break;
      case 'spclose':
        $('seatpop').hidden = true;
        break;
      case 'spot':
        if (parts.blackjack.G.phase === 'done') {
          parts.blackjack.bjKeep();
          parts.blackjack.render();
        }
        if (parts.blackjack.G.phase === 'bet') {
          const cur = v === 'main' ? parts.blackjack.G.bet : app.SIDE[v];
          const room = app.WALLET - parts.blackjack.G.bet - parts.blackjack.extras();
          if (app.CHIPB > room) {
            const fc = chipThatFits([5, 10, 25, 100], room);
            if (!fc) {
              parts.blackjack.G.coach = { hd: 'Table', html: NO_MONEY };
              parts.blackjack.render();
              break;
            }
            app.CHIPB = fc;
          }
          if (v === 'main') {
            parts.blackjack.G.bet = cur + app.CHIPB;
            parts.blackjack.you().hands[0].bet = parts.blackjack.G.bet;
          } else app.SIDE[v] = cur + app.CHIPB;
          app.BSTK.push([k, v, app.CHIPB]);
          sfx('chip');
          parts.blackjack.G.coach = null;
          if (SET.level === 'coach' && !cur) {
            if (v === 'pp') {
              parts.blackjack.G.coach = {
                hd: 'Coach',
                html: parts.practice.hdet(
                  '<b>Perfect Pairs</b> costs more than the main game.',
                  'It pays 6:1 mixed, 12:1 coloured, 25:1 perfect pair on your first two cards.',
                  `House edge about ${parts.blackjack.edgePct(parts.blackjack.sideEdge('pp').e)} with ${app.RULES.decks} decks (vs ${parts.blackjack.edgePct(app.EDGE)} for the main game).`,
                ),
              };
            } else if (v === 'top') {
              parts.blackjack.G.coach = {
                hd: 'Coach',
                html: parts.practice.hdet(
                  '<b>Top 3</b> is the worst bet on the table.',
                  "It uses your 2 cards + the dealer's up card and only pays on three of a kind 90:1, straight flush 180:1, suited three of a kind 270:1.",
                  `Wins about 1 hand in ${Math.round(1 / parts.blackjack.sideEdge('top').w)}. House edge about ${parts.blackjack.edgePct(
                    parts.blackjack.sideEdge('top').e,
                  )} with ${app.RULES.decks} decks.`,
                ),
              };
            } else if (v === 't3') {
              parts.blackjack.G.coach = {
                hd: 'Coach',
                html: parts.practice.hdet(
                  '<b>21+3</b> costs more than the main game.',
                  "It uses your 2 cards + the dealer's up card as a poker hand: flush 5:1, straight 10:1, trips 30:1, straight flush 40:1, suited trips 100:1.",
                  `House edge about ${parts.blackjack.edgePct(parts.blackjack.sideEdge('t3').e)} with ${app.RULES.decks} decks (vs ${parts.blackjack.edgePct(app.EDGE)} for the main game).`,
                ),
              };
            }
          }
          parts.blackjack.render();
        }
        break;
      case 'bundo':
        if (parts.blackjack.G.phase === 'bet') {
          const u = app.BSTK.pop();
          if (u) {
            if (u[0] !== 'spot') {
              parts.blackjack.bhOff(u);
            } else if (u[1] === 'main') {
              parts.blackjack.G.bet -= u[2];
              parts.blackjack.you().hands[0].bet = parts.blackjack.G.bet;
            } else app.SIDE[u[1]] -= u[2];
          }
          parts.blackjack.G.coach = null;
          parts.blackjack.render();
        }
        break;
      case 'clr':
        if (parts.blackjack.G.phase === 'done') {
          parts.blackjack.G.phase = 'bet';
          parts.blackjack.previewSeats();
        }
        if (parts.blackjack.G.phase === 'bet') {
          parts.blackjack.G.bet = 0;
          sideBetsClear();
          app.BSTK = [];
          parts.blackjack.you().hands[0].bet = 0;
          parts.blackjack.G.coach = null;
          parts.blackjack.render();
        }
        break;
      case 'deal':
        if (parts.blackjack.G.phase === 'bet' && !parts.blackjack.bjBig()) parts.blackjack.bjDeal();
        break;
      case 'bbigok':
        if (parts.blackjack.G.phase === 'bet') {
          parts.blackjack.G.coach = null;
          parts.blackjack.bjDeal();
        }
        break;
      case 'blow':
        if (parts.blackjack.G.phase === 'bet') {
          const bl = Math.max(10, Math.floor((app.WALLET * 0.1 - parts.blackjack.extras()) / 5) * 5);
          if (parts.blackjack.G.bet > bl) {
            parts.blackjack.G.bet = bl;
            app.BSTK = app.BSTK.filter(u => !(u[0] === 'spot' && u[1] === 'main'));
            parts.blackjack.greedyChips(bl).forEach(x => {
              app.BSTK.push(['spot', 'main', x]);
            });
            parts.blackjack.you().hands[0].bet = parts.blackjack.G.bet;
          }
          parts.blackjack.G.coach = {
            hd: 'Coach',
            html:
              parts.blackjack.tbT() > Math.max(app.WALLET * 0.1, 10)
                ? 'Side bets and bets behind keep it over 10%. Take some off.'
                : `Lowered to ${gbp(parts.blackjack.tbT())}.`,
          };
          parts.blackjack.render();
        }
        break;
      case 'again':
        if (parts.blackjack.G.phase === 'done') {
          const sit = parts.blackjack.bjSkip();
          parts.blackjack.bjKeep();
          parts.blackjack.render();
          if (sit || (parts.blackjack.canDeal() && !parts.blackjack.bjBig())) parts.blackjack.bjDeal();
        }
        break;
      case 'in':
        give(v);
        break;
      case 'less':
        SET.explain = SET.explain === 'all' ? 'mistakes' : 'off';
        saveSet();
        give('c');
        break;

      case 'chsec':
        app.CHSEC = v;
        app.CHCOL = 0;
        app.CSEL = null;
        app.chartDirty = true;
        drawChart();
        break;
      case 'chcol':
        app.CHCOL = app.CHCOL === +v ? 0 : +v;
        app.chartDirty = true;
        drawChart();
        break;
      case 'chc':
        app.CSEL = v;
        break;
      case 'mename':
        meName(v);
        renderSet();
        break;
      case 'homecopy':
        pxHome();
        break;
      case 'pxout':
        pxOut();
        break;
      case 'pxload':
        pxLoad();
        break;
      case 'resets': {
        const KEEP: Record<string, number> = { ct_set: 1, ct_c2: 1, ct_r: 1, ct_me: 1 };
        const g = DAY.goal;
        try {
          Object.keys(localStorage).forEach(k => {
            if (k.startsWith('ct_') && !KEEP[k] && !k.endsWith('mig')) localStorage.removeItem(k);
          });
        } catch (e) {}
        ls('ct_day', { goal: g });
        ls('ct_noask', 1);
        void Promise.race([
          pushOff(),
          new Promise(r => {
            setTimeout(r, 1500);
          }),
        ]).then(() => {
          location.reload();
        });
        break;
      }
      case 'coin':
        takeCoin(v, b);
        break;
      case 'ptgo':
        parts.practice.ptGo();
        break;
      case 'reveal':
        if (app.REVR) {
          const rr = app.REVR;
          app.REVR = null;
          rr();
        }
        break;
      case 'tip':
        parts.blackjack.tipDealer();
        break;
      case 'tipno':
        parts.blackjack.tipClose();
        break;
      case 'tipk':
        parts.blackjack.tipPan(b.dataset.v === 'bj' ? $('tbl') : document.querySelector('#s_rp .laywrap'));
        break;
      case 'rbigok':
        app.RBOK = true;
        void parts.roulette.spinR();
        break;
      case 'rlow':
        parts.blackjack.tipClose();
        while (app.RSTK.length > 1 && parts.roulette.rTotal() > app.WALLET * 0.1) {
          parts.roulette.rTakeBack();
        }
        parts.roulette.renderR();
        parts.roulette.rCoach(
          parts.roulette.rTotal() > app.WALLET * 0.1
            ? 'One chip is already over 10% of your pot. Pick a smaller chip.'
            : `Lowered to ${gbp(parts.roulette.rTotal())}.`,
        );
        break;
      case 'earn':
        NAV.v = 'prac';
        show();
        break;
      case 'dr':
        parts.practice.drAnswer(v);
        break;
      case 'drnx': {
        if (parts.practice.inG(parts.practice.UNIT) && (parts.practice.UNIT?.n ?? 0) >= 10) {
          parts.practice.unitEnd();
          parts.practice.newDrill();
          parts.practice.drShow();
          break;
        }
        if (parts.practice.setFull()) {
          parts.practice.setPop('bj');
          break;
        }
        const place = parts.practice.PLACE;
        if (place && parts.practice.inG(place) && place.i >= place.keys.length) {
          parts.practice.plcEnd();
          parts.practice.newDrill();
          parts.practice.drShow();
          break;
        }
        if (WARM && WARM.i >= 10 && !app.DR.next) {
          NAV.g = 'rl';
          NAV.v = 'prac';
          show();
          parts.practice.newQ();
          parts.practice.ptWaitSet(false);
          break;
        }
        if (app.DR.next) {
          app.DR = { p: app.DR.next, d: app.DR.d };
          parts.practice.drEval();
        } else parts.practice.newDrill();
        parts.practice.drShow();
        break;
      }
      case 'rb':
        if (parts.roulette.RBT !== 'n' && v.startsWith('n')) {
          parts.roulette.insideTap(+v.slice(1));
          break;
        }
        if (parts.roulette.SPL !== null) {
          parts.roulette.splClear();
          document.querySelectorAll('#lay .sel,#lay .cand').forEach(x => {
            x.classList.remove('sel', 'cand');
          });
        }
        parts.roulette.placeR(v);
        break;
      case 'qkey':
        if (parts.practice.Q?.done) break;
        if (v === '⌫') {
          parts.practice.qkSet(parts.practice.QKEY.slice(0, -1));
        } else if (v === 'OK') {
          if (parts.practice.QKEY) parts.practice.qAnswer(parts.practice.QKEY);
          break;
        } else if (parts.practice.QKEY.length < 5) {
          parts.practice.qkSet(parts.practice.QKEY + v);
        }
        break;
      case 'pln': {
        const pp = v.split('|');
        parts.roulette.PLN[pp[0]] = Number.isNaN(+pp[1]) ? pp[1] : +pp[1];
        parts.roulette.renderPlan();
        break;
      }
      case 'rchip':
        app.RCHIP = +v;
        parts.roulette.renderR();
        break;
      case 'rundo':
        if (!parts.roulette.rlShut()) {
          if (parts.roulette.rTakeBack()) {
            parts.roulette.renderR();
            parts.roulette.rCoach();
          }
        }
        break;
      case 'rt':
        parts.roulette.rtTap(v);
        break;
      case 'rview':
        parts.roulette.setRView(v);
        break;
      case 'rclr':
        if (!parts.roulette.rlShut()) {
          app.RB = {};
          app.RSTK = [];
          app.RCALL = {};
          parts.roulette.renderR();
          parts.roulette.rCoach();
        }
        break;
      case 'rspin':
        void parts.roulette.spinR();
        break;
      case 'rclose':
        $('rmsg').hidden = true;
        break;
      case 'qa':
        parts.practice.qAnswer(v);
        break;
      case 'det':
        SET.detail = v;
        saveSet();
        syncUI();
        break;
      case 'coachoff':
        xclose();
        lvlSet('score');
        evToast('Coach off. Switch back on the strategy card');
        break;
      case 'lvl':
        lvlSet(v);
        break;
      case 'qnx':
        if (parts.practice.inG(parts.practice.UNIT) && (parts.practice.UNIT?.n ?? 0) >= 10) {
          parts.practice.unitEnd();
          parts.practice.newQ();
          break;
        }
        if (parts.practice.setFull()) {
          parts.practice.setPop('rl');
          break;
        }
        parts.practice.newQ();
        if (WARM && WARM.i >= 13) warmDone();
        break;
      case 'warm':
        warmAsk(true);
        break;
      case 'path':
        parts.practice.pathSheet();
        break;
      case 'shop':
        parts.shop.shOpen();
        break;
      case 'shopx':
        parts.shop.shShut();
        break;
      case 'shtab':
        app.SHF = v;
        parts.shop.shAll();
        $('shbody').scrollTop = 0;
        break;
      case 'shsee':
        xclose();
        parts.shop.shOpen(v);
        break;
      case 'fmshop':
        xclose();
        parts.shop.shOpen(`fm.${v}`);
        break;
      case 'shpick':
        parts.shop.shPick(v);
        break;
      case 'shuse':
        parts.shop.shUse();
        break;
      case 'shbuy':
        parts.shop.shBuy();
        break;
      case 'shundo':
        parts.shop.shUndo();
        break;
      case 'shearn':
        parts.shop.shShut();
        NAV.v = 'prac';
        show();
        break;
      case 'dwspin':
        dwSpin();
        break;
      case 'dwre':
        if (fxHold()) break;
        if (app.WALLET < 5) {
          noMoney();
          break;
        }
        app.WALLET -= 5;
        saveW();
        dwSpin();
        break;
      case 'srep':
        streakRepair();
        break;
      case 'wbgo':
        DAY.dbl = Date.now() + 10 * 60000;
        saveDay();
        xclose();
        dayUI();
        evToast('2× coins for 10 minutes. Go!');
        NAV.v = 'prac';
        show();
        break;
      case 'slpull':
        if (SLM?.on) {
          if (FXSK) FXSK();
        } else {
          slPull();
        }
        break;
      case 'slre':
        if (fxHold()) break;
        if (app.WALLET < 5) {
          noMoney();
          break;
        }
        app.WALLET -= 5;
        saveW();
        if (!SLM) break;
        SLM.v = evPrac('slot', 0);
        SLM.on = 0;
        slPull();
        break;
      case 'dwcol':
        if (fxHold()) break;
        DAY.dw = parts.practice.today();
        app.DWQ = false;
        saveDay();
        reward(+v, 'Daily spin', b);
        xclose();
        break;
      case 'dwskip':
        DAY.dw = parts.practice.today();
        app.DWQ = false;
        saveDay();
        xclose();
        break;
      case 'rain':
        if (RAIN) RAIN.add(b);
        break;
      case 'srgo':
        if (DAY.last < parts.practice.today() - 1) {
          DAY.streak = 0;
          saveDay();
          dayUI();
        }
        xclose();
        break;
      case 'riskgo':
        b.remove();
        if (DAY.wu < parts.practice.today() && !WARM && $('xmod').hidden) {
          warmStart();
        } else {
          NAV.v = 'prac';
          show();
        }
        break;
      case 'hsec':
        app.HSEC = v;
        parts.history.histRender();
        $('histbody').scrollTop = 0;
        break;
      case 'hwk':
        parts.history.hwkTo((parts.history.HWT ?? parts.history.HW) + +v);
        break;
      case 'hgo':
        parts.history.histGo(+v);
        break;
      case 'hday':
        parts.history.histDay(+v);
        break;
      case 'hses':
        app.HO = app.HO === +v ? null : +v;
        parts.history.histRender();
        break;
      case 'hrnd':
        parts.history.histRound(+v);
        break;
      case 'hrx':
        $('hround').hidden = true;
        break;
      case 'pcs':
        app.PCS = v;
        app.PCP = null;
        pcDraw(true);
        break;
      case 'pcp':
        app.PCP = +v;
        pcDraw();
        break;
      case 'pin':
        pinSet(v);
        break;
      case 'pinsee': {
        const pn = pinGet(v);
        if (pn) {
          app.PCS = pn[2];
          app.PCP = pn[3];
          pcDraw(true);
        }
        break;
      }
      case 'stormgo':
        parts.practice.stormStart(v);
        break;
      case 'sudgo':
        parts.practice.sudStart(v);
        break;
      case 'lockset':
        xclose();
        parts.practice.begin('bj', 'lock', +v);
        break;
      case 'prgo':
        if (v === 'storm' || v === 'sudden') {
          parts.practice.chalPop(v);
        } else if (v === 'lock') {
          parts.practice.lockPick();
        } else {
          parts.practice.begin(NAV.g, v);
        }
        break;
      case 'after':
        xclose();
        arcadeOpen(v);
        break;
      case 'prstop':
        parts.practice.runStop();
        break;
      case 'bank':
        parts.practice.bankCoins(b);
        break;
      case 'setdone':
        xclose();
        parts.practice.SETS[v] = null;
        parts.practice.saveSets();
        fbOn('fbw', false);
        fbOn('qfbw', false);
        dayUI();
        break;
      case 'setagain': {
        xclose();
        const set = parts.practice.SETS[v];
        if (set) parts.practice.begin(v, set.m, set.u);
        break;
      }
      case 'ustart': {
        const up = parts.practice.pathOf(NAV.g).P;
        if (up.done.includes(+v) || +v <= up.u) parts.practice.unitCard(NAV.g, +v);
        break;
      }
      case 'ubegin': {
        const ub = v.split('|');
        parts.practice.unitBegin(ub[0], +ub[1]);
        break;
      }
      case 'plcgo':
        parts.practice.plcStart();
        break;
      case 'warmgo':
        warmStart();
        break;
      case 'xclose':
        xclose();
        break;
      case 'welgo':
        welStep(+v);
        break;
      case 'welaid':
        welAid();
        break;
      case 'welskip':
        if (WEL === 2) {
          welStep(+($('wdim').dataset.i as string), true);
          app.WASK = Date.now();
        } else {
          welEnd(true);
        }
        break;
      case 'welquit':
        if (Date.now() - app.WASK > 500) {
          welEnd(true);
        }
        break;
      /* a double tap on Skip never leaves */
      case 'welstay':
        welStep(+($('wdim').dataset.i as string));
        break;
      case 'welend':
        welEnd();
        break;
      case 'introskip':
        ls('ct_pnask', 1);
        if (v === 'new') {
          warmStart();
          break;
        }
        xclose();
        setTimeout(bootRest, 250);
        break;
      case 'introon':
        ls('ct_pnask', 1);
        pushOn();
        if (v === 'new') {
          warmStart();
        } else {
          xclose();
          setTimeout(bootRest, 250);
        }
        break;
      case 'gflip':
        chipFlip();
        break;
      case 'mscol':
        if (fxHold()) break;
        if (MSLAB === 'Streak bonus' && app.MSS) {
          DAY.ms[app.MSS] = 1;
          app.MSS = 0;
          saveDay();
        }
        reward(+v, MSLAB, b);
        xclose();
        if (MSLAB !== 'Streak bonus' && +v >= 25) {
          parts.blackjack.GS.lucky = 1;
          parts.blackjack.saveGS();
        }
        break;
      case 'mwspin':
        wheelSpin();
        break;
      case 'fxskip':
        if (FXSK) FXSK();
        break;
      case 'scrgo':
        app.FXT = Date.now();
        scratchOpen();
        break;
      case 'envopen':
        envOpen();
        break;
      case 'pkon':
        pushOn();
        break;
      case 'pkoff':
        void pushOff().then(renderSet);
        break;
      case 'dgoal':
        DAY.goal = +v;
        saveDay();
        renderSet();
        dayUI();
        if (DAY.cd === parts.practice.today() && DAY.cnt >= DAY.goal) creditDay('goal');
        break;
    }
  });
}
