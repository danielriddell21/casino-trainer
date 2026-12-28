/* What the check page (probe.svelte.ts) says about the phone: which one it is, its storage, and how fast it draws */
import { frames, SET } from '@casino/state';

const MB = 1e6;
const KB = 1e3;
const LOOKS = 1000; // how long it counts frames for

/* from iOS 26 on, Safari always says iOS 18 in its name, and an app on the Home Screen doesn't give Safari's own version either. What it can draw tells them
   apart: anchor-name came with iOS 26 */
function phoneSystem() {
  const name = navigator.userAgent;
  const [, says, part] = /iPhone OS (\d+)_(\d+)/.exec(name) || [];
  if (!says) return 'not an iPhone';
  const safari = /Version\/([\d.]+)/.exec(name)?.[1];
  if (safari && Number.parseInt(safari, 10) > Number(says)) return `iOS ${safari}`;
  return says === '18' && CSS.supports('anchor-name: --a') ? 'iOS 26 or later' : `iOS ${says}.${part}`;
}

/* the space the notch and the home bar take: top, right, bottom, left */
function phoneEdges() {
  const box = document.createElement('i');
  box.style.cssText = 'position:fixed;visibility:hidden;padding:'
    + ['top', 'right', 'bottom', 'left'].map(side => `env(safe-area-inset-${side})`).join(' ');
  document.body.append(box);
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(box);
  box.remove();
  return [paddingTop, paddingRight, paddingBottom, paddingLeft].map(Number.parseFloat).join(' ');
}

export function phoneReport() {
  const home = matchMedia('(display-mode: standalone)').matches;
  return [
    `Phone: ${phoneSystem()}, opened from ${home ? 'the Home Screen' : 'a browser tab'}, online: ${navigator.onLine}`,
    `Screen ${screen.width}x${screen.height} at ${devicePixelRatio}, app ${innerWidth}x${innerHeight}, edges ${phoneEdges()}`,
    `Animations ${SET.anim}, Reduce Motion: ${matchMedia('(prefers-reduced-motion:reduce)').matches}, text ${SET.text}`,
    navigator.userAgent,
  ];
}

/* whether the phone takes a save at all */
function phoneSaves() {
  try {
    localStorage.setItem('casino_try', '1');
    localStorage.removeItem('casino_try');
    return 'yes';
  } catch (e) {
    return `no, ${(e as Error).name}`;
  }
}

export async function phoneStorage() {
  const safe = await navigator.storage.persisted();
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  const save = Object.entries(localStorage).reduce((sum, [key, value]) => sum + (key.startsWith('ct_') ? key.length + value.length : 0), 0);
  return `${(usage / MB).toFixed(1)} MB used of ${Math.round(quota / MB)}, your save ${(save / KB).toFixed(1)} KB, `
    + `safe from being cleared: ${safe ? 'yes' : 'no'}, takes a save: ${phoneSaves()}`;
}

/* frames in a second, with the check page open. Low Power Mode halves them */
export async function phoneDrawn() {
  const from = performance.now();
  let count = 0;
  let now = from;
  while (now - from < LOOKS) {
    now = await new Promise<number>(requestAnimationFrame);
    count++;
  }
  return `${Math.round(count * 1000 / (now - from))} frames a second`;
}

/* the snow, since the app opened */
export function phoneSnow() {
  if (!frames.all) return 'Snow: not running';
  const rate = Math.round(frames.all * 1000 / frames.time);
  return `Snow: ${rate} frames a second over ${Math.round(frames.time / 1000)} s, ${frames.slow} of ${frames.all} slow, `
    + `longest ${Math.round(frames.worst)} ms, sharpness ${frames.sharp}`;
}
