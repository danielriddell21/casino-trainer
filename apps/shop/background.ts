/* What is heard in the shop: the casino floor through its doors. A slow jazz band far off, people talking, chips, a glass now and then and a machine paying out.
   How a tune is written is explained in packages/state/music.ts, which plays it. It is our own */
import type { Studio, Tools, Tune } from '@casino/state';

const TALKERS = 16;
const WORD = 0.19; // seconds
const AIR = 0.08;
const TALK = 0.62;
const NEAR = 1.45; // chips, glasses and the machine

/* one person, too far off to make out: a voice that rises and falls through two filters shaped like a mouth */
function phrase(st: Studio, play: Tools, at: number, out: AudioNode) {
  const { ctx, rnd } = st;
  const words = 4 + Math.floor(rnd() * 9);
  const end = at + words * WORD;
  const pitch = rnd() < 0.5 ? 165 + rnd() * 60 : 95 + rnd() * 40;
  const voice = play.osc(st, 'sawtooth', pitch, at, end + 0.2);
  const low = play.filter(st, 'bandpass', 500, 4);
  const high = play.filter(st, 'bandpass', 1300, 6);
  const loud = ctx.createGain();
  loud.gain.setValueAtTime(0, at);
  for (let i = 0; i < words; i++) {
    const start = at + i * WORD + rnd() * 0.04;
    voice.frequency.setTargetAtTime(pitch * (0.9 + rnd() * 0.35) * (1 - i / words * 0.15), start, 0.05);
    low.frequency.setTargetAtTime(320 + rnd() * 450, start, 0.03);
    high.frequency.setTargetAtTime(900 + rnd() * 1100, start, 0.03);
    loud.gain.setTargetAtTime(0.25 + rnd() * 0.4, start, 0.025);
    loud.gain.setTargetAtTime(0.03, start + 0.11, 0.03);
  }
  loud.gain.setTargetAtTime(0, end, 0.04);
  voice.connect(low).connect(loud);
  voice.connect(high).connect(loud);
  loud.connect(out);
  return end;
}

function crowd(st: Studio, play: Tools, seconds: number, out: AudioNode) {
  for (let i = 0; i < TALKERS; i++) {
    const seat = st.ctx.createStereoPanner();
    seat.pan.value = st.rnd() * 1.6 - 0.8;
    seat.connect(out);
    let at = st.rnd() * 3;
    while (at < seconds) at = phrase(st, play, at, seat) + 0.8 + st.rnd() * 4;
  }
}

/* the hum of a big room. It fades in as the piece before fades out */
function air(st: Studio, play: Tools, seconds: number, out: AudioNode) {
  const loud = st.ctx.createGain();
  loud.gain.setValueAtTime(0, 0);
  loud.gain.linearRampToValueAtTime(AIR, 0.5);
  loud.gain.setValueAtTime(AIR, seconds);
  loud.gain.linearRampToValueAtTime(0, seconds + 0.5);
  play.hiss(st, 0, seconds + 0.5).connect(play.filter(st, 'lowpass', 260)).connect(loud).connect(out);
}

const chips = (st: Studio, play: Tools, at: number, out: AudioNode) => {
  const many = 4 + Math.floor(st.rnd() * 6);
  for (let i = 0; i < many; i++) play.beat('bandpass', 2400 + st.rnd() * 1500, 3, 0.03, 0.5)(st, at + i * (0.05 + st.rnd() * 0.03), 0.5 + st.rnd() * 0.5, out);
};

const glass = (st: Studio, play: Tools, at: number, out: AudioNode) =>
  [2093, 3140, 4720].forEach((f, i) =>
    play
      .osc(st, 'sine', f, at, at + 1.2)
      .connect(play.ring(st, at, 0.16 / (i + 1), 0.7))
      .connect(out),
  );
const machine = (st: Studio, play: Tools, at: number, out: AudioNode) => {
  [784, 988, 1175, 1568].forEach((f, i) => play.PLAY.glock(st, f, at + i * 0.11, 0.2, 0.32, out));
};

/* everything but the band, for one piece of the loop. piece: which one, so the rare sounds stay rare */
function around(st: Studio, play: Tools, seconds: number, piece: number) {
  const wall = play.filter(st, 'lowpass', 1100, 0.5);
  wall.connect(play.place(st, 0, 0.5));
  air(st, play, seconds, wall);
  const talk = st.ctx.createGain();
  talk.gain.value = TALK;
  talk.connect(wall);
  crowd(st, play, seconds, talk);
  const heard = [chips];
  if (piece % 2) heard.push(glass);
  if (piece % 4 === 2) heard.push(machine);
  for (const sound of heard) sound(st, play, st.rnd() * seconds, play.place(st, st.rnd() * 1.4 - 0.7, 0.7, 0.35 * NEAR));
}

export const TUNES: Record<string, Tune> = {
  shop: {
    name: 'Through the doors', bpm: 84, bar: 4, unit: 0.5, swing: 0.14,
    sections: {A: {
      chords: 'Bbmaj7 G7 Cm7 F7 Dm7 G7 Cm7 F7 Ebmaj7 Ebm6 Dm7 G7 Cm7 F7 Bb6 F7',
      melody: [
        'F4*2 A4*2 D5*3 C5|B4*3 D5 F5*4|Eb5*2 D5 C5 G4*4|A4*2 C5 Eb5 D5*4',
        '. F5 . D5 A4*4|B4*2 D5 F5 Ab5*4|G5*3 Eb5 C5*2 Eb5*2|D5*2 C5 A4 F4*2 .*2',
        'G4*2 Bb4*2 D5*4|Gb5*3 Eb5 C5*4|F5*2 D5 A4 C5*4|B4*2 D5*2 F5*2 D5*2',
        'Eb5*3 D5 C5*2 G4*2|A4*2 C5*2 Eb5*2 D5 C5|Bb4*6 .*2|.*8',
      ].join('|'),
    }},
    form: [['A', 'piano', 0.6]],
    comp: [{ins: 'epiano', low: 55, steps: ['x....x..', '...x....'], vel: 0.35, hold: 1.6}],
    bass: {ins: 'upright', steps: ['R.3.5.w.'], vel: 0.65},
    drums: {ride: ['o.ooo.oo'], brush: ['..x...x.']}, room: 0.26,
    mix: {lead: [0.88], comp: [0.69], bass: 0.76, drums: 3.42},
    far: {cutoff: 650, level: 0.66}, around,
  },
};
