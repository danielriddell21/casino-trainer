/* Sound effects, all made on the phone: the audio itself, when it may play, and every sound by name (sfx). */
import { SET, fire } from './core.ts';
import { note } from './log.ts';

let AC: AudioContext | null = null;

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
    fresh.addEventListener('statechange', () => note(`${name} ${fresh.state}`));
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
  const a = AC as AudioContext;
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
    const a = AC as AudioContext;
    NB = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = NB.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return NB;
}

function noise(t: number, d: number, g: number, ftype: BiquadFilterType, f: number, q: number) {
  const a = AC as AudioContext;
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
/* before the first tap a phone holds every sound back and plays it late, so there are none until then */
const untouched = () => navigator.userActivation?.hasBeenActive === false;

export function sfx(kind: string, force?: boolean) {
  if (untouched() || (!force && !sndOn())) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime + 0.005;
  try {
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
      case 'deal':
        noise(t, 0.07, 0.12, 'bandpass', 1800, 0.7);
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
    }
  } catch {
    /* the phone can't play it: the game goes on without */
  }
}

let ROLL: { s: AudioBufferSourceNode; v: GainNode } | null = null;
export function rollStart(d: number) {
  const a = sndOn() && ac();
  if (!a) return;
  try {
    const t = a.currentTime;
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
    ROLL = { s, v };
  } catch { /* no rolling sound: the spin goes on without it */ }
}
export function rollStop() {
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
    soundLeft = true;
    note(`no beat for ${Math.round((now - beatAt) / 1000)} s`);
  }
  beatAt = now;
}

function leftOrBack() {
  soundLeft = true;
  away = document.hidden;
}

/* only from a tap: a phone lets no other new sound play. fire('soundNew'): whoever keeps something playing starts it again on the new one */
export function soundRenew() {
  soundLeft = false;
  const old = AC;
  if (!old) return;
  note('sound renewed');
  AC = null;
  ROLL = null;
  ac();
  fire('soundNew');
  old.close().catch(() => { /* already gone */ });
}

/* ---- for the check on the back of the player card: what the sound says about itself, and five ways to start one, to find which an iPhone still plays */
const LOOK = 300;

export async function soundReport() {
  const session = navigator.audioSession;
  const lines = [
    `sound setting ${SET.snd || 'on'}, sounds made ${soundCount}`,
    `left ${soundLeft}, away ${away}, hidden ${document.hidden}`,
    session ? `session ${session.type}, ${session.state}` : 'no session',
  ];
  const audio = AC;
  if (!audio) return [...lines, 'no sound yet'];
  const from = audio.currentTime;
  await new Promise(done => { setTimeout(done, LOOK); });
  return [...lines, `sound ${audio.state}, ${audio.sampleRate} Hz, clock ${from.toFixed(2)} then ${audio.currentTime.toFixed(2)}`];
}

const BEEP = 1; // seconds
const BEEP_HZ = 660;
const BEEP_LOUD = 0.3;

function beepOn(audio: AudioContext) {
  goOn(audio);
  const o = audio.createOscillator();
  const v = audio.createGain();
  o.frequency.value = BEEP_HZ;
  v.gain.value = BEEP_LOUD;
  o.connect(v).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + BEEP);
  return o;
}

/* on a sound of its own, gone once it has beeped */
function beepAlone() {
  const audio = new AudioContext();
  beepOn(audio).onended = () => { void audio.close(); };
}

/* the same beep as a sound file, which Safari plays another way */
function beepFile() {
  const rate = 8000;
  const samples = rate * BEEP;
  const file = new DataView(new ArrayBuffer(44 + samples * 2));
  const text = (at: number, word: string) => { [...word].forEach((c, i) => file.setUint8(at + i, c.charCodeAt(0))); };
  text(0, 'RIFF');
  file.setUint32(4, 36 + samples * 2, true);
  text(8, 'WAVEfmt ');
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true);
  file.setUint16(22, 1, true);
  file.setUint32(24, rate, true);
  file.setUint32(28, rate * 2, true);
  file.setUint16(32, 2, true);
  file.setUint16(34, 16, true);
  text(36, 'data');
  file.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) file.setInt16(44 + i * 2, Math.sin(2 * Math.PI * BEEP_HZ * i / rate) * BEEP_LOUD * 32767, true);
  return URL.createObjectURL(new Blob([file.buffer], { type: 'audio/wav' }));
}

let beepUrl = '';

/* play is called straight from a tap. In this order, as D changes the sound the app uses */
export const soundBeeps: { name: string; play: () => void | Promise<void> }[] = [
  { name: 'A', play: () => { const audio = ac(); if (audio) beepOn(audio); } },
  { name: 'B', play: beepAlone },
  { name: 'C', play: () => { playOnSilent(); beepAlone(); } },
  {
    name: 'D',
    play: async () => {
      const old = AC;
      AC = null;
      ROLL = null;
      if (old) await Promise.race([old.close(), new Promise(done => { setTimeout(done, LOOK); })]);
      const audio = ac();
      if (audio) beepOn(audio);
    },
  },
  {
    name: 'E',
    play: async () => {
      beepUrl ||= beepFile();
      try {
        await new Audio(beepUrl).play();
        note('file plays');
      } catch (e) {
        note(`file refused: ${(e as Error).name}`);
      }
    },
  },
];

/* what this area listens for, once the page is there */
export function init() {
  document.addEventListener('visibilitychange', leftOrBack);
  window.addEventListener('pageshow', leftOrBack);
  setInterval(beat, BEAT);
  const session = navigator.audioSession;
  if (session) session.onstatechange = () => note(`session ${session.state}`);
  /* a finger's touch only counts as leave to play once it lifts */
  document.addEventListener(
    'pointerup',
    e => {
      beat();
      if ((e.target as Element).closest?.('.probe')) return; // the check page tries the sound as it came back
      if (soundLeft && sndOn()) soundRenew();
    },
    { capture: true },
  );
  document.addEventListener(
    'pointerdown',
    () => {
      away = false;
      if (sndOn()) ac();
    },
    { capture: true },
  );
}
