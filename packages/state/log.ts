/* What the app noted as it ran, for the debug screen (apps/shell/probe.svelte.ts). The last lines stay on the phone, so they show when it was opened before.
   The keys are no ct_ ones: they are no progress, and never go with a progress code. What is kept here gets copied and sent on, so no names or table codes */
/* one area's answers: what was asked, and what came back */
export type Facts = [string, string][];
export const factYes = (is: boolean) => (is ? 'yes' : 'no');

const KEPT = 'casino_log';
const MOST = 100;
export const noted = notedBefore();

function notedBefore() {
  try {
    return (localStorage.getItem(KEPT) || '').split('\n').filter(Boolean);
  } catch {
    return []; // storage blocked
  }
}

export function note(text: string) {
  noted.push(`${new Date().toTimeString().slice(0, 8)} ${text}`);
  noted.splice(0, noted.length - MOST);
  try {
    localStorage.setItem(KEPT, noted.join('\n'));
  } catch {
    /* a full phone: the lines are kept until the app closes */
  }
}

/* ---- what went wrong, kept apart so that the notes don't push it out */
const WRONG = 'casino_wrong';
const WRONG_MOST = 10;
const WRONG_LONG = 300;
export const wrongs: { at: number; text: string; times: number }[] = wrongBefore();

function wrongBefore() {
  try {
    const kept = JSON.parse(localStorage.getItem(WRONG) || '[]');
    return Array.isArray(kept) ? kept : [];
  } catch {
    return []; // storage blocked, or not readable
  }
}

/* words in quotes go: a browser quotes what it couldn't read, and that may be a player's name. So do table codes in addresses */
function wrongText(what: unknown) {
  const [place] = (what instanceof Error && /[\w-]+\.js:\d+:\d+/.exec(what.stack ?? '')) || [];
  const text = String(what).replace(/"[^"]*(?:"|$)/g, '"…"').replace(/\/t\/\w+/g, '/t/…').slice(0, WRONG_LONG);
  return place ? `${text} (${place})` : text;
}

export function wentWrong(what: unknown) {
  const text = wrongText(what);
  const last = wrongs.at(-1);
  if (last?.text === text) {
    last.at = Date.now();
    last.times++;
  } else {
    wrongs.push({ at: Date.now(), text, times: 1 });
    wrongs.splice(0, wrongs.length - WRONG_MOST);
    note(`went wrong: ${text}`);
  }
  try {
    localStorage.setItem(WRONG, JSON.stringify(wrongs));
  } catch {
    /* a full phone: kept until the app closes */
  }
}

/* from here and not from an init(), to hear what goes wrong while the app is put together. A file that doesn't load has no error, only its element */
window.addEventListener('error', e => wentWrong(e.error ?? e.message ?? `not loaded: ${e.target?.src || e.target?.href}`), { capture: true });
window.addEventListener('unhandledrejection', e => wentWrong(e.reason));

/* ---- how smoothly the season's animation runs. A long gap is the app being away, not a slow frame */
const FRAME_SLOW = 50;
const FRAME_AWAY = 1000;
export const frames = { all: 0, time: 0, slow: 0, worst: 0, sharp: 0 };

/* ms: since the one before. sharp: dots drawn for each point of the screen, which goes down on a phone that can't keep up */
export function frame(ms: number, sharp: number) {
  if (ms > FRAME_AWAY) return;
  frames.all++;
  frames.time += ms;
  if (ms > FRAME_SLOW) frames.slow++;
  frames.worst = Math.max(frames.worst, ms);
  frames.sharp = sharp;
}
