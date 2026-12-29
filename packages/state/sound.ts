/* Sound effects, made on the phone but for the cards (card-clips.ts): the audio itself, when it may play, and every sound by name (sfx). They play through Web Audio, and on iPhone and iPad as
   files: sound-files.ts says why */
import { clipNames, clipOf, clipsReady, takeOf } from './card-clips.ts';
import { SET, fire } from './core.ts';
import { factYes, note, type Facts } from './log.ts';
import { fileDraw, fileLoad, filePlay, filePlayNext, filesRefused, filesSay, filesTakeOver, fileStop, goesSilent, onFiles, playersMake, rollPlayer, tunePlayer } from './sound-files.ts';

let AC: AudioContext | null = null;
let PAPER: BaseAudioContext; // what a sound is being drawn on

/* playback: heard with the phone on silent. After a long time away iPhone can forget that, while Safari thinks it is still set and doesn't send it again
   (WebKit's RemoteAudioSession::setCategory). So it is set to something else first */
function playOnSilent() {
  try {
    if (navigator.audioSession) {
      for (const type of ['ambient', 'playback']) navigator.audioSession.type = type;
    }
  } catch (e) {
    /* older iPhone: obeys the ringer switch */
  }
}

function goOn(audio: AudioContext) {
  if (audio.state !== 'running') {
    audio.resume().catch(() => {
      /* closed, or not allowed before a tap */
    });
  }
}

let soundCount = 0; // how many sounds this page has made, for the log

export function ac() {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    playOnSilent();
    const fresh = new C();
    const name = `sound ${++soundCount}`;
    fresh.addEventListener('statechange', () => {
      note(`${name} ${fresh.state}`);
      if ((fresh.state as string) === 'interrupted') soundGone();
    });
    note(`${name} made`);
    AC = fresh;
  }
  goOn(AC);
  return AC;
}

function sndOn() {
  return SET.snd !== 'off';
}

/* f: hertz, sliding to f2 if there is one. t: when. d: seconds. g: how loud */
function tone(f: number, t: number, d: number, g: number, type?: OscillatorType, f2?: number) {
  const a = PAPER;
  const o = a.createOscillator();
  const v = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(g, t + 0.005);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(v).connect(a.destination);
  o.start(t);
  o.stop(t + d + 0.02);
}

let NB: AudioBuffer | null = null;

function noiseBuf() {
  if (!NB) {
    const a = PAPER;
    NB = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = NB.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return NB;
}

function noise(t: number, d: number, g: number, ftype: BiquadFilterType, f: number, q: number) {
  const a = PAPER;
  const s = a.createBufferSource();
  const fl = a.createBiquadFilter();
  const v = a.createGain();
  s.buffer = noiseBuf();
  fl.type = ftype || 'bandpass';
  fl.frequency.value = f || 3000;
  fl.Q.value = q || 1;
  v.gain.setValueAtTime(g, t);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl).connect(v).connect(a.destination);
  s.start(t, Math.random() * 0.5);
  s.stop(t + d + 0.02);
}

/* a recording, as it is */
function clip(take: string, t: number) {
  const found = clipOf(take);
  if (!found) return;
  const a = PAPER;
  const s = a.createBufferSource();
  s.buffer = found.sound;
  s.connect(a.destination);
  s.start(t, found.from);
}

/* before the first tap a phone holds every sound back and plays it late, so there are none until then */
const untouched = () => navigator.userActivation?.hasBeenActive === false;

