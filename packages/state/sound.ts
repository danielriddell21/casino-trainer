/* Sound effects, all made on the phone: the audio itself, when it may play, and every sound by name (sfx). */
import { SET, fire } from './core.ts';

let AC: AudioContext | null = null;

export function ac() {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try {
      if (navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch (e) {
      /* older iPhone: obeys the ringer switch */
    }
    AC = new C();
  }
  if (AC.state !== 'running') {
    AC.resume().catch(() => {
      /* closed, or not allowed before a tap */
    });
  }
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

/* iPhone takes the sound away when the app is left, and may hand it back 'interrupted', or 'running' with its clock stopped, and then nothing is heard.
   So coming back is checked by the clock: ask it to go on, then stop and start it, and if it still stands, make a new one at the next tap */
let checking = false;
let dead = false;
const CHECK = 300;
const moment = (ms: number) => new Promise<void>(done => { setTimeout(done, ms); });

async function clockMoves(audio: AudioContext) {
  const from = audio.currentTime;
  await moment(CHECK);
  return audio.currentTime > from;
}

/* a lost sound may never answer, so nothing here waits for it longer than a moment */
async function ask(answer: Promise<void>) {
  await Promise.race([answer.catch(() => { /* the clock tells */ }), moment(CHECK)]);
}

async function wake() {
  if (!AC || checking || document.hidden) return;
  checking = true;
  const audio = AC;
  if (audio.state !== 'running') await ask(audio.resume());
  let alive = await clockMoves(audio);
  if (!alive) {
    await ask(audio.suspend());
    await ask(audio.resume());
    alive = await clockMoves(audio);
  }
  checking = false;
  dead = !alive && !document.hidden;
}

/* fire('soundNew'): whoever keeps something playing starts it again on the new one */
function renew() {
  if (!dead) return;
  dead = false;
  const old = AC as AudioContext;
  AC = null;
  ROLL = null;
  ac();
  fire('soundNew');
  void ask(old.close());
}

/* what this area listens for, once the page is there */
export function init() {
  document.addEventListener('visibilitychange', () => {
    void wake();
  });
  window.addEventListener('pageshow', () => {
    void wake();
  });
  /* a finger's touch only counts as leave to play once it lifts */
  document.addEventListener('pointerup', renew, { capture: true });
  document.addEventListener(
    'pointerdown',
    () => {
      if ((SET.snd || 'on') !== 'off') ac();
    },
    { capture: true },
  );
}
