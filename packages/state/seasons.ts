/* The seasons of the year: when each one is on, its file, its hat and what can be won in it. Its file is fetched only while it is on, and joins the app through
   hook() in core.js. What is won is kept all year. */
import { parts } from './parts.ts';
import { $, SET, fetched, fire, ls, saveSet } from './core.ts';
import { app } from './state.svelte.ts';
import type { FloorManager } from './floor-managers.ts';

const SANTAHAT = '<path d="M-28 -24 Q-25 -74 4 -76 Q34 -75 41 -40 Q31 -53 21 -50 Q27 -38 28 -24Z" fill="#cf2433"/>' +
  '<path d="M4 -76 Q34 -75 41 -40 Q31 -53 21 -50 Q17 -62 4 -76Z" fill="#a31825"/>' +
  '<path d="M-20 -34 Q-16 -60 -2 -67" stroke="#fff" stroke-opacity=".22" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#fff">' +
  '<circle cx="-29" cy="-20" r="7.5"/><circle cx="-18" cy="-23" r="8"/><circle cx="-6" cy="-25" r="8"/><circle cx="6" cy="-25" r="8"/>' +
  '<circle cx="18" cy="-23" r="8"/><circle cx="29" cy="-20" r="7.5"/><circle cx="41" cy="-36" r="8.5"/></g>' +
  '<path d="M-34 -16 Q0 -25 34 -16" stroke="#c9d6e6" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
  '<path d="M36 -31 Q42 -27 47 -32" stroke="#c9d6e6" stroke-width="2" fill="none" stroke-linecap="round"/>';
/* id, load: fetches its file
   on: is this date in it
   year: the year it began, so one that runs past New Year counts as the same season
   save: the ct_ key for what has been done in it. crack and day (dates played this season, month*100+date) count towards prizes, y is the year of those dates,
   got the prizes won for good, the rest are its badges
   prizes: what to do, how often, the shop item it unlocks
   shake: shaking the phone does something
   hat: drawn on the equipped floor manager, or '' to leave their own. worn: a drawing its file puts there instead for a while */
type Prize = [does: string, times: number, item: string];
interface Season {
  id: string;
  load: () => Promise<unknown>;
  on: (d: Date) => boolean;
  year: (d: Date) => number;
  save: string;
  prizes: Record<string, Prize>;
  shake: boolean;
  hat: (manager: FloorManager) => string;
  worn: string;
}
const SEASONS: Season[] = [{
  id: 'christmas',
  load: () => fetched('christmas', () => parts.shell.christmas()),
  on: d => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() < 6),
  year: d => d.getFullYear() - (d.getMonth() < 6 ? 1 : 0),
  save: 'ct_xrw',
  prizes: {crack: ['Pull 3 crackers', 3, 'cb.wrap'], day: ['Play 5 days at Christmas', 5, 'felt.ginger']},
  shake: true,
  hat: manager => manager[11].includes('snow') ? '' : SANTAHAT,
  worn: '',
}];
const SEASONSAVED: Record<string, any> = {};
const SEASONSON = new Set<string>(); // the seasons whose file is here, or on its way

/* the season that is on now, if the player wants seasonal effects */
export function seasonNow() {
  return SET.xmas === 'off' ? undefined : SEASONS.find(s => s.on(new Date()));
}
export function seasonOf(id: string) {
  return SEASONS.find(s => s.id === id) as Season;
}
/* starts it, or stops it when it ends or the setting is turned off */
export function seasonApply() {
  const s = seasonNow();
  if (s && !SEASONSON.has(s.id)) {
    SEASONSON.add(s.id);
    s.load().catch(() => SEASONSON.delete(s.id));
  }
  fire('season');
}
export function seasonHat(manager: FloorManager) {
  const s = seasonNow();
  return s ? s.worn || s.hat(manager) : '';
}

/* ---- what has been done and won. The Shop asks in any month */
export function seasonSaved(id: string) {
  SEASONSAVED[id] ||= ls(seasonOf(id).save) || {};
  return SEASONSAVED[id];
}
export function seasonSave(id: string, key: string, value: unknown) {
  seasonSaved(id)[key] = value;
  ls(seasonOf(id).save, seasonSaved(id));
}
function prizeSeason(prize: string) {
  return SEASONS.find(s => prize in s.prizes) as Season;
}
export function prizeRule(prize: string) {
  return prizeSeason(prize).prizes[prize];
}

export function prizeCount(prize: string) {
  const s = prizeSeason(prize);
  const saved = seasonSaved(s.id);
  const done = saved[prize] || 0;
  if (!Array.isArray(done)) return done;
  return saved.y === s.year(new Date()) ? done.length : 0;
}
export function prizeWon(prize: string) {
  return (seasonSaved(prizeSeason(prize).id).got || []).includes(prize);
}

/* ---- shaking the phone. iPhone forgets it gave permission every time the app closes, so there the switch is off at each start and only turning it on asks:
   never ask by itself. SHAKEOK: allowed this visit */

export function shakeAsks() {
  return !!window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission === 'function';
}
export function shakeOn() {
  return SET.xshk !== 'off' && (app.SHAKEOK || !shakeAsks());
}

/* what this area listens for, once the page is there */
export function init() {
$('s_xshk').onchange = () => {
  SET.xshk = $('s_xshk').value;
  saveSet();
  if (SET.xshk === 'on') fire('shakeWanted');
};
}
