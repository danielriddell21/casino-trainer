/* The short messages that drop from the header and go by themselves. Toasts.svelte draws them. */
import { flushSync } from 'svelte';
import { popMood, popTitle } from './core.ts';

export interface Toast { text: string; mood: string; gold: boolean; long: boolean; out?: boolean; banner?: { days: number; left: number } }
let all = $state.raw<Toast[]>([]);
export const toasts = { get now() { return all } };

function put(t: Toast, ms: number) {
  all = [...all, t];
  flushSync();
  setTimeout(() => { all = all.filter(x => x !== t); flushSync() }, ms);
}

/* the floor manager says it, in the mood that suits the words, so an emoji at the front makes way for him */
export function toast(text: string, { mood = popMood(text), ms = 2800, gold = true } = {}) {
  const says = popTitle(text);
  const long = gold && says.length > 44;
  put({ text: says, mood, gold, long }, long ? 5000 : ms);
}
/* "your streak ends at midnight", a button that starts the warm-up */
export function riskToast(days: number, left: number) {
  const t = { text: '', mood: 'sad', gold: false, long: false, banner: { days, left } };
  put(t, 7400);
  setTimeout(() => document.querySelector('.rbn')?.classList.add('out'), 7000);
}
