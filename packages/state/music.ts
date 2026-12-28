/* The music player: the instruments, and starting and stopping a tune. The tunes themselves belong to the pages they play on: apps/career/tunes.ts and
   apps/shop/background.ts.
   There are no audio files: a tune is written out as notes and chords, drawn once into a loop when it is first needed, and played from memory.
   Fetched when the first tune is asked for: tune() in tune.ts. */
import { soundAway } from './sound.ts';
import { fileOf, filePlay, fileStop, type TunePlayers } from './sound-files.ts';
import { app } from './state.svelte.ts';

const RATE = 32000;
const TAIL = 2.5; // seconds a last note may ring on; it is folded back onto the start, so the loop has no seam
const PART = 2; // bars drawn at a time
const LEVEL = 0.4; // under the cards and chips

/* ---- how a tune is written ----
   bpm: quarter notes a minute. unit: how long one step of the melody is, in quarter notes. bar: quarter notes in a bar.
   sections: chords, one a bar, and the melody, with a line between bars. C5*3 is a note three steps long and . is a rest.
   form: the order the sections are played in, and which instrument has the melody (lead) each time.
   comp, bass and drums repeat one bar. Its steps share the bar evenly, however many there are:
     comp: x the whole chord, a number one note of it, counted from the lowest. bass: R root, 5 fifth, 3 third, 8 octave, w one step below the next root.
     drums: x a hit, o a soft one.
   mix: how loud each part is, measured so the melody always sits on top and no tune is louder than another.
   far: the band is heard through a wall that keeps out all above cutoff. around: draws what else is heard, a piece at a time. */
interface Section {
  chords: string;
  melody: string;
}
export interface Tune {
  name: string;
  bpm: number;
  bar: number;
  unit: number;
  swing?: number;
  sections: Record<string, Section>;
  form: [section: string, lead: string, loud: number][];
  comp: { ins: string; low: number; steps: string[]; vel: number; hold?: number }[];
  bass: { ins: string; steps: string[]; vel: number; hold?: number };
  drums: Record<string, string[]>;
  drone?: string[];
  room: number; // how much of the room is heard
  mix: { lead: number[]; comp: number[]; bass: number; drums: number };
  far?: { cutoff: number; level: number };
  around?: (st: Studio, play: Tools, seconds: number, piece: number) => void;
}

/* what every piece of a tune is drawn with */
interface Kept {
  rnd: () => number;
  noise: AudioBuffer;
  echo: AudioBuffer;
  strings: Record<string, AudioBuffer>;
}
/* where one piece is drawn. What goes into out is heard, and what goes into room is heard as the room's echo */
export interface Studio extends Kept {
  ctx: OfflineAudioContext;
  waves: Record<string, PeriodicWave>;
  out: AudioNode;
  room: ConvolverNode;
}
type Instrument = (st: Studio, f: number, at: number, len: number, loud: number, out: AudioNode) => void;
type Drum = (st: Studio, at: number, loud: number, out: AudioNode) => void;

const TUNES: Record<string, Tune> = {};
const learn = (tunes: Record<string, Tune>) => Object.assign(TUNES, tunes);

/* ---- reading the notes ---- */
const LETTER: Record<string, number> = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
const SHIFT: Record<string, number> = {'#': 1, b: -1};

