/* The sliding switches: the two along the bottom of the strategy card, Rounds / Over time in History, and the one over the career map. */
import { SET, haptic } from './core.ts';
import { app } from './state.svelte.ts';

/* the switch itself. at: which side is on, for one that has no setting of its own */
export type Switch = HTMLElement & { at?: () => number };
/* a finger on it: where it came down (x, y) and was last (lx, ly), the side it started on (a), where the slide is now (p), and whether it has moved. v: the
   switch stands up */
interface Slide {
  id: number;
  v: boolean;
  x: number;
  y: number;
  lx: number;
  ly: number;
  a: number;
  p: number;
  mv: boolean;
}

export function csAt(c: Switch) {
  if (c.at) return c.at();
  const b = [...c.children] as HTMLElement[];
  const on: Record<string, string> = { lvl: SET.level, det: SET.detail || 'why', hsec: app.HSEC };
  const v = on[b[0].dataset.k as string];
  return Math.max(
    0,
    b.findIndex(x => x.dataset.v === v),
  );
}

export function csDraw(c: HTMLElement, p: number, drag?: boolean) {
  c.style.setProperty('--sp', p);
  c.classList.toggle('drag', !!drag);
  [...c.children].forEach((b, i) => {
    const on = i === Math.round(p);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  });
}

/* drag a switch: the two along the bottom of the card, and Rounds / Over time, which stands up in landscape. Always on, like the chip bar */
export function csSlide(c: Switch) {
  const gone = new AbortController();
  let m: Slide | null = null;
  const n = c.children.length - 1;
  c.addEventListener('pointerdown', e => {
    if (e.button || e.isPrimary === false) return;
    const v = getComputedStyle(c).flexDirection === 'column';
    m = { id: e.pointerId, v, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, a: csAt(c), p: csAt(c), mv: false };
  });
  addEventListener(
    'pointermove',
    e => {
      if (!m || e.pointerId !== m.id) return;
      m.lx = e.clientX;
      m.ly = e.clientY;
      const dx = m.v ? e.clientY - m.y : e.clientX - m.x;
      const dy = m.v ? e.clientX - m.x : e.clientY - m.y;
      const o = Math.round(m.p);
      if (!m.mv) {
        if (Math.abs(dx) < 8 || Math.abs(dy) > Math.abs(dx)) return;
        m.mv = true;
      }
      m.p = Math.max(-0.04, Math.min(n + 0.04, m.a + dx / ((m.v ? c.offsetHeight : c.offsetWidth) / (n + 1))));
      csDraw(c, m.p, true);
      if (Math.round(m.p) !== o) {
        haptic('tick');
      }
    },
    { capture: true, signal: gone.signal },
  );
  /* letting go anywhere counts, and so does the phone taking the touch away: it settles where the finger got to */
  function up(e: PointerEvent) {
    if (!m || e.pointerId !== m.id) return;
    const q = m;
    const ok = e.type === 'pointerup';
    m = null;
    let dx = (ok ? e.clientX : q.lx) - q.x;
    let dy = (ok ? e.clientY : q.ly) - q.y;
    const x = dx;
    if (q.v) {
      dx = dy;
      dy = x;
    }
    if (!q.mv && (Math.abs(dx) <= (q.v ? 18 : 30) || Math.abs(dy) > Math.abs(dx))) return;
    let j = Math.max(0, Math.min(n, Math.round(q.p)));
    /* a short swipe moves one */
    if (j === q.a && Math.abs(dx) > (q.v ? 18 : 30)) {
      j = Math.max(0, Math.min(n, j + (dx > 0 ? 1 : -1)));
    }
    if (j !== Math.round(q.p)) {
      haptic('tick');
    }
    csDraw(c, j);
    if (j !== q.a) {
      app.SWIPED = 0;
      (c.children[j] as HTMLElement).click();
    }
    app.SWIPED = Date.now();
  }
  addEventListener('pointerup', up, { capture: true, signal: gone.signal });
  addEventListener('pointercancel', up, { capture: true, signal: gone.signal });
  return function () {
    gone.abort();
  };
}