/* every sound by name, from t seconds on */
function sfxDraw(kind: string, on: BaseAudioContext, t: number) {
  PAPER = on;
  switch (kind) {
    case 'tap':
      noise(t, 0.02, 0.08, 'bandpass', 2500, 2);
      break;
    case 'chip':
      noise(t, 0.03, 0.35, 'bandpass', 2600, 3);
      noise(t + 0.035, 0.03, 0.22, 'bandpass', 3200, 3);
      break;
    case 'coin':
      tone(1760, t, 0.09, 0.12);
      tone(2640, t + 0.01, 0.07, 0.06);
      break;
    case 'hold':
      tone(330, t, 0.15, 0.15, 'triangle');
      break;
    case 'bounce':
      noise(t, 0.05, 0.35, 'lowpass', 1400, 1);
      tone(320, t, 0.07, 0.18, 'sine', 140);
      break;
    case 'tick':
      noise(t, 0.015, 0.18, 'bandpass', 4200, 4);
      break;
    case 'land':
      noise(t, 0.04, 0.3, 'lowpass', 1200, 1);
      tone(120, t, 0.22, 0.35, 'sine', 70);
      break;
    case 'good':
      tone(880, t, 0.1, 0.14);
      tone(1320, t + 0.09, 0.14, 0.14);
      break;
    case 'bad':
      tone(220, t, 0.22, 0.14, 'triangle', 170);
      break;
    case 'win':
      [660, 880, 1320].forEach((f, i) => {
        tone(f, t + i * 0.09, 0.18, 0.13);
      });
      break;
    case 'big':
      [523, 659, 784, 1047, 1319].forEach((f, i) => {
        tone(f, t + i * 0.08, 0.25, 0.12);
      });
      noise(t + 0.4, 0.3, 0.05, 'highpass', 6000, 1);
      break;
    case 'lose':
      tone(196, t, 0.3, 0.14, 'triangle', 147);
      break;
    case 'rain':
      [0, 0.12, 0.25, 0.4, 0.55, 0.7].forEach((d, i) => {
        tone(1500 + (i % 3) * 400, t + d, 0.08, 0.08);
      });
      break;
    case 'confetti':
      noise(t, 0.08, 0.3, 'highpass', 3000, 1);
      [880, 1175, 1568].forEach((f, i) => {
        tone(f, t + 0.05 + i * 0.06, 0.12, 0.1);
      });
      break;
    case 'sparks':
      [0, 0.05, 0.1, 0.16, 0.22].forEach((d, i) => {
        noise(t + d, 0.02, 0.22, 'bandpass', 5000 + i * 400, 6);
      });
      break;
    case 'fireworks':
      [0, 0.5, 1].forEach(d => {
        noise(t + d, 0.25, 0.4, 'lowpass', 900, 1);
        noise(t + d + 0.12, 0.35, 0.12, 'highpass', 4000, 1);
      });
      break;
    case 'snap':
      noise(t, 0.05, 0.3, 'bandpass', 2200, 0.8);
      noise(t, 0.09, 0.14, 'lowpass', 900, 1);
      break;
    case 'chips':
      [0, 0.06, 0.13, 0.19, 0.24].forEach((d, i) => {
        noise(t + d, 0.03, 0.3 - i * 0.03, 'bandpass', 2400 + i * 300, 3);
      });
      break;
    /* the band of Double Time, all quieter than an answer */
    case 'kick':
      tone(130, t, 0.16, 0.3, 'sine', 45);
      break;
    case 'clap':
      noise(t, 0.09, 0.12, 'bandpass', 1700, 1.2);
      break;
    case 'hat':
      noise(t, 0.03, 0.05, 'highpass', 7000, 1);
      break;
    case 'bass0':
      tone(220, t, 0.2, 0.12, 'triangle');
      break;
    case 'bass1':
      tone(174.6, t, 0.2, 0.14, 'triangle');
      break;
    case 'bass2':
      tone(261.6, t, 0.2, 0.11, 'triangle');
      break;
    case 'bass3':
      tone(196, t, 0.2, 0.13, 'triangle');
      break;
    default:
      clip(kind, t);
  }
}

const LONGEST = 1.6; // seconds, the fireworks
const FILES = new Map<string, Promise<string>>(); // each sound is drawn once

async function sfxDraws(kind: string) {
  if (clipNames.includes(kind)) await clipsReady();
  return fileDraw(LONGEST, paper => sfxDraw(kind, paper, 0));
}

function sfxDrawn(kind: string) {
  const file = FILES.get(kind) || sfxDraws(kind);
  FILES.set(kind, file);
  return file;
}

async function sfxFile(kind: string) {
  filePlayNext(await sfxDrawn(kind));
}