const KIND: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  7: [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  6: [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  dim: [0, 3, 6],
};
const pitchClass = (s: string) => LETTER[s[0]] + (SHIFT[s[1]] || 0);
const midi = (s: string) => pitchClass(s) + 12 * (Number(s.at(-1)) + 1);
const hertz = (m: number) => 440 * 2 ** ((m - 69) / 12);

interface Chord {
  root: number;
  bass: number;
  notes: number[];
  fifth: number;
  third: number;
}

function chordOf(text: string): Chord {
  const [, root, kind, under] = /^([A-G][#b]?)([^/]*)(?:\/(.+))?$/.exec(text) as RegExpExecArray;
  const from = pitchClass(root);
  return {root: from, bass: under ? pitchClass(under) : from, notes: KIND[kind].map(n => (from + n) % 12), fifth: KIND[kind][2], third: KIND[kind][1]};
}

/* the melody as bars of {m, at, len}, in steps from the start of the bar */
function melodyOf(text: string) {
  return text.split('|').map(bar => {
    let at = 0;
    const notes: { m: number; at: number; len: number }[] = [];
    for (const word of bar.trim().split(/\s+/)) {
      const [note, times] = word.split('*');
      const len = Number(times || 1);
      if (note !== '.') notes.push({m: midi(note), at, len});
      at += len;
    }
    return {notes, steps: at};
  });
}

/* the notes of a chord, from low upwards, so chords next to each other move as little as they can */
function voicing(chord: Chord, low: number) {
  return chord.notes.map(n => low + ((n - low) % 12 + 12) % 12).sort((a, b) => a - b);
}

/* ---- instruments: each is play(studio, hertz, start, seconds, loudness) ---- */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* attack, hold and release of one note */
function shape(st: Studio, at: number, len: number, loud: number, attack: number, release: number) {
  const g = st.ctx.createGain();
  const end = at + Math.max(len, attack);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + attack);
  g.gain.setValueAtTime(loud, end);
  g.gain.setTargetAtTime(0, end, release / 4);
  return g;
}

function ring(st: Studio, at: number, loud: number, decay: number) {
  const g = st.ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.004);
  g.gain.setTargetAtTime(0, at + 0.004, decay / 4);
  return g;
}

function osc(st: Studio, type: OscillatorType | PeriodicWave, f: number, at: number, end: number, cents = 0) {
  const o = st.ctx.createOscillator();
  if (typeof type === 'string') o.type = type as OscillatorType;
  else o.setPeriodicWave(type);
  o.frequency.value = f;
  o.detune.value = cents;
  o.start(at);
  o.stop(end);
  return o;
}

function filter(st: Studio, type: BiquadFilterType, f: number, q = 0.7) {
  const b = st.ctx.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  return b;
}

/* a wave from the strength of each harmonic */
function wave(st: Studio, key: string, parts: number[]) {
  st.waves[key] ||= st.ctx.createPeriodicWave(new Float32Array(parts.length + 1), new Float32Array([0, ...parts]));
  return st.waves[key];
}

/* a slow wobble on pitch that comes in after the note has started, as a player's would */
function vibrato(st: Studio, list: OscillatorNode[], at: number, end: number, rate: number, cents: number, wait = 0.18) {
  const lfo = osc(st, 'sine', rate, at, end);
  const g = st.ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.setValueAtTime(0, at + wait);
  g.gain.linearRampToValueAtTime(cents, at + wait + 0.25);
  lfo.connect(g);
  list.forEach(o => g.connect(o.detune));
}

/* a real string's sound: a burst of noise that goes round and round and loses its brightness (Karplus and Strong) */
function stringBuffer(st: Studio, f: number, bright: number, seconds: number) {
  const key = [f.toFixed(2), bright, seconds].join();
  if (st.strings[key]) return st.strings[key];
  const n = Math.floor(RATE * seconds);
  const period = RATE / f - 0.5;
  const size = Math.floor(period);
  const part = period - size;
  const buf = st.ctx.createBuffer(1, n, RATE);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i <= size; i++) {
    last += (st.rnd() * 2 - 1 - last) * bright;
    d[i] = last;
  }
  const keep = 0.001 ** (1 / (f * seconds * 0.9));
  for (let i = size + 2; i < n; i++) {
    const a = d[i - size] * (1 - part) + d[i - size - 1] * part;
    const b = d[i - size - 1] * (1 - part) + d[i - size - 2] * part;
    d[i] = (a + b) * 0.5 * keep;
  }
  let top = 0;
  for (const x of d) top = Math.max(top, Math.abs(x));
  for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / 800) / top;
  st.strings[key] = buf;
  return buf;
}

function plucked({bright, seconds, body = 0, level = 1, cut = 0.12}: {bright: number, seconds: number, body?: number, level?: number, cut?: number}): Instrument {
  return (st: Studio, f: number, at: number, len: number, loud: number, out: AudioNode) => {
    const s = st.ctx.createBufferSource();
    s.buffer = stringBuffer(st, f, bright, seconds);
    const g = shape(st, at, Math.max(len, 0.1), loud * level, 0.002, cut * 4);
    s.connect(g);
    if (body) {
      const b = filter(st, 'peaking', body, 1);
      b.gain.value = 5;
      g.connect(b).connect(out);
    } else g.connect(out);
    s.start(at);
  };
}

/* bowed, blown and squeezed: a few waves a little out of tune with each other, through one filter */
/* type: a wave, or the strength of each harmonic. cents: how far each wave is out of tune. cutoff and bright: the filter, and how much it opens with the pitch.
   wobble and rate: vibrato. sweep: the filter opens as the note starts. breath: air heard in it */
