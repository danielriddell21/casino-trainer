/* The check page: what the app knows about its updates and its sound, for finding out what goes wrong on one phone. Five taps on the word Settings open it in
   place of the list, so the app that has the fault is the one that answers. Players are never told about it */
import { APPV, BUILD, note, noted, soundBeeps, soundReport } from '@casino/state';
import { update, updateFiles, updateHeld } from './update.svelte.ts';

const TAPS = 5;
const QUICK = 600; // between two taps
const PATIENCE = 8000; // how long one question may take
const KEPT_IN = 'casino-trainer'; // as in sw.js

export const probe = $state({ on: false, report: '' });
let probeTaps = 0;
let probeAt = 0;

export function probeTap() {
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

/* one question: what came back, how long it took, or what went wrong */
async function probeAsk(name: string, ask: () => Promise<string>) {
  const from = performance.now();
  const late = new Promise<string>(done => { setTimeout(done, PATIENCE, 'no answer'); });
  const said = await Promise.race([ask().catch(e => `failed: ${e}`), late]);
  return `${name}: ${said} (${Math.round(performance.now() - from)} ms)`;
}

function probeFiles(files: string[]) {
  const mine = updateFiles();
  return `${files.length} files, ${files.filter(f => !mine.has(f)).length} new`;
}

const probePage = (html: string) => probeFiles(html.match(/assets\/[\w.-]+\.(?:js|css)/g) || []);

async function probeWorker() {
  const at = await navigator.serviceWorker.getRegistration();
  const states = [at?.active, at?.waiting, at?.installing].map(w => w?.state ?? '-').join(' / ');
  return `${states}, in charge: ${navigator.serviceWorker.controller?.state ?? 'none'}`;
}

async function probeAnswer() {
  const answer = await fetch('newest.json');
  return answer.ok ? probeFiles((await answer.json()).files) : `status ${answer.status}`;
}

async function probeKept() {
  const page = await (await caches.open(KEPT_IN)).match('./');
  return page ? probePage(await page.text()) : 'none';
}

async function probeSite() {
  const page = await fetch('./', { cache: 'no-store' });
  return `status ${page.status}, ${page.headers.get('last-modified')}, ${probePage(await page.text())}`;
}

export async function probeRun() {
  probe.report = 'Checking…';
  const asked = await Promise.all([
    probeAsk('Worker (active / waiting / installing)', probeWorker),
    probeAsk('Newest, from the worker', probeAnswer),
    probeAsk('Page kept on the phone', probeKept),
    probeAsk('Page on the site', probeSite),
    probeAsk('Sound', async () => (await soundReport()).join('; ')),
  ]);
  probe.report = [
    `v${APPV} build ${BUILD}, now ${new Date().toString().slice(0, 24)}`,
    `Opened ${new Date(performance.timeOrigin).toTimeString().slice(0, 8)}, hidden: ${document.hidden}`,
    `Home Screen: ${matchMedia('(display-mode: standalone)').matches}, ${navigator.userAgent}`,
    `New version noticed: ${update.ready}, pill: ${update.pill ? 'showing' : updateHeld() || 'free to show'}`,
    ...asked,
    '',
    ...noted.toReversed(),
  ].join('\n');
}

/* one of the three ways to start a sound, straight from the tap: listen for which are heard */
export function probeBeep({ name, play }: (typeof soundBeeps)[number]) {
  note(`beep ${name}`);
  void play();
}

export function init() {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  note(`--- opened v${APPV} build ${BUILD}, ${entry?.type}`);
  document.addEventListener('visibilitychange', () => note(document.hidden ? 'hidden' : 'visible'));
  window.addEventListener('pageshow', e => note(`pageshow${e.persisted ? ', kept' : ''}`));
  window.addEventListener('pagehide', () => note('pagehide'));
  navigator.serviceWorker?.addEventListener('controllerchange', () => note('new worker in charge'));
}
