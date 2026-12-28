/* The rows of the debug screen (probe.svelte.ts): what each area is asked, and how its answers are judged. bad is a problem, ok is fine, and '' only tells */
import { app, APPV, BUILD, factYes, soundReport, wrongs, type Facts } from '@casino/state';
import { pushReport } from './daily.ts';
import { phoneDrawn, phoneReport, phoneSnow, phoneStorage } from './probe-phone.ts';
import { update, updateFiles, updateHeld } from './update.svelte.ts';

const PATIENCE = 8000; // how long one question may take
const KEPT_IN = 'casino-trainer'; // as in sw.js
const WRONG_OLD = 864e5;
const SLOW_START = 3000;
const SLOW_DRAWN = 25; // frames a second. Low Power Mode draws 30, which is no fault

type Said = Record<string, string>;
type Verdict = ['bad' | 'ok' | '', string];
interface Area {
  name: string;
  ask: () => Facts | Promise<Facts>;
  judge: (said: Said) => Verdict;
}
export interface AreaNow {
  name: string;
  state: Verdict[0];
  line: string;
  facts: Facts;
}

/* one question: what came back and how long it took, or what went wrong */
async function areaAsk<T>(ask: () => T | Promise<T>): Promise<[T | string, number]> {
  const from = performance.now();
  const late = new Promise<string>(done => { setTimeout(done, PATIENCE, 'no answer'); });
  const said = await Promise.race([Promise.resolve().then(ask).catch(e => `failed: ${e}`), late]);
  return [said, Math.round(performance.now() - from)];
}

async function areaFact(name: string, ask: () => Promise<string>): Promise<Facts[number]> {
  const [said, ms] = await areaAsk(ask);
  return [name, `${said} (${ms} ms)`];
}

/* ---- updates */
function areaFiles(files: string[]) {
  const mine = updateFiles();
  return `${files.length} files, ${files.filter(f => !mine.has(f)).length} new`;
}

const areaPage = (html: string) => areaFiles(html.match(/assets\/[\w.-]+\.(?:js|css)/g) || []);

async function areaWorker() {
  const at = await navigator.serviceWorker.getRegistration();
  return [at?.active, at?.waiting, at?.installing].map(w => w?.state ?? '-').join(' / ');
}

async function areaAnswer() {
  const answer = await fetch('newest.json');
  return answer.ok ? areaFiles((await answer.json()).files) : `status ${answer.status}`;
}

async function areaKept() {
  const page = await (await caches.open(KEPT_IN)).match('./');
  return page ? areaPage(await page.text()) : 'none';
}

async function areaSite() {
  const page = await fetch('./', { cache: 'no-store' });
  return `status ${page.status}, ${page.headers.get('last-modified')}, ${areaPage(await page.text())}`;
}

async function areaUpdates(): Promise<Facts> {
  return [
    ['Version', `${APPV}, build ${BUILD}`],
    ...await Promise.all([
      areaFact('Updater (active / waiting / installing)', areaWorker),
      areaFact('Newest, from the updater', areaAnswer),
      areaFact('Page kept on the phone', areaKept),
      areaFact('Page on the site', areaSite),
    ]),
    ['Updater in charge', navigator.serviceWorker?.controller?.state ?? 'none'],
    ['New version noticed', factYes(update.ready)],
    ['Update message', update.pill ? 'showing' : updateHeld() || 'free to show'],
  ];
}

function areaUpdatesJudge(said: Said): Verdict {
  if (said['Updater in charge'] === 'none') return ['bad', 'The updater isn’t running'];
  if (!said['Newest, from the updater'].includes(' files, ')) return ['bad', 'The updater doesn’t answer'];
  if (said['New version noticed'] === 'yes') return ['ok', 'A new version is ready'];
  if (!said['Page on the site'].startsWith('status 200')) return ['bad', 'The site doesn’t answer'];
  return said['Page on the site'].includes(' 0 new') ? ['ok', 'On the newest version'] : ['', 'A newer version is on the site'];
}

/* ---- the rest */
const areaTime = (at: number) => new Date(at).toString().slice(4, 24);

function areaWrongs(): Facts {
  return wrongs.map(w => [areaTime(w.at), w.text + (w.times > 1 ? ` (${w.times} times)` : '')] as Facts[number]).toReversed();
}

