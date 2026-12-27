/* Career mode's tunes: 'uk' and 'intl' (the maps), 'venue0' to 'venue6' (missions) and 'boss0' to 'boss6'. stage.ts says which one fits the screen.
   How a tune is written is explained in packages/state/music.ts, which plays them. All of them are our own. */
import type { Tune } from '@casino/state';

export const TUNES: Record<string, Tune> = {
  uk: {
    name: 'The open road',
    bpm: 92,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'D A/C# Bm G D G Em A Bm G D A G A D D',
        melody:
          'F#4*3 A4 D5*2 C#5 B4|A4*4 E4*2 F#4*2|F#4*3 B4 D5*2 E5 D5|B4*6 .*2|A4*3 D5 F#5*2 E5 D5|B4*3 D5 G5*2 F#5 E5|E5*3 D5 B4*2 D5 B4|' +
          'A4*6 .*2|D5*2 F#5*2 B5*3 A5|G5*3 F#5 D5*4|F#5*3 E5 D5*2 A4*2|E5*6 F#5 G5|G5*3 F#5 E5*2 D5*2|C#5*3 D5 E5*2 C#5*2|D5*6 .*2|.*8',
      },
    },
    form: [
      ['A', 'flute', 0.8],
      ['A', 'fiddle', 0.55],
    ],
    comp: [
      { ins: 'nylon', low: 50, steps: ['01213121'], vel: 0.55 },
      { ins: 'strings', low: 55, steps: ['x...'], vel: 0.3, hold: 4 },
    ],
    bass: { ins: 'upright', steps: ['R...5.R.'], vel: 0.6 },
    drums: { shaker: ['..o...o.'], kick: ['o.......'] },
    room: 0.3,
    mix: { lead: [0.6, 1.29], comp: [0.63, 0.36], bass: 0.98, drums: 2.74 },
  },
  intl: {
    name: 'Window seat',
    bpm: 126,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'Fmaj7 Fmaj7 Gm7 C7 Am7 D7 Gm7 C7 Bbmaj7 Bbm6 Am7 D7 Gm7 C7 F6 C7',
        melody:
          'C5*3 A4 . C5*3|E5*3 D5 C5*4|. Bb4*2 D5 F5*2 D5*2|E5*3 D5 Bb4*2 G4*2|. C5*2 E5 G5*2 E5*2|F#5*3 E5 D5*2 C5*2|Bb4*3 D5 . F5*3|' +
          'E5*5 .*3|. D5*2 F5 A5*2 F5*2|Db5*3 F5 G5*4|E5*3 G5 . E5*3|D5*3 C5 A4*2 F#4*2|Bb4*3 D5 . F5*3|E5*2 D5*2 Bb4*2 G4*2|A4*3 C5 D5*4|.*8',
      },
    },
    form: [
      ['A', 'vibes', 0.8],
      ['A', 'flute', 0.7],
    ],
    comp: [
      { ins: 'nylon', low: 52, steps: ['x..x..x.', '.x..x.x.'], vel: 0.5, hold: 1.4 },
      { ins: 'strings', low: 60, steps: ['x...'], vel: 0.16, hold: 4 },
    ],
    bass: { ins: 'upright', steps: ['R..55..R'], vel: 0.65 },
    drums: { shaker: ['oxoooxoo'], rim: ['x..x..x.', '..x..x..'], kick: ['o..oo..o'] },
    room: 0.22,
    mix: { lead: [0.71, 0.69], comp: [0.48, 0.56], bass: 0.68, drums: 1.71 },
  },
  venue0: {
    name: 'Pier waltz',
    bpm: 176,
    bar: 3,
    unit: 0.5,
    sections: {
      A: {
        chords: 'C C C G7 G7 G7 G7 C C C7 F F Fm C G7 C',
        melody:
          'E5*2 G5*2 E5*2|C5*4 G4*2|E5*2 F5*2 E5*2|D5*6|D5*2 F5*2 D5*2|B4*4 G4*2|D5*2 E5*2 D5*2|C5*6|E5*2 G5*2 C6*2|Bb5*4 G5*2|' +
          'A5*2 Ab5*2 A5*2|F5*6|Ab5*2 G5*2 F5*2|E5*2 G5*2 E5*2|D5*2 B4*2 D5*2|C5*4 .*2',
      },
      B: {
        chords: 'F F C7 C7 C7 C7 F F F F7 Bb Bb Bdim F C7 G7',
        melody:
          'A5 . C6 . A5 .|F5 . A5 . F5 .|G5*2 F#5 G5 Bb5*2|E5*6|G5 . Bb5 . G5 .|E5 . G5 . E5 .|D5*2 E5*2 G5*2|A5*6|C6 . A5 . F5 .|' +
          'Eb5*2 F5*2 A5*2|D6*4 Bb5*2|F5*6|D5*2 F5*2 G#5*2|A5*2 C6*2 A5*2|G5*2 A5*2 E5*2|F5*2 D5*2 B4*2',
      },
    },
    form: [
      ['A', 'fair', 0.8],
      ['B', 'glock', 0.7],
      ['A', 'fair', 0.8],
      ['B', 'fair', 0.75],
    ],
    comp: [{ ins: 'fairsoft', low: 55, steps: ['.xx'], vel: 0.5, hold: 0.45 }],
    bass: { ins: 'tuba', steps: ['R..', '5..'], vel: 0.8 },
    drums: { kick: ['o..'], hat: ['.oo'], cymbal: ['x..', '', '', '', '', '', '', ''] },
    room: 0.18,
    mix: { lead: [0.83, 1.06, 0.83, 0.83], comp: [0.58], bass: 0.81, drums: 1.62 },
  },
  boss0: {
    name: 'Sugar rush',
    bpm: 158,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'Am Am E7 E7 E7 E7 Am Am Dm Dm Am Am B7 B7 E7 E7',
        melody:
          'A4 B4 C5 D#5 E5 . E5 .|F5 E5 D#5 E5 C5 . A4 .|G#4 A4 B4 D5 E5 . E5 .|F5 E5 D5 B4 G#4 . E4 .|B4 C5 D5 F5 E5 . E5 .|' +
          'G#5 F5 E5 D5 B4 . G#4 .|A4 B4 C5 D#5 E5 D#5 E5 F5|E5*2 C5*2 A4*2 .*2|D5 E5 F5 G#5 A5 . A5 .|A5 G#5 A5 F5 D5 . F5 .|' +
          'E5 D#5 E5 C5 A4 . C5 .|E5*2 A5*2 E5*2 C5*2|D#5 E5 F#5 A5 B5 . B5 .|A5 F#5 D#5 B4 F#5*2 D#5*2|E5 F5 E5 D5 B4 . G#4 .|' +
          'E4 F4 G#4 B4 D5 . E5 .',
      },
    },
    form: [
      ['A', 'fair', 0.8],
      ['A', 'glock', 0.8],
    ],
    comp: [{ ins: 'fairsoft', low: 55, steps: ['.x.x.x.x'], vel: 0.55, hold: 0.3 }],
    bass: { ins: 'tuba', steps: ['R.5.R.5.'], vel: 0.85 },
    drums: { kick: ['x...x...'], snare: ['..x...x.', '..x...xo'], hat: ['.o.o.o.o'], cymbal: ['x', '', '', '', '', '', '', ''] },
    room: 0.16,
    mix: { lead: [0.99, 0.86], comp: [0.51], bass: 0.66, drums: 0.86 },
  },
  venue1: {
    name: 'All-nighter',
    bpm: 128,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'G G Em Em C C D D Em Bm C G Am C D D7',
        melody:
          '.*2 B4 D5 E5*2 D5*2|B4*3 A4 G4*4|.*2 B4 D5 E5*2 G5*2|E5*3 D5 B4*4|.*2 C5 E5 G5*2 E5*2|A5*3 G5 E5*4|F#5*2 E5 D5 . E5 F#5*2|' +
          'D5*6 .*2|G5*3 F#5 E5*2 B4*2|D5*3 F#5 B4*4|E5*3 D5 C5*2 E5*2|D5*6 B4*2|C5*2 C5 D5 E5*2 C5*2|E5*2 E5 F#5 G5*2 E5*2|' +
          'A5*3 G5 F#5*2 E5*2|D5*4 .*4',
      },
    },
    form: [
      ['A', 'vibes', 0.8],
      ['A', 'brass', 0.6],
    ],
    comp: [
      { ins: 'epiano', low: 55, steps: ['x.x.x.x.'], vel: 0.45, hold: 0.7 },
      { ins: 'strings', low: 62, steps: ['x...'], vel: 0.24, hold: 4 },
    ],
    bass: { ins: 'finger', steps: ['R..R8.5.', 'R..R5.w.'], vel: 0.75 },
    drums: { kick: ['x...x...'], snare: ['o.x.o.x.'], tamb: ['oxoxoxox'] },
    room: 0.18,
    mix: { lead: [0.65, 1.07], comp: [0.46, 0.42], bass: 0.71, drums: 0.93 },
  },
  boss1: {
    name: 'Top of the bill',
    bpm: 138,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'Dm Dm Gm A7 Dm Bb Gm A7 F C Dm Bb Gm Dm A7 A7',
        melody:
          'D5 D5 . F5 . D5 A5*2|G5 F5 D5 C5 D5*4|G5 G5 . Bb5 . G5 D6*2|C#6 A5 G5 E5 C#5*4|D5 D5 . F5 . A5 D6*2|D6 C6 Bb5 F5 D5*4|' +
          'G5*2 A5 Bb5 . A5 G5*2|A5*5 .*3|C6*3 A5 F5*2 A5*2|G5*3 E5 C5*4|F5*3 E5 D5*2 F5*2|D5*4 Bb4*2 D5*2|G5 A5 Bb5 D6 . Bb5 G5*2|' +
          'F5 G5 A5 D6 . A5 F5*2|E5*2 G5*2 C#6*2 E6*2|A5*4 .*4',
      },
    },
    form: [
      ['A', 'piano', 0.9],
      ['A', 'brass', 0.65],
    ],
    comp: [
      { ins: 'piano', low: 50, steps: ['x..x..x.', 'x..x.xx.'], vel: 0.5, hold: 0.8 },
      { ins: 'brass', low: 57, steps: ['', '......xx'], vel: 0.35, hold: 0.4 },
    ],
    bass: { ins: 'finger', steps: ['R.R8.R5w'], vel: 0.8 },
    drums: { kick: ['x..xx...'], snare: ['..x...x.', '..x...xx'], hat: ['oooooooo'], tamb: ['..x...x.'] },
    room: 0.18,
    mix: { lead: [0.54, 1], comp: [0.2, 0.29], bass: 0.54, drums: 0.81 },
  },
  venue2: {
    name: 'Thistle and rain',
    bpm: 100,
    bar: 3,
    unit: 0.5,
    sections: {
      A: {
        chords: 'D D G D D Bm Em A G D Em Bm G A D D',
        melody:
          'A4*2 B4 D5*2 E5|F#5*2 E5 D5*3|B4*2 D5 G5*2 F#5|E5*2 D5 A4*3|A4*2 B4 D5*2 E5|F#5*2 A5 B5*3|G5*2 F#5 E5*2 D5|E5*6|B5*2 A5 G5*2 D5|' +
          'A5*2 F#5 D5*3|G5*2 F#5 E5*2 B4|D5*2 F#5 B4*3|B4*2 D5 G5*2 B5|A5*2 E5 C#5*2 E5|D5*6|.*6',
      },
    },
    form: [
      ['A', 'flute', 0.8],
      ['A', 'fiddle', 0.6],
    ],
    comp: [
      { ins: 'harp', low: 50, steps: ['012321'], vel: 0.6 },
      { ins: 'strings', low: 55, steps: ['x..'], vel: 0.22, hold: 3 },
    ],
    bass: { ins: 'drone', steps: ['R.....'], vel: 0.3, hold: 3 },
    drums: { frame: ['x..o..'] },
    room: 0.38,
    mix: { lead: [0.55, 1.2], comp: [0.58, 0.5], bass: 1.02, drums: 1.73 },
  },
  boss2: {
    name: 'The doctor calls the reel',
    bpm: 200,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'Em Em D D Em Em D Em',
        melody:
          'E4 B4 B4 A4 B4*2 E5 B4|G4 B4 E5 B4 G4 B4 E4 G4|F#4 A4 A4 G4 A4*2 D5 A4|F#4 A4 D5 A4 F#4 E4 D4 F#4|E4 B4 B4 A4 B4*2 E5 F#5|' +
          'G5 F#5 E5 D5 B4 D5 E5 G5|F#5 D5 A4 D5 F#4 A4 D5 B4|B4 G4 F#4 D4 E4*3 .',
      },
      B: {
        chords: 'G D Em D G D Bm Em',
        melody:
          'G5*2 F#5 G5 D5 G5 B5 G5|F#5*2 E5 F#5 A4 D5 F#5 D5|E5*2 G5 E5 B4 E5 G5 B5|A5 F#5 D5 F#5 A5 B5 A5 F#5|G5*2 B5 G5 D5 G5 B5 D6|' +
          'A5*2 F#5 A5 D5 F#5 A5 F#5|B5 A5 F#5 D5 B4 D5 F#5 A5|G5 F#5 D5 F#5 E5*4',
      },
    },
    form: [
      ['A', 'fiddle', 0.65],
      ['A', 'pipes', 0.5],
      ['B', 'fiddle', 0.65],
      ['B', 'pipes', 0.5],
    ],
    comp: [{ ins: 'steel', low: 52, steps: ['x..x..x.'], vel: 0.55, hold: 1 }],
    bass: { ins: 'upright', steps: ['R...5...'], vel: 0.75 },
    drums: { frame: ['x..o..x.'], march: ['o.oox.oo', 'o.ooxxoo'] },
    drone: ['E2', 'B2', 'E3'],
    room: 0.24,
    mix: { lead: [1.28, 2.48, 1.28, 2.48], comp: [0.54], bass: 0.65, drums: 1.12 },
  },
  venue3: {
    name: 'Members only',
    bpm: 118,
    bar: 4,
    unit: 0.5,
    swing: 0.13,
    sections: {
      A: {
        chords: 'Ebmaj7 Cm7 Fm7 Bb7 Gm7 C7 Fm7 Bb7 Abmaj7 Abm6 Gm7 C7 Fm7 Bb7 Eb6 Bb7',
        melody:
          '. G4 Bb4 C5 D5*2 Bb4*2|G4*3 Eb5 . D5 C5*2|. Ab4 C5 Eb5 G5*2 Eb5*2|F5*3 D5 Bb4*4|. Bb4 D5 F5 A5*2 F5*2|E5*3 G5 . E5 C5*2|' +
          'Ab4*2 C5 Eb5 . G5 F5*2|D5*4 .*4|. C5 Eb5 G5 Bb5*2 G5*2|Ab5*3 F5 Eb5*2 B4*2|D5*3 F5 . D5 Bb4*2|C5*2 Db5 C5 Bb4*2 G4*2|' +
          'Ab4*3 C5 Eb5*2 G5*2|F5*2 Eb5 D5 C5*2 Bb4*2|Eb5*5 .*3|.*8',
      },
    },
    form: [
      ['A', 'clarinet', 0.65],
      ['A', 'piano', 0.75],
    ],
    comp: [{ ins: 'piano', low: 55, steps: ['...x..x.', 'x....x..'], vel: 0.32, hold: 0.6 }],
    bass: { ins: 'upright', steps: ['R.3.5.w.'], vel: 0.8 },
    drums: { ride: ['x.xox.xo'], brush: ['..x...x.'] },
    room: 0.2,
    mix: { lead: [0.7, 0.65], comp: [0.33], bass: 0.61, drums: 2.56 },
  },
  boss3: {
    name: 'His lordship plays',
    bpm: 116,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'Cm G7 Cm Fm Bb Eb Ab G7 Cm Fm Bb Eb Ab Ddim G7 Cm',
        melody:
          'C5*2 Eb5 D5 C5 B4 C5 G4|D5*2 F5 Eb5 D5 C5 D5 G4|Eb5*2 G5 F5 Eb5 D5 Eb5 C5|F5*2 Ab5 G5 F5 Eb5 F5 C5|D5 F5 Bb5 F5 D5*2 F5*2|' +
          'Eb5 G5 Bb5 G5 Eb5*2 G5*2|C5 Eb5 Ab5 Eb5 C5*2 Eb5*2|D5*2 B4*2 G4*4|G5*2 Eb5 F5 G5 Ab5 G5 F5|Ab5*2 F5 G5 Ab5 Bb5 Ab5 G5|' +
          'F5*2 D5 Eb5 F5 G5 F5 Eb5|G5*2 Eb5 F5 G5*4|Ab5 G5 F5 Eb5 C5*2 Ab5*2|F5 Eb5 D5 C5 Ab4*2 F5*2|D5*2 Eb5 F5 B4*2 D5*2|C5*6 .*2',
      },
    },
    form: [
      ['A', 'harpsi', 0.8],
      ['A', 'strings', 0.75],
    ],
    comp: [
      { ins: 'harpsi', low: 48, steps: ['0121012101210121'], vel: 0.32 },
      { ins: 'strings', low: 55, steps: ['x.x.'], vel: 0.3, hold: 1.6 },
    ],
    bass: { ins: 'cello', steps: ['R.R.5.R.'], vel: 0.6, hold: 0.8 },
    drums: { timp: ['x.....oo', 'x.......'] },
    room: 0.32,
    mix: { lead: [4.11, 1.05], comp: [1.51, 0.4], bass: 1.04, drums: 1.3 },
  },
  venue4: {
    name: 'Harbour lights',
    bpm: 172,
    bar: 3,
    unit: 0.5,
    sections: {
      A: {
        chords: 'Am Am Dm Dm E7 E7 Am Am Am A7 Dm Dm B7 E7 Am E7',
        melody:
          'E5*2 D#5 E5 C5*2|A4*4 C5*2|F5*2 E5 F5 D5*2|A4*6|G#4 B4 D5 F5 E5*2|D5*2 B4*2 G#4*2|A4 C5 E5*2 A5*2|E5*6|A5*2 G#5 A5 E5*2|' +
          'G5*2 E5*2 C#5*2|F5*2 E5 F5 A5*2|D5*6|D#5*2 F#5*2 A5*2|G#5*2 F5*2 E5*2|A5*4 E5*2|.*6',
      },
      B: {
        chords: 'A A F#7 Bm E7 E7 A E7 A A7 D Dm A E7 Am E7',
        melody:
          'C#5*2 E5*2 A5*2|G#5*2 F#5*2 E5*2|C#5*2 E5*2 A#5*2|B5*6|D5*2 F#5*2 B5*2|G#5*2 F#5*2 D5*2|C#5*4 E5*2|B4*6|C#5*2 E5*2 A5*2|' +
          'B5*2 A5*2 G5*2|F#5*4 A5*2|F5*6|E5*2 A5*2 C#6*2|B5*2 G#5*2 E5*2|A5*6|.*6',
      },
    },
    form: [
      ['A', 'accordion', 0.7],
      ['B', 'accordion', 0.7],
      ['A', 'nylon', 0.95],
      ['B', 'accordion', 0.7],
    ],
    comp: [{ ins: 'steel', low: 52, steps: ['.xx'], vel: 0.5, hold: 0.4 }],
    bass: { ins: 'upright', steps: ['R..', '5..'], vel: 0.8 },
    drums: { brush: ['.oo'] },
    room: 0.22,
    mix: { lead: [1.12, 1.12, 1.32, 1.12], comp: [0.65], bass: 0.74, drums: 3 },
  },
  boss4: {
    name: 'Double or nothing',
    bpm: 122,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'Dm Dm A7 A7 Gm Dm A7 Dm Bb F Gm Dm Gm Dm E7 A7',
        melody:
          'A5*3 G#5 A5 F5 D5*2|.*2 D5 E5 F5 E5 D5*2|G5*3 F#5 G5 E5 C#5*2|.*2 C#5 E5 G5 Bb5 A5*2|Bb5*3 A5 G5*2 D5*2|A5*3 G5 F5*2 D5*2|' +
          'E5 F5 G5 E5 C#5*2 A4*2|D5*4 .*4|D6*3 C6 Bb5*2 F5*2|C6*3 Bb5 A5*2 F5*2|Bb5*2 A5 G5 D5*2 G5*2|A5*6 .*2|G5*3 A5 Bb5 A5 G5*2|' +
          'F5*3 G5 A5 G5 F5*2|E5*2 G#5*2 B5*2 D6*2|C#6*2 A5*2 E5*2 .*2',
      },
    },
    form: [
      ['A', 'fiddle', 0.7],
      ['A', 'accordion', 0.7],
    ],
    comp: [
      { ins: 'piano', low: 50, steps: ['x.x.x.xx'], vel: 0.5, hold: 0.45 },
      { ins: 'strings', low: 57, steps: ['x..x..x.'], vel: 0.24, hold: 0.7 },
    ],
    bass: { ins: 'cello', steps: ['R..R5.R.'], vel: 0.75, hold: 0.7 },
    drums: { kick: ['x..xx...'], rim: ['..x...x.'], march: ['......oo'] },
    room: 0.24,
    mix: { lead: [1.02, 1.08], comp: [0.19, 0.7], bass: 0.87, drums: 1.1 },
  },
  venue5: {
    name: 'Porch light',
    bpm: 112,
    bar: 4,
    unit: 0.5,
    swing: 0.08,
    sections: {
      A: {
        chords: 'G G C G G Em D7 D7 C C G Em C D7 G D7',
        melody:
          '.*2 D5 E5 G5*2 E5*2|D5*2 B4*2 G4*4|. E5 G5 A5 C6*2 A5*2|G5*3 E5 D5*4|.*2 D5 E5 G5*2 A5*2|B5*3 A5 G5*2 E5*2|F#5*2 D5 E5 F#5*2 A5*2|' +
          'D5*6 .*2|C6*3 B5 A5*2 G5*2|E5*3 G5 C5*4|D5*3 E5 G5*2 B5*2|G5*3 E5 B4*4|C5*2 E5*2 G5*2 A5*2|F#5*3 E5 D5*2 C5*2|B4*2 D5 B4 G4*4|.*8',
      },
    },
    form: [
      ['A', 'fiddle', 0.65],
      ['A', 'steel', 1],
    ],
    comp: [
      { ins: 'banjo', low: 55, steps: ['0213021302130213'], vel: 0.42 },
      { ins: 'steel', low: 52, steps: ['..x...x.'], vel: 0.45, hold: 0.8 },
    ],
    bass: { ins: 'upright', steps: ['R...5...'], vel: 0.85 },
    drums: { kick: ['x...x...'], brush: ['.oxo.oxo'] },
    room: 0.18,
    mix: { lead: [1.08, 2.3], comp: [1.08, 0.68], bass: 0.68, drums: 1.44 },
  },
  boss5: {
    name: 'High noon',
    bpm: 108,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'Em Em C D Em G D B7 Am Em C B7 Am C B7 Em',
        melody:
          'B4*2 E5 F#5 G5*4|F#5*2 E5 D5 B4*4|C5*2 E5 G5 A5*2 G5*2|F#5*6 D5*2|B4*2 E5 F#5 G5*4|B5*3 A5 G5*2 D5*2|A5*3 G5 F#5*2 D5*2|' +
          'B4*2 D#5*2 F#5*4|C6*3 B5 A5*2 E5*2|B5*3 A5 G5*2 E5*2|G5*3 F#5 E5*2 C5*2|D#5*4 F#5*4|E5*2 A5*2 C6*3 B5|G5*3 E5 C5*4|' +
          'B4*2 D#5*2 F#5*2 A5*2|E5*6 .*2',
      },
    },
    form: [
      ['A', 'whistle', 0.7],
      ['A', 'brass', 0.65],
    ],
    comp: [
      { ins: 'twang', low: 40, steps: ['0.0100.10.0100.1'], vel: 0.6, hold: 0.5 },
      { ins: 'strings', low: 55, steps: ['x...'], vel: 0.32, hold: 4 },
    ],
    bass: { ins: 'finger', steps: ['R..RR..R'], vel: 0.7 },
    drums: { kick: ['x..xx..x'], march: ['o.ooo.ooo.ooo.oo'], snare: ['..x...x.'], bell: ['x', '', '', ''] },
    room: 0.36,
    mix: { lead: [0.55, 0.9], comp: [0.42, 0.33], bass: 1.01, drums: 0.81 },
  },
  venue6: {
    name: 'Neon and brass',
    bpm: 140,
    bar: 4,
    unit: 0.5,
    swing: 0.13,
    sections: {
      A: {
        chords: 'Bb6 G7 Cm7 F7 Bb6 Bb7 Eb6 Ebm6 Bb6 G7 Cm7 F7 D7 G7 C7 F7',
        melody:
          '. F5 D5 F5 . G5 F5*2|D5*2 B4 D5 . F5 D5*2|. Eb5 C5 Eb5 . G5 Eb5*2|F5*3 Eb5 C5*2 A4*2|. F5 D5 F5 . Bb5 F5*2|Ab5*3 F5 D5*4|' +
          'G5*2 Bb5*2 G5 Eb5 .*2|Gb5*3 Eb5 Bb4*4|F5 F5 . D5 . Bb4 D5*2|G5 F5 . D5 . B4 D5*2|Eb5 G5 . Bb5 . G5 Eb5*2|A5*2 F5*2 Eb5*2 C5*2|' +
          'F#5*3 A5 . C6 A5*2|F5*3 G5 . B5 G5*2|E5 E5 . G5 . Bb5 G5*2|A5*2 . F5 A5 .*3',
      },
    },
    form: [
      ['A', 'brass', 0.65],
      ['A', 'clarinet', 0.65],
    ],
    comp: [
      { ins: 'piano', low: 55, steps: ['x..x....', '..x..x..'], vel: 0.4, hold: 0.5 },
      { ins: 'brass', low: 53, steps: ['', '', '', '...x..x.'], vel: 0.4, hold: 0.4 },
    ],
    bass: { ins: 'upright', steps: ['R.3.5.w.'], vel: 0.85 },
    drums: { kick: ['o.o.o.o.'], ride: ['x.xox.xo'], hat: ['..x...x.'], snare: ['', '', '', '.....o.x'] },
    room: 0.2,
    mix: { lead: [1.1, 0.77], comp: [0.28, 0.32], bass: 0.5, drums: 1.44 },
  },
  boss6: {
    name: 'The Legend',
    bpm: 122,
    bar: 4,
    unit: 0.5,
    sections: {
      A: {
        chords: 'Cm Cm Ab Bb Cm Eb Fm G7 Ab Bb Cm Cm Fm Ab G7 G7',
        melody:
          'G5*3 Eb5 C5*4|.*2 C5 D5 Eb5*2 G5*2|Ab5*3 G5 Eb5*4|F5*3 Eb5 D5*2 Bb4*2|G5*3 Eb5 C6*4|Bb5*3 G5 Eb5*4|Ab5*2 C6*2 Ab5*2 F5*2|' +
          'G5*4 B4*2 D5*2|C6*4 Ab5*2 Eb5*2|D6*4 Bb5*2 F5*2|Eb6*3 D6 C6*4|G5*6 .*2|C6*2 Ab5*2 F5*2 Ab5*2|Eb5*2 Ab5*2 C6*2 Eb6*2|' +
          'D6*4 B5*2 G5*2|F5*2 D5*2 B4*2 .*2',
      },
    },
    form: [
      ['A', 'brass', 0.65],
      ['A', 'synth', 0.6],
    ],
    comp: [
      { ins: 'neon', low: 60, steps: ['0123210301232103'], vel: 0.34 },
      { ins: 'strings', low: 55, steps: ['x...'], vel: 0.38, hold: 4 },
    ],
    bass: { ins: 'synthbass', steps: ['RR8RRR8RRR8RRR8R'], vel: 0.6 },
    drums: {
      kick: ['x...x...x...x...'],
      snare: ['....x.......x...', '....x.......x.xx'],
      hat: ['..x...x...x...x.'],
      cymbal: ['x', '', '', '', '', '', '', ''],
    },
    room: 0.24,
    mix: { lead: [0.91, 0.95], comp: [0.78, 0.28], bass: 0.37, drums: 0.76 },
  },
};