interface Sustained {
  type?: OscillatorType | number[];
  cents?: number[];
  cutoff: number;
  bright?: number;
  attack: number;
  release: number;
  level: number;
  wobble?: number;
  rate?: number;
  sweep?: number;
  breath?: number;
}

function sustained({
  type = 'sawtooth',
  cents = [0],
  cutoff,
  bright = 0,
  attack,
  release,
  level,
  wobble = 0,
  rate = 5.2,
  sweep = 0,
  breath = 0,
}: Sustained): Instrument {
  return (st: Studio, f: number, at: number, len: number, loud: number, out: AudioNode) => {
    const end = at + len + release * 1.6;
    const g = shape(st, at, len * 0.96, (loud * level) / Math.sqrt(cents.length), attack, release);
    const lp = filter(st, 'lowpass', Math.min(cutoff + f * bright, RATE * 0.45));
    if (sweep) {
      lp.frequency.setValueAtTime(cutoff * 0.5 + f, at);
      lp.frequency.linearRampToValueAtTime(cutoff + f * bright + sweep * loud, at + attack * 1.6);
      lp.frequency.setTargetAtTime(cutoff + f * bright, at + attack * 1.6, 0.12);
    }
    const kind = Array.isArray(type) ? wave(st, type.join(), type) : type;
    const all = cents.map(c => osc(st, kind, f, at, end, c));
    all.forEach(o => o.connect(lp));
    if (wobble && len > 0.22) vibrato(st, all, at, end, rate, wobble);
    if (breath) {
      const air = hiss(st, at, end);
      const bp = filter(st, 'bandpass', f * 2, 2);
      const v = st.ctx.createGain();
      v.gain.value = breath;
      air.connect(bp).connect(v).connect(g);
    }
    lp.connect(g).connect(out);
  };
}

/* struck: a sine with a second one bending it, which gives bells, vibes and electric piano */
function struck({
  ratio,
  depth,
  decay,
  level,
  tine = 0,
  tremolo = 0,
}: {
  ratio: number;
  depth: number;
  decay: number;
  level: number;
  tine?: number;
  tremolo?: number;
}): Instrument {
  return (st: Studio, f: number, at: number, len: number, loud: number, out: AudioNode) => {
    const long = Math.max(decay, Math.min(len, 1.5));
    const end = at + long * 1.6;
    const g = ring(st, at, loud * level, long);
    const o = osc(st, 'sine', f, at, end);
    const mod = osc(st, 'sine', f * ratio, at, end);
    const bend = st.ctx.createGain();
    bend.gain.setValueAtTime(f * depth * loud, at);
    bend.gain.setTargetAtTime(0, at, decay / 9);
    mod.connect(bend).connect(o.frequency);
    if (tine) {
      const t = ring(st, at, loud * tine, 0.12);
      osc(st, 'sine', Math.min(f * 4, 14000), at, at + 0.3)
        .connect(t)
        .connect(out);
    }
    if (tremolo) {
      const lfo = osc(st, 'sine', 5.5, at, end);
      const v = st.ctx.createGain();
      v.gain.value = loud * level * tremolo;
      const am = st.ctx.createGain();
      am.gain.value = 1;
      lfo.connect(v).connect(am.gain);
      o.connect(g).connect(am).connect(out);
    } else o.connect(g).connect(out);
  };
}

/* two or three strings a note, bright at first and darker as they fade */
function pianoNote(st: Studio, f: number, at: number, len: number, loud: number, out: AudioNode) {
  const decay = Math.min(3, 520 / f);
  const g = st.ctx.createGain();
  const off = at + Math.max(len, 0.12);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud * 0.5, at + 0.003);
  g.gain.setTargetAtTime(loud * 0.18, at + 0.003, decay / 6);
  g.gain.setTargetAtTime(0, off, 0.07);
  const lp = filter(st, 'lowpass', f * 3);
  lp.frequency.setValueAtTime(Math.min(f * (5 + 5 * loud), 13000), at);
  lp.frequency.setTargetAtTime(f * 2.5, at, 0.25);
  const parts = wave(st, 'piano', [1, 0.6, 0.42, 0.28, 0.2, 0.12, 0.03, 0.08, 0.06, 0.05]);
  [-2.5, 2.5].forEach(c => osc(st, parts, f, at, off + 0.5, c).connect(lp));
  lp.connect(g).connect(out);
  const knock = ring(st, at, loud * 0.12, 0.04);
  hiss(st, at, at + 0.08).connect(filter(st, 'bandpass', 1800, 0.8)).connect(knock).connect(out);
}

