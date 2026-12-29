/* The room: which machine the player stands at, going in and out, and what comes before and after a run */
import { flushSync, mount } from 'svelte';
import { $, app, haptic, hapWatch, holdToasts, motionOff, parts, xauto, xclose, xmod } from '@casino/state';
import CSS from './arcade.css?inline';
import type { Machine } from './machine.ts';
import { how, over, paused } from './Popups.svelte';
import Room from './Room.svelte';
import { Run } from './run.svelte.ts';
import { room } from './standing.svelte.ts';

/* every folder with a machine.ts */
const BUILT = Object.values(import.meta.glob<Machine>('./*/machine.ts', { eager: true, import: 'default' }));

let built = false;
function build() {
  if (built) return;
  built = true;
  const style = document.createElement('style');
  style.textContent = [CSS, ...BUILT.map(m => m.css)].join('\n');
  document.head.append(style);
  mount(Room, { target: document.body });
  flushSync();
  hapWatch($('arcade'), '[data-k]');
  $('arcade').addEventListener('click', tapped);
  $('xmod').addEventListener('click', tapped);
  /* any popup stops the game under it */
  new MutationObserver(() => {
    if (room.run) room.run.paused = !$('xmod').hidden;
  }).observe($('xmod'), { attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
}

/* the page underneath rests while the arcade is open */
function covers(on: boolean) {
  ['.wrap', '.nav', '#hang'].forEach(q => {
    (document.querySelector(q) as HTMLElement).inert = on;
  });
}

function look() {
  room.machines = parts.practice.machinesNow().flatMap(m => {
    const made = BUILT.find(b => b.id === m.id);
    return made ? [{ ...m, ...made }] : [];
  });
  room.pot = app.WALLET;
  room.still = motionOff();
}

/* id: the machine to stand at. Without it, the first that is open */
export function enter(id?: string) {
  if (room.run) return;
  build();
  look();
  parts.shell.cardsShut();
  room.at = Math.max(0, room.machines.findIndex(m => (id ? m.id === id : m.open)));
  room.g = parts.shell.NAV.g;
  room.open = true;
  covers(true);
  flushSync();
  document.querySelector<HTMLElement>('#arcade .arx')?.focus({ preventScroll: true });
}

function leave() {
  room.open = false;
  covers(false);
  parts.shell.dayUI();
}

/* nothing is over the machines */
export const free = () => !room.run && !!$('xmod').hidden;

export function walk(by: number) {
  const to = room.at + by;
  if (to < 0 || to >= room.machines.length) return;
  room.at = to;
  haptic('tick');
}

/* how to play comes first, the first time at each machine and game */
function start() {
  const m = room.machines[room.at];
  const key = `${m.id}.${room.g}`;
  const { ARC } = parts.practice;
  if (ARC.seen.includes(key)) {
    begin();
    return;
  }
  ARC.seen.push(key);
  parts.practice.arcadeSave();
  xmod(how, { name: m.name, lines: m.how[room.g] });
}

function begin() {
  xclose();
  holdToasts(true);
  room.run = new Run(room.machines[room.at].id, room.g, finished, room.dice);
}

function pause() {
  if (!room.run || room.run.ended || !$('xmod').hidden) return;
  xmod(paused, { name: room.machines[room.at].name });
}

const LAST_LOOK = 1100; // ms: the game shows how it ended before the card comes

function finished(run: Run) {
  const best = parts.practice.arcadeBest(run.id, run.g, run.score);
  parts.practice.arcadePay();
  if (best.isNew) parts.shell.celebrate();
  const card = { name: room.machines[room.at].name, score: run.score, right: run.right, coins: run.coins, missed: run.missed, best };
  setTimeout(() => {
    holdToasts(false);
    look();
    xauto(over, card);
  }, run.calm ? 0 : LAST_LOOK);
}

function back() {
  xclose();
  room.run = null;
  look();
  parts.shell.dayUI(); // which may have a machine to tell about
}

/* a closed machine's button starts the practice that opens it */
function practise(go: string) {
  leave();
  const { g } = room;
  parts.shell.NAV.g = g;
  parts.shell.NAV.v = 'prac';
  parts.shell.show();
  if (go === 'storm' || go === 'sudden') parts.practice.chalPop(go);
  else if (go === 'weak' && parts.practice.hasMistakes(g)) parts.practice.begin(g, go);
  else parts.practice.begin(g, g === 'bj' ? 'smart' : 'mix');
}

/* what each button does */
const ACTS: Record<string, (v: string) => void> = {
  arcx: () => (room.run ? pause() : leave()),
  arcwalk: v => walk(Number(v)),
  arcg: v => { room.g = v as 'bj' | 'rl'; },
  arcgo: start,
  arcpractise: practise,
  arcbegin: begin,
  arcstop: () => {
    xclose();
    room.run?.over();
  },
  arcback: back,
  arcagain: begin,
};

function tapped(e: Event) {
  const b = (e.target as Element).closest<HTMLElement>('[data-k]');
  const act = ACTS[b?.dataset.k || ''];
  if (!act) return;
  haptic('tap');
  act(b?.dataset.v || '');
}

/* the keys, while the arcade is open: true if they are not for the page underneath. In a popup Escape and Enter do what they always do */
export function keys(e: KeyboardEvent) {
  if (!room.open || !$('xmod').hidden) return false;
  if (e.key === 'Escape') ACTS.arcx('');
  return true;
}
