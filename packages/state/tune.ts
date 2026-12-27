/* Which tune plays behind the page that is open. The player (music.ts) and a page's tunes are fetched only when one is first needed, and never while music is switched off */
import { fetched, hook, SET } from './core.ts';
import { ac } from './sound.ts';
import { app } from './state.svelte.ts';

/* a page's tunes: the name of their file, and how to load it */
export interface Tunes { file: string; load: () => Promise<{ TUNES: object }> }

let playing = '';
let from: Tunes = null;
let coming = false;
const learnt = new Set<string>();

/* name: '' for silence */
export function tune(name: string, tunes?: Tunes) {
  playing = SET.mus === 'off' || SET.snd === 'off' ? '' : name;
  from = tunes || from;
  tunePlay();
}

function tunePlay() {
  if (playing && !learnt.has(from.file)) {
    void tuneFetch();
    return;
  }
  const audio = playing && ac();
  if (audio) app.Music.play(playing, audio);
  else app.Music?.stop();
}

async function tuneFetch() {
  if (coming) return;
  coming = true;
  const { file, load } = from;
  try {
    const [{ TUNES }] = await Promise.all([fetched(file, load), fetched('music', () => import('./music.ts'))]);
    app.Music.learn(TUNES);
    learnt.add(file);
  } catch {
    return; // no connection: asked for again on the next screen
  } finally {
    coming = false;
  }
  tunePlay();
}

hook('soundNew', () => { if (app.Music) tunePlay(); });
