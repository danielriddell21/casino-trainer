/* The sound of a card: recordings of real ones, by Kenney (kenney.nl, CC0). There are a few takes of each, so cards dealt in a row don't sound the same.
   sound.ts draws them like every other sound */
import flick1 from './card-sounds/flick-1.mp3?inline';
import flick2 from './card-sounds/flick-2.mp3?inline';
import flick3 from './card-sounds/flick-3.mp3?inline';
import flick4 from './card-sounds/flick-4.mp3?inline';
import snap1 from './card-sounds/snap-1.mp3?inline';
import snap2 from './card-sounds/snap-2.mp3?inline';
import snap3 from './card-sounds/snap-3.mp3?inline';
import { RATE } from './sound-files.ts';

const TAKES: Record<string, string[]> = { deal: [flick1, flick2, flick3, flick4], turn: [snap1, snap2, snap3] };
const CLIP_START = 0.004; // an MP3 begins with silence: the sound starts at the first thing louder than this

interface Clip { sound: AudioBuffer; from: number }

const CLIPS = new Map<string, Clip>();
export const clipOf = (take: string) => CLIPS.get(take);
export const clipNames = Object.entries(TAKES).flatMap(([kind, takes]) => takes.map((_, i) => kind + (i + 1)));

async function clipRead(take: string, file: string, paper: BaseAudioContext) {
  const bytes = Uint8Array.from(atob(file.slice(file.indexOf(',') + 1)), c => c.charCodeAt(0));
  const sound = await paper.decodeAudioData(bytes.buffer);
  const first = sound.getChannelData(0).findIndex(x => Math.abs(x) > CLIP_START);
  CLIPS.set(take, { sound, from: Math.max(first, 0) / RATE });
}

async function clipsRead() {
  const paper = new OfflineAudioContext(1, 1, RATE);
  await Promise.all(Object.entries(TAKES).flatMap(([kind, takes]) => takes.map((file, i) => clipRead(kind + (i + 1), file, paper))));
}

let reading: Promise<void> | undefined;

/* read once. A phone that can't read them plays no card sound, and everything else goes on */
export function clipsReady() {
  reading ??= clipsRead().catch(() => { /* no card sounds */ });
  return reading;
}

const last: Record<string, number> = {};

/* the take to play for a kind of sound: any but the one of last time. Every other sound has only itself */
export function takeOf(kind: string) {
  const takes = TAKES[kind];
  if (!takes) return kind;
  const step = 1 + Math.floor(Math.random() * (takes.length - 1));
  last[kind] = ((last[kind] ?? 0) + step) % takes.length;
  return kind + (last[kind] + 1);
}
