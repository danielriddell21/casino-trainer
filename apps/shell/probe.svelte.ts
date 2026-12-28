/* The debug screen: what the app knows about its updates, its sound and the phone it is on, for finding out what goes wrong on one phone. Five taps on the word Settings
   open it in place of the list, so the app that has the fault is the one that answers. Players are never told about it.
   What it says is copied and sent on, so no names, table codes or notification addresses */
import { APPV, BUILD, note, noted, soundBeeps } from '@casino/state';
import { areasNow, areaStarted, type AreaNow } from './probe-areas.ts';

const TAPS = 5;
const QUICK = 600; // between two taps

export const probe = $state({ on: false, busy: false, at: '', areas: [] as AreaNow[], log: [] as string[] });
let probeTaps = 0;
let probeAt = 0;

export function probeTap() {
  if (probe.on) return;
  probeTaps = Date.now() - probeAt < QUICK ? probeTaps + 1 : 1;
  probeAt = Date.now();
  if (probeTaps < TAPS) return;
  probeTaps = 0;
  probe.on = true;
  void probeRun();
}

export function probeClose() {
  probe.on = false;
}

/* what the last check found stays while it checks again */
export async function probeRun() {
  probe.busy = true;
  probe.areas = await areasNow();
  probe.log = noted.toReversed();
  probe.at = new Date().toString().slice(0, 24);
  probe.busy = false;
}

export function probeVerdict() {
  if (probe.busy) return 'Checking…';
  const bad = probe.areas.filter(a => a.state === 'bad').length;
  if (!bad) return 'No problems';
  return bad > 1 ? `${bad} problems` : '1 problem';
}

/* everything on the screen, as text */
export function probeText() {
  const marks = { bad: 'PROBLEM: ', ok: '', '': '' };
  return [
    `v${APPV} build ${BUILD}, checked ${probe.at}, opened ${new Date(performance.timeOrigin).toTimeString().slice(0, 8)}`,
    ...probe.areas.flatMap(a => ['', `${a.name}: ${marks[a.state]}${a.line}`, ...a.facts.map(([name, said]) => `  ${name}: ${said}`)]),
    '',
    'Log, newest first:',
    ...probe.log,
  ].join('\n');
}

/* one of the three ways to start a sound, straight from the tap: listen for which are heard */
export function probeBeep({ name, play }: (typeof soundBeeps)[number]) {
  note(`beep ${name}`);
  void play();
}

/* the table is there and can be tapped */
export function probeOpened() {
  const ready = Math.round(performance.now());
  areaStarted(ready);
  note(`ready in ${ready} ms`);
}

export function init() {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  note(`--- opened v${APPV} build ${BUILD}, ${entry?.type}`);
  document.addEventListener('visibilitychange', () => note(document.hidden ? 'hidden' : 'visible'));
  window.addEventListener('pageshow', e => note(`pageshow${e.persisted ? ', kept' : ''}`));
  window.addEventListener('pagehide', () => note('pagehide'));
  navigator.serviceWorker?.addEventListener('controllerchange', () => note('new worker in charge'));
}
