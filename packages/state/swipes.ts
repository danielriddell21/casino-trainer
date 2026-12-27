/* What tells a swipe from a tap, and how a page follows the finger, springs back or makes way for the next. */
import { app } from './state.svelte.ts';
import { $, SET, fire, haptic, motionOff, setSel, spd } from './core.ts';
import { parts } from './parts.ts';

/* the roulette bets a player is asked about: [id, name, how many numbers it covers, what it pays to 1, how it is described] */
export const RBETS: [string, string, number, number, string][] = [
  ['straight', 'Straight', 1, 35, '1 number'],
  ['split', 'Split', 2, 17, '2 next to each other'],
  ['street', 'Street', 3, 11, 'Row of 3'],
  ['corner', 'Corner', 4, 8, 'Block of 4'],
  ['line', 'Six line', 6, 5, '2 rows'],
  ['dozen', 'Dozen', 12, 2, '1-12, 13-24, 25-36'],
  ['column', 'Column', 12, 2, 'A column of 12'],
  ['red', 'Red/Black', 18, 1, 'Even money'],
  ['odd', 'Odd/Even', 18, 1, 'Even money'],
  ['high', 'High/Low', 18, 1, '1-18 or 19-36'],
  ['nb', 'Neighbours', 5, 35, '5 chips: a number + 2 each side'],
  ['voisins', 'Voisins', 17, 0, '9 chips around zero'],
  ['tiers', 'Tiers', 12, 0, '6 chips opposite zero'],
  ['orph', 'Orphelins', 8, 0, '5 chips, the rest'],
  ['jeu', 'Jeu zéro', 7, 0, '4 chips: 0/3, 12/15, 32/35, 26'],
];

/* ok: may a swipe start here. down: only downwards counts. slop: how far a finger may stray and still tap. move and end are told how far it has gone, and end
   gets 0 when the phone took the touch away */
export interface Swipe {
  axis?: 'x' | 'y';
  down?: boolean | number;
  slop?: number;
  ok?: (e: PointerEvent) => unknown;
  start?: (e: PointerEvent) => void;
  move?: (d: number, e: PointerEvent) => void;
  end?: (d: number, e: PointerEvent) => void;
}

function swLock(o: Swipe, dx: number, dy: number) {
  if (o.axis === 'y') return Math.abs(dy) > Math.abs(dx) * 1.3 && (!o.down || dy > 0);
  return Math.abs(dx) > Math.abs(dy) * 1.3;
}

export function addSwipe(el: HTMLElement | null, o: Swipe) {
  if (!el) return;
  let sx = 0;
  let sy = 0;
  let act = false;
  let lock: '' | 'me' | 'no' = ''; // whose the finger is, once it has gone far enough to tell
  let pid = 0;
  const SL = o.slop || 12;
  el.addEventListener('pointerdown', e => {
    if (SET.swipe === 'off') return;
    if (e.pointerType === 'mouse' && e.button) return;
    if (o.ok && !o.ok(e)) return;
    sx = e.clientX;
    sy = e.clientY;
    act = true;
    lock = '';
    pid = e.pointerId;
  });
  function swMove(e: PointerEvent) {
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (!lock) {
      if (Math.abs(dx) < SL && Math.abs(dy) < SL) return;
      lock = swLock(o, dx, dy) ? 'me' : 'no';
      /* a finger stays with what it touched, but a mouse has to be held on to, or letting go outside is never heard */
      if (lock === 'me' && e.pointerType === 'mouse') {
        el?.setPointerCapture(pid);
      }
      if (lock === 'me' && o.start) {
        o.start(e);
      }
    }
    if (lock === 'me' && o.move) {
      o.move(o.axis === 'y' ? dy : dx, e);
    }
  }
  el.addEventListener('pointermove', e => {
    if (!act || e.pointerId !== pid) return;
    /* a mouse that let go outside before the swipe began */
    if (e.pointerType === 'mouse' && !e.buttons) {
      act = false;
      return;
    }
    if (app.RINGON) {
      act = false;
      return;
    }
    swMove(e);
  });
  function fin(e: PointerEvent, cancel: boolean) {
    if (!act || e.pointerId !== pid) return;
    act = false;
    if (lock === 'me') {
      const d = o.axis === 'y' ? e.clientY - sy : e.clientX - sx;
      app.SWIPED = Date.now();
      o.end?.(cancel ? 0 : d, e);
    }
  }
  el.addEventListener('pointerup', e => {
    fin(e, false);
  });
  el.addEventListener('pointercancel', e => {
    fin(e, true);
  });
}

export function curPanel() {
  return document.querySelector<HTMLElement>('section.panel:not([hidden])');
}

// follow the finger; rubber-band when there is nowhere to go
export function follow(el: HTMLElement | null, d: number, can: unknown) {
  if (!el) return;
  fire('dragged', el, d, can);
  if (motionOff()) return;
  const x = can ? d : d * 0.25;
  el.style.transition = 'none';
  el.style.transform = `translateX(${x}px)`;
}

export function snapBack(el: HTMLElement | null) {
  if (!el) return;
  fire('letGo', el);
  if (motionOff()) {
    el.style.transform = '';
    el.style.filter = '';
    el.style.opacity = '';
    return;
  }
  el.style.transition = 'transform .25s cubic-bezier(.2,.8,.3,1),filter .2s,opacity .2s';
  el.style.transform = '';
  el.style.filter = '';
  el.style.opacity = '';
  setTimeout(() => {
    el.style.transition = '';
  }, 260);
}

/* the page slides out, cb changes it, and what get finds then slides in. dir: 1 for the next one, -1 for the one before */
export function swapAnim(get: () => HTMLElement | null, dir: number, cb: () => void) {
  const a = get();
  if (!a || motionOff()) {
    cb();
    if (a) {
      a.style.transform = '';
      a.style.filter = '';
      a.style.opacity = '';
    }
    return;
  }
  fire('leaving', a, dir);
  const sp = spd();
  const w = Math.min(innerWidth, 600);
  a.style.transition = `transform ${0.16 * sp}s ease-in,opacity ${0.16 * sp}s`;
  a.style.transform = `translateX(${dir * -w * 0.6}px)`;
  a.style.opacity = '0';
  setTimeout(() => {
    a.style.transition = '';
    a.style.transform = '';
    a.style.opacity = '';
    a.style.filter = '';
    cb();
    fire('arrived', dir);
    const b = get();
    if (!b) return;
    b.style.transition = 'none';
    b.style.transform = `translateX(${dir * w * 0.45}px)`;
    b.style.opacity = '0';
    b.getBoundingClientRect();
    b.style.transition = `transform ${0.26 * sp}s cubic-bezier(.2,.8,.3,1),opacity ${0.2 * sp}s`;
    b.style.transform = '';
    b.style.opacity = '';
    setTimeout(() => {
      b.style.transition = '';
    }, 300 * sp);
  }, 160 * sp);
}