function synthBass(st: Studio, f: number, at: number, len: number, loud: number, out: AudioNode) {
  const g = shape(st, at, Math.min(len, 0.16), loud * 0.5, 0.004, 0.08);
  const lp = filter(st, 'lowpass', 300, 5);
  lp.frequency.setValueAtTime(1500, at);
  lp.frequency.setTargetAtTime(260, at, 0.05);
  [osc(st, 'sawtooth', f, at, at + len + 0.3), osc(st, 'square', f / 2, at, at + len + 0.3)].forEach(o => o.connect(lp));
  lp.connect(g).connect(out);
}

const together = <A extends unknown[]>(...all: ((...a: A) => void)[]) => (...a: A) => all.forEach(f => f(...a));
const FAIR = [1, 0.7, 0.5, 0.45, 0.1, 0.2, 0, 0.25];

const PLAY: Record<string, Instrument> = {
  nylon: plucked({ bright: 0.35, seconds: 1.8, body: 220, level: 0.75 }),
  harp: plucked({ bright: 0.45, seconds: 2.4, level: 0.7, cut: 0.6 }),
  steel: plucked({ bright: 0.7, seconds: 1.8, body: 180, level: 0.6 }),
  banjo: plucked({ bright: 0.95, seconds: 0.7, body: 700, level: 0.5 }),
  twang: plucked({ bright: 0.8, seconds: 2, body: 900, level: 0.6 }),
  harpsi: together(
    plucked({ bright: 0.98, seconds: 1.4, level: 0.4, cut: 0.05 }),
    (st: Studio, f: number, at: number, len: number, loud: number, out: AudioNode) => PLAY.harpsi2(st, f * 2, at, len, loud * 0.45, out),
  ),
  harpsi2: plucked({ bright: 0.98, seconds: 0.9, level: 0.4, cut: 0.05 }),
  upright: together(
    plucked({ bright: 0.18, seconds: 1.3, body: 110, level: 0.75, cut: 0.05 }),
    (st: Studio, f: number, at: number, len: number, loud: number, out: AudioNode) =>
      osc(st, 'sine', f, at, at + 0.8)
        .connect(ring(st, at, loud * 0.4, 0.55))
        .connect(out),
  ),
  finger: sustained({ type: [1, 0.55, 0.3, 0.14, 0.08], cutoff: 500, bright: 1.5, attack: 0.006, release: 0.08, level: 0.5 }),
  tuba: sustained({ type: [1, 0.6, 0.35, 0.15, 0.06], cutoff: 420, bright: 1, attack: 0.02, release: 0.08, level: 0.55 }),
  cello: sustained({ cents: [-4, 4], cutoff: 700, bright: 2, attack: 0.03, release: 0.12, level: 0.38, wobble: 8 }),
  drone: sustained({ cents: [-3, 3], cutoff: 260, bright: 2, attack: 0.25, release: 0.5, level: 0.5 }),
  synthbass: synthBass,
  piano: pianoNote,
  epiano: struck({ ratio: 1, depth: 1.6, decay: 1.4, level: 0.4, tine: 0.05 }),
  vibes: struck({ ratio: 4, depth: 0.7, decay: 1.8, level: 0.5, tremolo: 0.35 }),
  glock: struck({ ratio: 3.5, depth: 1.1, decay: 1.1, level: 0.36, tine: 0.05 }),
  neon: sustained({ cents: [-7, 7], cutoff: 1100, bright: 1, attack: 0.004, release: 0.14, level: 0.34, sweep: 3500 }),
  synth: sustained({ cents: [-9, 0, 9], cutoff: 1800, bright: 2, attack: 0.02, release: 0.25, level: 0.42, wobble: 12 }),
  flute: sustained({ type: [1, 0.28, 0.1, 0.03], cutoff: 5000, attack: 0.045, release: 0.12, level: 0.42, wobble: 14, rate: 5, breath: 0.35 }),
  whistle: sustained({ type: [1, 0.04, 0.02], cutoff: 6000, attack: 0.05, release: 0.12, level: 0.46, wobble: 26, rate: 5.6, breath: 0.2 }),
  clarinet: sustained({
    type: [1, 0.04, 0.55, 0.04, 0.3, 0.03, 0.14, 0.02, 0.06],
    cutoff: 1500,
    bright: 2,
    attack: 0.03,
    release: 0.08,
    level: 0.4,
    wobble: 7,
  }),
  fiddle: sustained({ cents: [-5, 5], cutoff: 1500, bright: 2.2, attack: 0.045, release: 0.1, level: 0.36, wobble: 16, rate: 5.8 }),
  pipes: sustained({
    type: [1, 0.9, 0.8, 0.7, 0.5, 0.45, 0.3, 0.25, 0.15, 0.1],
    cents: [-3, 4],
    cutoff: 2600,
    bright: 1,
    attack: 0.012,
    release: 0.04,
    level: 0.24,
  }),
  accordion: sustained({
    type: [1, 0.75, 0.6, 0.5, 0.4, 0.3, 0.2, 0.15, 0.1],
    cents: [-9, 0, 9],
    cutoff: 2600,
    bright: 1,
    attack: 0.03,
    release: 0.08,
    level: 0.36,
  }),
  fair: sustained({ type: FAIR, cents: [-6, 6], cutoff: 6000, attack: 0.012, release: 0.05, level: 0.34, wobble: 9, rate: 6.5, breath: 0.15 }),
  fairsoft: sustained({ type: [1, 0.4, 0.2, 0.2], cents: [-5, 5], cutoff: 2200, attack: 0.012, release: 0.05, level: 0.26 }),
  strings: sustained({ cents: [-10, 0, 10], cutoff: 1300, bright: 1.6, attack: 0.09, release: 0.35, level: 0.34 }),
  brass: sustained({ cents: [-6, 0, 6], cutoff: 900, bright: 1.6, attack: 0.03, release: 0.09, level: 0.42, sweep: 2600, wobble: 9 }),
};

