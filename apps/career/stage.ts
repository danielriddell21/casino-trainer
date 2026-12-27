/* The page career mode is played on: it covers the app and has styles of its own. One scene is open at a time, with a sheet and a popup over it */
import { type Component, mount, type Snippet } from 'svelte';
import { haptic, hapWatch, isFast, motionOff, Screen, tune as pageTune } from '@casino/state';
import { cur } from './progress.ts';
import CSS from './career.css?inline';
import type { Shift } from './shift.ts';
import type { Game } from './table.ts';
import Stage from './Stage.svelte';

export const host = document.createElement('div');
host.id = 'career';
host.hidden = true;
document.body.append(host);

const root = host.attachShadow({ mode: 'open' });
const style = document.createElement('style');

style.textContent = CSS;
export const ph = document.createElement('main');
ph.id = 'ph';
root.append(style, ph);
export const inPage = (s: string) => root.querySelector(s);

/* the open scene, which side of the map it is on, and the game or shift being played */
export const play: { scene: string; map: string; table: Game | null; shift: Shift | null } = { scene: '', map: 'uk', table: null, shift: null };
/* what fills the page: a component for the scene and the sheet, a snippet for the popup, each with its props. A new object is drawn from scratch */
interface Shown {
  scene: { id: string; what: Component<any>; props: object } | null;
  sheet: { name: string; what: Component<any>; props: object } | null;
  pop: { what: Snippet<[any]>; props: object } | null;
}
let ON: Shown = { scene: null, sheet: null, pop: null };
export const stage = new Screen();

export function stageNow() {
  return ON;
}

function put(x: Partial<Shown>) {
  ON = Object.assign({}, ON, x);
  stage.redraw();
}

/* they all stop when the scene changes */
let timers: ReturnType<typeof setTimeout>[] = [];
export const later = (f: () => void, t: number) => timers.push(setTimeout(f, t));
export const every = (f: () => void, t: number) => timers.push(setInterval(f, t));

export function quiet() {
  timers.forEach(clearTimeout);
  timers.forEach(clearInterval);
  timers = [];
}

export function scene(id: string, what: Component<any>, props = {}) {
  host.hidden = false;
  host.classList.toggle('noanim', motionOff());
  host.classList.toggle('fast', isFast());
  host.classList.toggle('inv', id === 'invite' && !cur());
  quiet();
  play.table = play.shift = null;
  play.scene = id;
  put({ scene: { id, what, props }, sheet: null, pop: null });
  if (id !== 'table') tune(tuneOf(id));
}

export function sheet(name: string, what: Component<any>, props = {}) {
  put({ sheet: { name, what, props } });
}

export function sheetShut() {
  put({ sheet: null });
}

export function pop(what: Snippet<[any]>, props = {}) {
  put({ pop: { what, props } });
}

export function popShut() {
  put({ pop: null });
}

export function leave() {
  quiet();
  play.table = play.shift = null;
  play.scene = '';
  host.hidden = true;
  put({ scene: null, sheet: null, pop: null });
  tune('');
}

/* what each button does, by its data-a. It is told the button's data-v and the button itself */
export const act: Record<string, (v?: any, b?: any, more?: boolean) => unknown> = {};

ph.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  const b = t.closest<HTMLButtonElement>('[data-a]');
  if (b && !b.disabled) {
    haptic(b.dataset.a === 'mv' && b.dataset.v !== play.map ? 'tick' : 'tap');
    act[b.dataset.a as string]?.(b.dataset.v, b);
  } else if (t.id === 'sheet') sheetShut();
});

/* ---- music: tunes.ts has them, this only says which one fits the screen ('' for none). The first invitation stays silent ---- */
const TUNES = { file: 'tunes', load: () => import('./tunes.ts') };
export const tune = (name: string) => pageTune(name, TUNES);

function tuneOf(id: string) {
  if (id === 'shift' || id === 'offer') return 'venue6';
  return id === 'invite' && !cur() ? '' : play.map;
}

mount(Stage, { target: ph });
hapWatch(ph, '[data-a]');