/* the sounds of play, loaded before they are asked for. One that comes in quick turns has more than one player */
const READY = ['chip', 'chip', 'chip', ...clipNames, 'tick', 'tick', 'bounce', 'bounce', 'coin', 'coin', 'chips', 'land', 'win'];

async function sfxReady() {
  for (const kind of READY) fileLoad(await sfxDrawn(kind));
}

export function sfx(kind: string, force?: boolean) {
  if (untouched() || (!force && !sndOn())) return;
  try {
    const take = takeOf(kind);
    if (onFiles()) {
      void sfxFile(take);
      return;
    }
    const a = ac();
    if (a) sfxDraw(take, a, a.currentTime + 0.005);
  } catch {
    /* the phone can't play it: the game goes on without */
  }
}

/* the ball going round for d seconds */
function rollDraw(a: BaseAudioContext, t: number, d: number) {
  PAPER = a;
  const s = a.createBufferSource();
  const fl = a.createBiquadFilter();
  const v = a.createGain();
  s.buffer = noiseBuf();
  s.loop = true;
  fl.type = 'bandpass';
  fl.Q.value = 2.5;
  fl.frequency.setValueAtTime(1700, t);
  fl.frequency.exponentialRampToValueAtTime(500, t + d);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(0.09, t + 0.15);
  v.gain.setValueAtTime(0.09, t + d * 0.4);
  v.gain.exponentialRampToValueAtTime(0.02, t + d);
  s.connect(fl).connect(v).connect(a.destination);
  s.start(t);
  return { s, v };
}

let ROLL: { s: AudioBufferSourceNode; v: GainNode } | null = null;
let rollLast = '';
let rolls = 0; // the ball that a file was drawn for may have landed by the time it is ready

async function rollFile(d: number) {
  const mine = ++rolls;
  const file = await fileDraw(d, paper => rollDraw(paper, 0, d));
  const on = rollPlayer();
  if (mine === rolls && on) filePlay(on, file);
  URL.revokeObjectURL(rollLast);
  rollLast = file;
}

export function rollStart(d: number) {
  if (!sndOn()) return;
  try {
    if (onFiles()) {
      void rollFile(d);
      return;
    }
    const a = ac();
    if (a) ROLL = rollDraw(a, a.currentTime, d);
  } catch { /* no rolling sound: the spin goes on without it */ }
}
export function rollStop() {
  rolls++;
  fileStop(rollPlayer());
  if (!ROLL || !AC) return;
  try {
    const t = AC.currentTime;
    ROLL.v.gain.cancelScheduledValues(t);
    ROLL.v.gain.setValueAtTime(ROLL.v.gain.value, t);
    ROLL.v.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    ROLL.s.stop(t + 0.15);
  } catch { /* already stopped */ }
  ROLL = null;
}

/* what the music plays on: Web Audio, or a player of its own */
export const tuneOn = () => (onFiles() ? tunePlayer() : ac());

/* iPhone takes the sound away when the app is left. What comes back may say it runs, even with its clock moving, and still play nothing, so it can't be
   checked. The first tap after coming back makes a new one instead, and so does switching Sounds on.
   iPhone doesn't always say the app was left either: a beat that stopped for a while tells too, and a touch means the app is on screen, whatever the page says */
const BEAT = 1000;
const MISSED = 3000;
let soundLeft = false; // the app was left since this sound was made
let away = false;
let beatAt = Date.now();

export const soundAway = () => away;

function beat() {
  const now = Date.now();
  if (now - beatAt > MISSED) {
    soundGone();
    note(`no beat for ${Math.round((now - beatAt) / 1000)} s`);
  }
  beatAt = now;
}

/* the files are drawn now, so they are ready at the first tap */
function soundGone() {
  soundLeft = true;
  if (goesSilent) filesTakeOver();
  if (onFiles()) READY.forEach(sfxDrawn);
}

function leftOrBack() {
  soundGone();
  away = document.hidden;
}

const soundClose = (old: AudioContext | null) => { old?.close().catch(() => { /* already gone */ }); };