/* ---- drums ---- */
function hiss(st: Studio, at: number, end: number) {
  const s = st.ctx.createBufferSource();
  s.buffer = st.noise;
  s.loop = true;
  s.start(at, st.rnd());
  s.stop(end);
  return s;
}

const beat =
  (type: BiquadFilterType, f: number, q: number, decay: number, level: number): Drum =>
  (st: Studio, at: number, loud: number, out: AudioNode) =>
    hiss(st, at, at + decay * 1.6)
      .connect(filter(st, type, f, q))
      .connect(ring(st, at, loud * level, decay))
      .connect(out);
const thud = (from: number, to: number, drop: number, decay: number, level: number): Drum => (st: Studio, at: number, loud: number, out: AudioNode) => {
  const o = osc(st, 'sine', from, at, at + decay * 1.6);
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + drop);
  o.connect(ring(st, at, loud * level, decay)).connect(out);
};

const HIT: Record<string, Drum> = {
  kick: together(thud(130, 48, 0.09, 0.32, 0.85), beat('lowpass', 1800, 0.7, 0.02, 0.2)),
  snare: together(thud(230, 170, 0.05, 0.12, 0.3), beat('highpass', 1700, 0.7, 0.2, 0.32)),
  march: together(thud(260, 210, 0.03, 0.06, 0.14), beat('highpass', 2200, 0.7, 0.11, 0.2)),
  frame: together(thud(120, 82, 0.06, 0.4, 0.6), beat('bandpass', 900, 0.8, 0.05, 0.16)),
  timp: together(thud(74, 65.4, 0.05, 1.1, 0.8), beat('lowpass', 500, 0.7, 0.06, 0.3)),
  hat: beat('highpass', 7500, 0.8, 0.05, 0.16),
  ride: together(beat('highpass', 6500, 0.8, 0.35, 0.09), beat('bandpass', 5200, 6, 0.09, 0.2)),
  shaker: beat('bandpass', 6500, 1.2, 0.06, 0.2),
  tamb: beat('bandpass', 8500, 2.5, 0.1, 0.24),
  brush: beat('bandpass', 3000, 0.5, 0.16, 0.2),
  rim: together(beat('bandpass', 2100, 7, 0.05, 0.5), thud(820, 780, 0.02, 0.03, 0.14)),
  cymbal: beat('highpass', 4500, 0.6, 1.5, 0.16),
  bell: (st: Studio, at: number, loud: number, out: AudioNode) =>
    [1, 2.01, 2.76, 5.4].forEach((r, i) =>
      osc(st, 'sine', 164.8 * r, at, at + 4)
        .connect(ring(st, at, (loud * 0.2) / (i + 1), 3 / (i + 1)))
        .connect(out),
    ),
};

