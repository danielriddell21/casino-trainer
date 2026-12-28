/* Sounds as sound files: what every sound and tune falls back on when Web Audio fails. On iPhone and iPad it can go silent after another app was open: it says it runs,
   its clock moves, and nothing is heard, from new ones too, until the app is closed. Files still play, so then each sound is drawn once into a file on the phone, and played from that.
   A file starts a little later than Web Audio, so that always comes first. sound.ts sees when to fall back: there once the app was left, as nothing else tells,
   and anywhere when Web Audio doesn't run after a tap. Only Apple's browsers have `standalone`, and a Mac has no touch */
import { factYes, note, type Facts } from './log.ts';

export const goesSilent = navigator.standalone !== undefined && navigator.maxTouchPoints > 0;
let tookOver = false;

export const onFiles = () => tookOver;

/* from now on, until the app is closed */
export function filesTakeOver() {
  if (tookOver) return;
  tookOver = true;
  note('sounds are files from now on');
}

export const RATE = 44100;
const PLAYERS = 20; // sounds at the same time
const QUIET = 0.0005; // what is under this at the end of a drawing is cut off
const SHORTEST = 0.25; // seconds: the shortest sounds are a hundredth, which a player may skip
const HEAD = 44; // bytes before the sound in a WAV file

/* the bytes of a WAV file. loud: how much of the drawing's own loudness is kept */
function wav(drawn: AudioBuffer, frames: number, loud: number) {
  const channels = Array.from({ length: drawn.numberOfChannels }, (_, c) => drawn.getChannelData(c));
  const size = channels.length * 2;
  const file = new DataView(new ArrayBuffer(HEAD + frames * size));
  const word = (at: number, letters: string) => {
    for (let i = 0; i < letters.length; i++) file.setUint8(at + i, letters.charCodeAt(i));
  };
  word(0, 'RIFF');
  file.setUint32(4, HEAD - 8 + frames * size, true);
  word(8, 'WAVEfmt ');
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true);
  file.setUint16(22, channels.length, true);
  file.setUint32(24, drawn.sampleRate, true);
  file.setUint32(28, drawn.sampleRate * size, true);
  file.setUint16(32, size, true);
  file.setUint16(34, 16, true);
  word(36, 'data');
  file.setUint32(40, frames * size, true);
  const sound = new Int16Array(file.buffer, HEAD);
  channels.forEach((channel, c) => {
    for (let i = 0; i < frames; i++) sound[i * channels.length + c] = Math.max(-1, Math.min(1, channel[i] * loud)) * 32767;
  });
  return file.buffer;
}

export function fileOf(drawn: AudioBuffer, loud = 1, frames = drawn.length) {
  return URL.createObjectURL(new Blob([wav(drawn, frames, loud)], { type: 'audio/wav' }));
}

/* draws a sound of at most so many seconds into a file, without the silence after it. Nothing drawn, no file */
export async function fileDraw(seconds: number, draw: (paper: OfflineAudioContext) => void) {
  const paper = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);
  draw(paper);
  const drawn = await paper.startRendering();
  const last = drawn.getChannelData(0).findLastIndex(x => Math.abs(x) > QUIET);
  return last < 0 ? '' : fileOf(drawn, 1, Math.max(last + 1, SHORTEST * RATE));
}

/* a tune's first bars play on one while the rest is drawn, and the whole of it on the other */
export type TunePlayers = [opening: HTMLAudioElement, whole: HTMLAudioElement];

/* ---- the players. A phone lets one play later on its own only once a tap has loaded it, so they are made in a tap and used again and again */
let players: HTMLAudioElement[] = []; // the one that played longest ago first
let rolling: HTMLAudioElement | undefined; // the ball
let tuning: TunePlayers | undefined; // the music
let refused = false;
let took = 0; // milliseconds the last one needed to start

export const filesRefused = () => refused;
export const tunePlayer = () => tuning;
export const rollPlayer = () => rolling;

function player() {
  const made = new Audio();
  made.preload = 'auto';
  made.load();
  return made;
}

/* it goes back to its start as it ends, so it is ready for the next time */
function playerAgain() {
  const made = player();
  made.addEventListener('ended', () => { made.currentTime = 0; });
  return made;
}

export function playersMake() {
  refused = false;
  fileStop(rolling);
  tuning?.forEach(fileStop);
  players = Array.from({ length: PLAYERS }, playerAgain);
  rolling = player();
  tuning = [player(), player()];
}

export function filePlay(on: HTMLAudioElement, file: string) {
  if (file && on.src !== file) on.src = file;
  const asked = performance.now();
  on.play().then(() => {
    took = Math.round(performance.now() - asked);
  }, (e: Error) => {
    if (e.name === 'AbortError') return; // stopped, or given another sound, before it began
    refused = true;
    note(`file refused: ${e.name}`);
  });
}

/* on a free player that has it loaded already, which starts at once, or the one that played longest ago */
export function filePlayNext(file: string) {
  if (!file || !players.length) return;
  const free = players.filter(p => p.paused);
  const on = free.find(p => p.src === file) || free[0] || players[0];
  players = [...players.filter(p => p !== on), on];
  if (!on.paused) on.currentTime = 0;
  filePlay(on, file);
}

/* loaded into a player that has nothing yet, before it is asked for */
export function fileLoad(file: string) {
  const empty = players.find(p => !p.hasAttribute('src'));
  if (empty) empty.src = file;
}

/* with no file left in it, it doesn't stay on the lock screen as something to play */
export function fileStop(on: HTMLAudioElement | undefined) {
  if (!on?.hasAttribute('src')) return;
  on.pause();
  on.removeAttribute('src');
  on.load();
}

export function filesSay(): Facts {
  return [['Players', `${players.length}, ${players.filter(p => !p.paused).length} playing`], ['Last one started in', `${took} ms`], ['Refused by the phone', factYes(refused)]];
}