/* an old one stays in the list, but is no problem of today */
function areaWrongsJudge(): Verdict {
  const last = wrongs.at(-1);
  if (!last) return ['ok', 'Nothing noted'];
  const at = areaTime(last.at);
  const day = at.slice(0, 11) === areaTime(Date.now()).slice(0, 11) ? '' : ` on ${at.slice(0, 6)}`;
  const line = `${wrongs.length} ${wrongs.length > 1 ? 'errors' : 'error'}, last${day} at ${at.slice(12, 17)}`;
  return [Date.now() - last.at < WRONG_OLD ? 'bad' : '', line];
}

function areaRemindersJudge(said: Said): Verdict {
  if (said['Can have them'] === 'no') return ['', 'Not available here'];
  if (said.Allowed !== 'granted') return ['', said.Allowed === 'denied' ? 'Not allowed on this phone' : 'Never turned on'];
  if (said['Signed up'] === 'no') return ['bad', 'Allowed, but not signed up'];
  return said.Server === 'status 200' ? ['ok', 'Allowed and signed up'] : ['bad', 'The server doesn’t answer'];
}

function areaSoundJudge(said: Said): Verdict {
  if (said.Setting === 'off') return ['', 'Turned off in Settings'];
  return said['Refused by the phone'] === 'yes' ? ['bad', 'The phone refused to play'] : ['ok', 'Ready to play'];
}

function areaStorageJudge(said: Said): Verdict {
  if (said['Takes a save'] !== 'yes') return ['bad', 'Can’t keep your save'];
  return said['Safe from clearing'] === 'yes' ? ['ok', `${said.Used}, safe from clearing`] : ['', `${said.Used}, the phone may clear it`];
}

function areaSpeedJudge(said: Said): Verdict {
  const start = Number.parseInt(said['This opening'], 10);
  const slow = start > SLOW_START || Number.parseInt(said['Drawing now'], 10) < SLOW_DRAWN;
  return [slow ? 'bad' : 'ok', `Opened in ${(start / 1000).toFixed(1)} s, ${said['Drawing now']}`];
}

function areaFriendsJudge(said: Said): Verdict {
  return said.Server === 'answers' ? ['ok', 'Server answers'] : ['bad', 'The server doesn’t answer'];
}

function areaPhoneJudge(said: Said): Verdict {
  return said.Online === 'yes' ? ['', `${said.System}, ${said['Opened from']}`] : ['bad', 'No connection'];
}

let areaStart = 0; // how long this opening took, in ms
export function areaStarted(ms: number) {
  areaStart = ms;
}

const AREAS: Area[] = [
  { name: 'Reminders', ask: pushReport, judge: areaRemindersJudge },
  { name: 'Went wrong', ask: areaWrongs, judge: areaWrongsJudge },
  { name: 'Updates', ask: areaUpdates, judge: areaUpdatesJudge },
  { name: 'Sound', ask: soundReport, judge: areaSoundJudge },
  { name: 'Storage', ask: phoneStorage, judge: areaStorageJudge },
  { name: 'Speed', ask: async () => [['This opening', `${areaStart} ms`], ['Drawing now', await phoneDrawn()], ...phoneSnow()], judge: areaSpeedJudge },
  { name: 'Friends tables', ask: async () => app.Friends?.report() ?? [['Server', 'not asked: the file isn’t loaded']], judge: areaFriendsJudge },
  { name: 'Phone', ask: phoneReport, judge: areaPhoneJudge },
];

async function areaNow({ name, ask, judge }: Area): Promise<AreaNow> {
  const [said, ms] = await areaAsk(ask);
  if (typeof said === 'string') return { name, state: 'bad', line: 'Couldn’t be checked', facts: [['Answer', said]] };
  const [state, line] = judge(Object.fromEntries(said));
  return { name, state, line, facts: [...said, ['Checked in', `${ms} ms`]] };
}

/* every area, problems first */
export async function areasNow() {
  const all = await Promise.all(AREAS.map(areaNow));
  return [...all.filter(a => a.state === 'bad'), ...all.filter(a => a.state !== 'bad')];
}
