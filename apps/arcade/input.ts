/* How a machine moves and hears: one clock and one pair of ears, so every game stops when it is paused and answers to a finger, a mouse and the keys alike */
export type Turn = 'up' | 'down' | 'left' | 'right';

const LONGEST = 0.05; // seconds: a phone that stutters slows the game instead of jumping it on
const GRACE = 400; // ms after a pause before anything moves

/* calls step with the seconds since the last time, until it is stopped. on: whether time is passing */
export function clock(on: () => boolean, step: (dt: number) => void) {
  let last = performance.now();
  let wait = 0;
  let id = requestAnimationFrame(tick);
  function tick(now: number) {
    id = requestAnimationFrame(tick);
    const ms = Math.max(0, now - last);
    last = now;
    if (!on()) wait = GRACE;
    else if (wait > 0) wait -= ms;
    else step(Math.min(ms / 1000, LONGEST));
  }
  return () => cancelAnimationFrame(id);
}

const FAR = 24; // pixels a finger goes before it is a swipe
const KEYS: Record<string, Turn> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

/* Hears a swipe as soon as the finger has gone far enough, and again if it turns without lifting. Works with Swipe gestures off, as it is how the game is
   played. key: it was an arrow key. tap: where a finger that didn't swipe came down, from the box's top left corner */
export function ears(box: HTMLElement, on: () => boolean, turn: (way: Turn, key: boolean) => void, tap?: (x: number, y: number) => void) {
  let from: { x: number; y: number; id: number } | null = null;
  let went = '';
  function down(e: PointerEvent) {
    from = { x: e.clientX, y: e.clientY, id: e.pointerId };
    went = '';
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== from?.id || !on()) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < FAR) return;
    let way: Turn = dy < 0 ? 'up' : 'down';
    if (Math.abs(dx) > Math.abs(dy)) way = dx < 0 ? 'left' : 'right';
    from.x = e.clientX;
    from.y = e.clientY;
    if (way === went) return;
    went = way;
    turn(way, false);
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== from?.id) return;
    from = null;
    if (went || !on() || (e.target as Element).closest?.('button')) return;
    const r = box.getBoundingClientRect();
    tap?.(e.clientX - r.left, e.clientY - r.top);
  }
  function lost() {
    from = null;
  }
  function key(e: KeyboardEvent) {
    if (!KEYS[e.key] || !on()) return;
    e.preventDefault();
    if (!e.repeat) turn(KEYS[e.key], true);
  }
  const heard: [EventTarget, string, (e: any) => void][] = [
    [box, 'pointerdown', down],
    [window, 'pointermove', move],
    [window, 'pointerup', up],
    [window, 'pointercancel', lost],
    [window, 'keydown', key],
  ];
  heard.forEach(([on, name, f]) => { on.addEventListener(name, f); });
  return () => { heard.forEach(([on, name, f]) => { on.removeEventListener(name, f); }); };
}
