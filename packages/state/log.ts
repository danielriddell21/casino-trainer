/* What the app noted as it ran, for the check page (apps/shell/probe.svelte.ts). The last lines stay on the phone, so they show when it was opened before.
   The key is no ct_ one: it is no progress, and never goes with a progress code */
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