/* ---- from notes to sound ---- */
function lineup(name: string) {
  const t = TUNES[name];
  const read = Object.fromEntries(Object.entries(t.sections).map(([k, s]) => [k, {chords: s.chords.split(' ').map(chordOf), bars: melodyOf(s.melody)}]));
  const bars = t.form.flatMap(([k, lead, vel], part) => read[k].bars.map((melody, i) => ({melody, chord: read[k].chords[i], lead, vel, part})));
  return {t, bars, seconds: bars.length * t.bar * 60 / t.bpm};
}

function roomBuffer(ctx: BaseAudioContext, rnd: () => number) {
  const n = Math.floor(RATE * 1.8);
  const b = ctx.createBuffer(2, n, RATE);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let last = 0;
    for (let i = 0; i < n; i++) {
      last += (rnd() * 2 - 1 - last) * (0.75 - 0.55 * i / n); // the far end of the room is darker
      d[i] = last * (1 - i / n) ** 3;
    }
  }
  return b;
}

/* one instrument's place in the room: left to right, and how much of the room is heard */
function place(st: Studio, pan: number, room: number, loud = 1) {
  const inp = st.ctx.createGain();
  inp.gain.value = loud;
  const p = st.ctx.createStereoPanner();
  p.pan.value = pan;
  inp.connect(p).connect(st.out);
  const send = st.ctx.createGain();
  send.gain.value = room;
  p.connect(send).connect(st.room);
  return inp;
}

/* where a step falls, in seconds: off-beats come late in a swinging tune, and nobody plays like a clock */
function clockOf(st: Studio, t: Tune) {
  const beatLen = 60 / t.bpm;
  return (bar: number, pos: number) => {
    const inBeat = pos - Math.floor(pos);
    const late = Math.abs(inBeat - 0.5) < 0.01 ? t.swing || 0 : 0;
    return Math.max(0, (bar * t.bar + pos + late) * beatLen + (st.rnd() - 0.5) * 0.009);
  };
}

function eachStep(steps: string[], bar: number, t: Tune, go: (step: string, pos: number, len: number) => void) {
  const row = steps[bar % steps.length];
  [...row].forEach((c, i) => {
    if (c !== '.') go(c, i * t.bar / row.length, t.bar / row.length);
  });
}

function bassNote(c: string, chord: Chord, next: Chord, low = 28) {
  const up = (pc: number) => low + ((pc - low) % 12 + 12) % 12;
  const root = up(chord.bass);
  if (c === '8') return root + 12;
  if (c === '5') return root + (root + chord.fifth > low + 16 ? chord.fifth - 12 : chord.fifth);
  if (c === '3') return root + chord.third;
  if (c === 'w') return up(next.bass) - 1;
  return root;
}

function playBand(st: Studio, {t, bars}: ReturnType<typeof lineup>, from: number, to: number) {
  const when = clockOf(st, t);
  const beatLen = 60 / t.bpm;
  const human = () => 0.88 + st.rnd() * 0.24;
  const {mix} = t;
  const leads = t.form.map((_, i) => place(st, 0.08, t.room * 1.2, mix.lead[i]));
  const spots = {bass: place(st, 0, t.room * 0.25, mix.bass), drums: place(st, -0.05, t.room * 0.6, mix.drums)};
  const seats = t.comp.map((c, i) => place(st, i ? 0.4 : -0.35, t.room, mix.comp[i]));
  bars.slice(from, to).forEach((b, n) => {
    const bar = from + n;
    for (const note of b.melody.notes) {
      const pos = note.at * t.unit;
      PLAY[b.lead](st, hertz(note.m), when(n, pos), note.len * t.unit * beatLen * 0.94, b.vel * human() * (Number.isInteger(pos) ? 1 : 0.9), leads[b.part]);
    }
    t.comp.forEach((c, i) => eachStep(c.steps, bar, t, (s, pos, len) => {
      const notes = voicing(b.chord, c.low);
      const pick = s === 'x' ? notes : [notes[Number(s) % notes.length] + 12 * Math.floor(Number(s) / notes.length)];
      pick.forEach((m, k) => PLAY[c.ins](st, hertz(m), when(n, pos) + k * 0.006, (c.hold || len) * beatLen, c.vel * human(), seats[i]));
    }));
    eachStep(t.bass.steps, bar, t, (s, pos, len) => {
      const m = bassNote(s, b.chord, bars[(bar + 1) % bars.length].chord);
      PLAY[t.bass.ins](st, hertz(m), when(n, pos), (t.bass.hold || Math.max(len, 0.8)) * beatLen, t.bass.vel * human(), spots.bass);
    });
    for (const [d, steps] of Object.entries(t.drums)) {
      eachStep(steps, bar, t, (s, pos) => HIT[d](st, when(n, pos), (s === 'x' ? 0.75 : 0.4) * human(), spots.drums));
    }
    (t.drone || []).forEach(m => PLAY.pipes(st, hertz(midi(m)), n * t.bar * beatLen, t.bar * beatLen, 0.16, seats[0]));
  });
}