/* only from a tap: a phone lets no other new sound play. fire('soundNew'): whoever keeps something playing starts it again on the new one */
export function soundRenew() {
  soundLeft = false;
  if (goesSilent) filesTakeOver();
  const old = AC;
  if (onFiles()) {
    AC = null;
    ROLL = null;
    soundClose(old);
    playOnSilent();
    playersMake();
    note('players made');
    void sfxReady();
    fire('soundNew');
    return;
  }
  if (!old) return;
  note('sound renewed');
  AC = null;
  ROLL = null;
  ac();
  fire('soundNew');
  soundClose(old);
}

const LOOK = 300;
const RUNS_BY = 1000; // a busy phone may take a while to start it
let looking = false;

/* after a tap Web Audio should run and its clock move. If not, files take over at the next tap */
async function soundLook() {
  const audio = AC;
  if (!audio || looking || onFiles() || !sndOn()) return;
  looking = true;
  const from = audio.currentTime;
  await new Promise(done => { setTimeout(done, RUNS_BY); });
  looking = false;
  if (audio !== AC || document.hidden || !sndOn() || (audio.state === 'running' && audio.currentTime > from)) return;
  filesTakeOver();
  soundGone();
}

/* ---- for the check on the back of the player card: what the sound says about itself, and four ways to start one, to find which an iPhone still plays */

export async function soundReport() {
  const session = navigator.audioSession;
  const facts: Facts = [
    ['Setting', SET.snd || 'on'],
    ['App was left', factYes(soundLeft)],
    ['Away now', factYes(away)],
    ['Page hidden', factYes(document.hidden)],
    ['Session', session ? `${session.type}, ${session.state}` : 'none'],
  ];
  if (onFiles()) return [...facts, ...filesSay()];
  const audio = AC;
  if (!audio) return [...facts, ['Web Audio', 'no sound yet']] as Facts;
  const from = audio.currentTime;
  await new Promise(done => { setTimeout(done, LOOK); });
  return [...facts, ['Web Audio', `${audio.state}, ${audio.sampleRate} Hz, clock ${from.toFixed(2)} then ${audio.currentTime.toFixed(2)}`]] as Facts;
}

const BEEP_LATER = 1500;

/* as the app does, the same without a tap of its own, a new Web Audio, and Web Audio sent through a player: if that is heard after the app was left, it could
   replace the files, as it starts sooner */
export const soundBeeps: { name: string; about: string; play: () => void }[] = [
  { name: 'A', about: 'As the app plays', play: () => sfx('win', true) },
  { name: 'B', about: 'A moment later', play: () => { setTimeout(sfx, BEEP_LATER, 'win', true); } },
  {
    name: 'C',
    about: 'New Web Audio',
    play: () => {
      const audio = new AudioContext();
      goOn(audio);
      sfxDraw('win', audio, 0);
      setTimeout(() => { void audio.close(); }, BEEP_LATER);
    },
  },
  {
    name: 'D',
    about: 'Streamed',
    play: () => {
      const audio = new AudioContext();
      goOn(audio);
      const out = audio.createMediaStreamDestination();
      const beep = audio.createOscillator();
      const loud = audio.createGain();
      loud.gain.value = 0.2;
      beep.connect(loud).connect(out);
      beep.start();
      const on = new Audio();
      on.srcObject = out.stream;
      filePlay(on, '');
      setTimeout(() => {
        on.srcObject = null;
        void audio.close();
      }, BEEP_LATER);
    },
  },
];

/* what this area listens for, once the page is there */
export function init() {
  void clipsReady();
  document.addEventListener('visibilitychange', leftOrBack);
  window.addEventListener('pageshow', e => {
    if (e.persisted) leftOrBack();
  });
  setInterval(beat, BEAT);
  const session = navigator.audioSession;
  if (session) session.onstatechange = () => note(`session ${session.state}`);
  const tapped = () => {
    beat();
    if ((soundLeft || filesRefused()) && sndOn()) soundRenew();
    void soundLook();
  };
  /* a finger's touch only counts as leave to play once it lifts, and for files only in these two */
  for (const lifts of goesSilent ? ['touchend', 'click'] : ['pointerup']) document.addEventListener(lifts, tapped, { capture: true });
  document.addEventListener(
    'pointerdown',
    () => {
      away = false;
      if (sndOn() && !onFiles()) ac();
    },
    { capture: true },
  );
}