function studio(seconds: number, kept: Kept): Studio {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const st = {...kept, ctx, waves: {}, out: ctx.createGain(), room: ctx.createConvolver()};
  st.room.buffer = kept.echo;
  st.out.connect(ctx.destination);
  st.room.connect(ctx.destination);
  return st;
}

/* a band in another room: its sound and its echo both come through the wall */
function farStudio(st: Studio, {cutoff, level}: {cutoff: number, level: number}): Studio {
  const wall = filter(st, 'lowpass', cutoff, 0.6);
  const room = st.ctx.createConvolver();
  room.buffer = st.echo;
  room.connect(wall);
  const loud = st.ctx.createGain();
  loud.gain.value = level;
  wall.connect(loud).connect(st.out);
  return {...st, out: wall, room};
}
const TOOLS = {osc, filter, ring, hiss, beat, place, PLAY}; // what around draws with
export type Tools = typeof TOOLS;

/* a few bars at a time, because a phone slows down with thousands of notes waiting. onPart gets each piece as it is ready, so a tune can start before it is
   finished.
   What rings on past the last bar goes back to the start, so the loop has no seam. go() says whether the tune is still wanted */
async function draw(name: string, onPart: (part: AudioBuffer, at: number, seconds: number, loop: AudioBuffer) => void = () => {}, go = () => true) {
  const tune = lineup(name);
  const barLen = tune.t.bar * 60 / tune.t.bpm;
  const rnd = dice(name.length * 7919 + (name.codePointAt(name.length - 1) as number));
  const paper = new OfflineAudioContext(2, 1, RATE);
  const loop = paper.createBuffer(2, Math.round(tune.seconds * RATE), RATE);
  const noise = paper.createBuffer(1, RATE * 2, RATE);
  noise.getChannelData(0).forEach((_, i, d) => { d[i] = rnd() * 2 - 1; });
  const kept = {rnd, noise, echo: roomBuffer(paper, rnd), strings: {}};
  for (let from = 0; from < tune.bars.length; from += PART) {
    const st = studio(PART * barLen + TAIL, kept);
    playBand(tune.t.far ? farStudio(st, tune.t.far) : st, tune, from, from + PART);
    tune.t.around?.(st, TOOLS, PART * barLen, from / PART);
    const made = await st.ctx.startRendering();
    if (!go()) return null;
    const at = Math.round(from * barLen * RATE);
    for (let c = 0; c < 2; c++) {
      const to = loop.getChannelData(c);
      const bit = made.getChannelData(c);
      for (let i = 0; i < bit.length; i++) to[(at + i) % to.length] += bit[i];
    }
    onPart(made, from * barLen, tune.seconds, loop);
  }
  return loop;
}

/* ---- playing ---- */
interface Playing {
  name: string;
  ctx: AudioContext;
  out: GainNode;
  playing: AudioBufferSourceNode[];
}
type Sound = AudioContext | TunePlayers; // what the app plays on
interface PlayingFile {
  name: string;
  players: TunePlayers;
}
let now: Playing | PlayingFile | null = null; // the tune playing: its name, its own volume, and the pieces that sound
let wanted = ''; // the tune the screen asks for, kept while the app is out of sight
const loops = new Map<string, AudioBuffer>(); // the last two tunes, so map and table don't draw theirs again

function source(ctx: AudioContext, buffer: AudioBuffer, out: AudioNode, at: number, late = 0) {
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  s.connect(out);
  s.start(at, late);
  return s;
}

function loopFrom(tune: Playing, ctx: AudioContext, buffer: AudioBuffer, at: number) {
  const s = source(ctx, buffer, tune.out, at);
  s.loop = true;
  tune.playing.push(s);
}

function keep(name: string, buffer: AudioBuffer) {
  loops.delete(name);
  loops.set(name, buffer);
  if (loops.size > 2) loops.delete(loops.keys().next().value as string);
}

/* the first time round, each piece plays as it is drawn; the finished loop takes over when it comes round again */
async function begin(ctx: AudioContext, tune: Playing) {
  try {
    if (ctx.state !== 'running') await ctx.resume(); // no work for a phone that isn't letting us play yet
  } catch { /* a lost sound: a new one follows */ }
  if (now !== tune) return;
  const ready = loops.get(tune.name);
  if (ready) {
    keep(tune.name, ready);
    loopFrom(tune, ctx, ready, ctx.currentTime + 0.05);
    return;
  }
  let start = 0;
  const loop = await draw(tune.name, (part, at, seconds) => {
    start ||= ctx.currentTime + 0.4;
    const late = Math.max(0, ctx.currentTime + 0.02 - start - at);
    if (late >= part.duration) return;
    const s = source(ctx, part, tune.out, start + at + late, late);
    s.stop(start + seconds);
    tune.playing.push(s);
  }, () => now === tune);
  if (!loop) return;
  keep(tune.name, loop);
  loopFrom(tune, ctx, loop, Math.max(start + lineup(tune.name).seconds, ctx.currentTime + 0.05));
}

/* on iPhone and iPad, from files: sound-files.ts says why. The first time, what is drawn so far starts to play as soon as it lasts longer than drawing the rest
   will take, and the whole tune goes on from there */
const tuneFiles = new Map<string, string>();

function keepFile(name: string, file: string) {
  tuneFiles.set(name, file);
  if (tuneFiles.size <= 2) return;
  const [first, old] = tuneFiles.entries().next().value as [string, string];
  tuneFiles.delete(first);
  URL.revokeObjectURL(old);
}

let tuneOpening = '';
const SPARE = 1.5; // how much longer than the drawing it has to last
const LEAD = 0.05; // seconds a player takes to start

async function beginFile(tune: PlayingFile) {
  const [opening, whole] = tune.players;
  let opened = 0; // seconds that play before the whole is ready
  let file = tuneFiles.get(tune.name);
  if (!file) {
    const from = performance.now();
    const loop = loops.get(tune.name) || await draw(tune.name, (part, at, seconds, soFar) => {
      const drawn = at + part.duration - TAIL;
      const left = (performance.now() - from) / 1000 * (seconds - drawn) / drawn;
      if (opened || drawn < left * SPARE) return;
      opened = drawn;
      URL.revokeObjectURL(tuneOpening);
      tuneOpening = fileOf(soFar, LEVEL, Math.round(drawn * RATE));
      opening.addEventListener('ended', () => fileStop(opening), {once: true});
      filePlay(opening, tuneOpening);
    }, () => now === tune);
    if (!loop || now !== tune) return;
    file = fileOf(loop, LEVEL);
  }
  tuneFiles.delete(tune.name);
  keepFile(tune.name, file);
  whole.loop = true;
  whole.src = file;
  whole.currentTime = opened;
  const left = opening.hasAttribute('src') ? opened - opening.currentTime - LEAD : 0;
  setTimeout(() => {
    if (now === tune) filePlay(whole, file);
  }, Math.max(0, left) * 1000);
}

function hush(seconds: number) {
  if (!now) return;
  if ('players' in now) {
    now.players.forEach(fileStop);
    now = null;
    return;
  }
  const {ctx, out, playing} = now;
  now = null;
  out.gain.cancelScheduledValues(ctx.currentTime);
  out.gain.setTargetAtTime(0, ctx.currentTime, seconds / 4);
  playing.forEach(s => s.stop(ctx.currentTime + seconds));
}

function start(on: Sound) {
  if (Array.isArray(on)) {
    now = {name: wanted, players: on};
    return beginFile(now);
  }
  const ctx = on;
  const out = ctx.createGain();
  out.gain.value = LEVEL;
  out.connect(ctx.destination);
  now = {name: wanted, ctx, out, playing: []};
  return begin(ctx, now);
}

/* on is the app's own sound, already allowed to play by a tap */
let sound: Sound;
const playsOn = (tune: Playing | PlayingFile) => ('players' in tune ? tune.players : tune.ctx);
function play(name: string, on: Sound) {
  wanted = name;
  sound = on;
  if ((now?.name === name && playsOn(now) === on) || soundAway()) return;
  hush(0.8);
  void start(on);
}

function stop() {
  wanted = '';
  hush(0.5);
}

/* an app on iPhone keeps sounding after you leave it unless it is told not to */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hush(0.1);
  else if (wanted && !now) void start(sound);
});

app.Music = {TUNES, learn, draw, lineup, melodyOf, play, stop, playing: () => now?.name || ''};
