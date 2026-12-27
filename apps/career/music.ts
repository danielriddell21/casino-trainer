/* Career mode's music. Owns every tune, the instruments that play them, and starting and stopping them.
   There are no audio files: a tune is written out below as notes and chords, drawn once into a loop when it is first needed, and played from memory.
   career.js loads this file and says which tune fits the screen: 'uk' and 'intl' (the maps), 'venue0' to 'venue6' (missions) and 'boss0' to 'boss6'.
   All the tunes are our own. */
import { app } from '@casino/state';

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
   mix: how loud each part is, measured so the melody always sits on top and no tune is louder than another. */
const TUNES = {
  uk: {
    name: 'The open road', bpm: 92, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'D A/C# Bm G D G Em A Bm G D A G A D D',
      melody: 'F#4*3 A4 D5*2 C#5 B4|A4*4 E4*2 F#4*2|F#4*3 B4 D5*2 E5 D5|B4*6 .*2|A4*3 D5 F#5*2 E5 D5|B4*3 D5 G5*2 F#5 E5|E5*3 D5 B4*2 D5 B4|A4*6 .*2|D5*2 F#5*2 B5*3 A5|G5*3 F#5 D5*4|F#5*3 E5 D5*2 A4*2|E5*6 F#5 G5|G5*3 F#5 E5*2 D5*2|C#5*3 D5 E5*2 C#5*2|D5*6 .*2|.*8',
    }},
    form: [['A', 'flute', 0.8], ['A', 'fiddle', 0.55]],
    comp: [{ins: 'nylon', low: 50, steps: ['01213121'], vel: 0.55}, {ins: 'strings', low: 55, steps: ['x...'], vel: 0.3, hold: 4}],
    bass: {ins: 'upright', steps: ['R...5.R.'], vel: 0.6},
    drums: {shaker: ['..o...o.'], kick: ['o.......']}, room: 0.3,
    mix: {lead: [0.6, 1.29], comp: [0.63, 0.36], bass: 0.98, drums: 2.74},
  },
  intl: {
    name: 'Window seat', bpm: 126, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'Fmaj7 Fmaj7 Gm7 C7 Am7 D7 Gm7 C7 Bbmaj7 Bbm6 Am7 D7 Gm7 C7 F6 C7',
      melody: 'C5*3 A4 . C5*3|E5*3 D5 C5*4|. Bb4*2 D5 F5*2 D5*2|E5*3 D5 Bb4*2 G4*2|. C5*2 E5 G5*2 E5*2|F#5*3 E5 D5*2 C5*2|Bb4*3 D5 . F5*3|E5*5 .*3|. D5*2 F5 A5*2 F5*2|Db5*3 F5 G5*4|E5*3 G5 . E5*3|D5*3 C5 A4*2 F#4*2|Bb4*3 D5 . F5*3|E5*2 D5*2 Bb4*2 G4*2|A4*3 C5 D5*4|.*8',
    }},
    form: [['A', 'vibes', 0.8], ['A', 'flute', 0.7]],
    comp: [{ins: 'nylon', low: 52, steps: ['x..x..x.', '.x..x.x.'], vel: 0.5, hold: 1.4}, {ins: 'strings', low: 60, steps: ['x...'], vel: 0.16, hold: 4}],
    bass: {ins: 'upright', steps: ['R..55..R'], vel: 0.65},
    drums: {shaker: ['oxoooxoo'], rim: ['x..x..x.', '..x..x..'], kick: ['o..oo..o']}, room: 0.22,
    mix: {lead: [0.71, 0.69], comp: [0.48, 0.56], bass: 0.68, drums: 1.71},
  },
  venue0: {
    name: 'Pier waltz', bpm: 176, bar: 3, unit: 0.5,
    sections: {A: {
      chords: 'C C C G7 G7 G7 G7 C C C7 F F Fm C G7 C',
      melody: 'E5*2 G5*2 E5*2|C5*4 G4*2|E5*2 F5*2 E5*2|D5*6|D5*2 F5*2 D5*2|B4*4 G4*2|D5*2 E5*2 D5*2|C5*6|E5*2 G5*2 C6*2|Bb5*4 G5*2|A5*2 Ab5*2 A5*2|F5*6|Ab5*2 G5*2 F5*2|E5*2 G5*2 E5*2|D5*2 B4*2 D5*2|C5*4 .*2',
    }, B: {
      chords: 'F F C7 C7 C7 C7 F F F F7 Bb Bb Bdim F C7 G7',
      melody: 'A5 . C6 . A5 .|F5 . A5 . F5 .|G5*2 F#5 G5 Bb5*2|E5*6|G5 . Bb5 . G5 .|E5 . G5 . E5 .|D5*2 E5*2 G5*2|A5*6|C6 . A5 . F5 .|Eb5*2 F5*2 A5*2|D6*4 Bb5*2|F5*6|D5*2 F5*2 G#5*2|A5*2 C6*2 A5*2|G5*2 A5*2 E5*2|F5*2 D5*2 B4*2',
    }},
    form: [['A', 'fair', 0.8], ['B', 'glock', 0.7], ['A', 'fair', 0.8], ['B', 'fair', 0.75]],
    comp: [{ins: 'fairsoft', low: 55, steps: ['.xx'], vel: 0.5, hold: 0.45}],
    bass: {ins: 'tuba', steps: ['R..', '5..'], vel: 0.8},
    drums: {kick: ['o..'], hat: ['.oo'], cymbal: ['x..', '', '', '', '', '', '', '']}, room: 0.18,
    mix: {lead: [0.83, 1.06, 0.83, 0.83], comp: [0.58], bass: 0.81, drums: 1.62},
  },
  boss0: {
    name: 'Sugar rush', bpm: 158, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'Am Am E7 E7 E7 E7 Am Am Dm Dm Am Am B7 B7 E7 E7',
      melody: 'A4 B4 C5 D#5 E5 . E5 .|F5 E5 D#5 E5 C5 . A4 .|G#4 A4 B4 D5 E5 . E5 .|F5 E5 D5 B4 G#4 . E4 .|B4 C5 D5 F5 E5 . E5 .|G#5 F5 E5 D5 B4 . G#4 .|A4 B4 C5 D#5 E5 D#5 E5 F5|E5*2 C5*2 A4*2 .*2|D5 E5 F5 G#5 A5 . A5 .|A5 G#5 A5 F5 D5 . F5 .|E5 D#5 E5 C5 A4 . C5 .|E5*2 A5*2 E5*2 C5*2|D#5 E5 F#5 A5 B5 . B5 .|A5 F#5 D#5 B4 F#5*2 D#5*2|E5 F5 E5 D5 B4 . G#4 .|E4 F4 G#4 B4 D5 . E5 .',
    }},
    form: [['A', 'fair', 0.8], ['A', 'glock', 0.8]],
    comp: [{ins: 'fairsoft', low: 55, steps: ['.x.x.x.x'], vel: 0.55, hold: 0.3}],
    bass: {ins: 'tuba', steps: ['R.5.R.5.'], vel: 0.85},
    drums: {kick: ['x...x...'], snare: ['..x...x.', '..x...xo'], hat: ['.o.o.o.o'], cymbal: ['x', '', '', '', '', '', '', '']}, room: 0.16,
    mix: {lead: [0.99, 0.86], comp: [0.51], bass: 0.66, drums: 0.86},
  },
  venue1: {
    name: 'All-nighter', bpm: 128, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'G G Em Em C C D D Em Bm C G Am C D D7',
      melody: '.*2 B4 D5 E5*2 D5*2|B4*3 A4 G4*4|.*2 B4 D5 E5*2 G5*2|E5*3 D5 B4*4|.*2 C5 E5 G5*2 E5*2|A5*3 G5 E5*4|F#5*2 E5 D5 . E5 F#5*2|D5*6 .*2|G5*3 F#5 E5*2 B4*2|D5*3 F#5 B4*4|E5*3 D5 C5*2 E5*2|D5*6 B4*2|C5*2 C5 D5 E5*2 C5*2|E5*2 E5 F#5 G5*2 E5*2|A5*3 G5 F#5*2 E5*2|D5*4 .*4',
    }},
    form: [['A', 'vibes', 0.8], ['A', 'brass', 0.6]],
    comp: [{ins: 'epiano', low: 55, steps: ['x.x.x.x.'], vel: 0.45, hold: 0.7}, {ins: 'strings', low: 62, steps: ['x...'], vel: 0.24, hold: 4}],
    bass: {ins: 'finger', steps: ['R..R8.5.', 'R..R5.w.'], vel: 0.75},
    drums: {kick: ['x...x...'], snare: ['o.x.o.x.'], tamb: ['oxoxoxox']}, room: 0.18,
    mix: {lead: [0.65, 1.07], comp: [0.46, 0.42], bass: 0.71, drums: 0.93},
  },
  boss1: {
    name: 'Top of the bill', bpm: 138, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'Dm Dm Gm A7 Dm Bb Gm A7 F C Dm Bb Gm Dm A7 A7',
      melody: 'D5 D5 . F5 . D5 A5*2|G5 F5 D5 C5 D5*4|G5 G5 . Bb5 . G5 D6*2|C#6 A5 G5 E5 C#5*4|D5 D5 . F5 . A5 D6*2|D6 C6 Bb5 F5 D5*4|G5*2 A5 Bb5 . A5 G5*2|A5*5 .*3|C6*3 A5 F5*2 A5*2|G5*3 E5 C5*4|F5*3 E5 D5*2 F5*2|D5*4 Bb4*2 D5*2|G5 A5 Bb5 D6 . Bb5 G5*2|F5 G5 A5 D6 . A5 F5*2|E5*2 G5*2 C#6*2 E6*2|A5*4 .*4',
    }},
    form: [['A', 'piano', 0.9], ['A', 'brass', 0.65]],
    comp: [{ins: 'piano', low: 50, steps: ['x..x..x.', 'x..x.xx.'], vel: 0.5, hold: 0.8}, {ins: 'brass', low: 57, steps: ['', '......xx'], vel: 0.35, hold: 0.4}],
    bass: {ins: 'finger', steps: ['R.R8.R5w'], vel: 0.8},
    drums: {kick: ['x..xx...'], snare: ['..x...x.', '..x...xx'], hat: ['oooooooo'], tamb: ['..x...x.']}, room: 0.18,
    mix: {lead: [0.54, 1], comp: [0.2, 0.29], bass: 0.54, drums: 0.81},
  },
  venue2: {
    name: 'Thistle and rain', bpm: 100, bar: 3, unit: 0.5,
    sections: {A: {
      chords: 'D D G D D Bm Em A G D Em Bm G A D D',
      melody: 'A4*2 B4 D5*2 E5|F#5*2 E5 D5*3|B4*2 D5 G5*2 F#5|E5*2 D5 A4*3|A4*2 B4 D5*2 E5|F#5*2 A5 B5*3|G5*2 F#5 E5*2 D5|E5*6|B5*2 A5 G5*2 D5|A5*2 F#5 D5*3|G5*2 F#5 E5*2 B4|D5*2 F#5 B4*3|B4*2 D5 G5*2 B5|A5*2 E5 C#5*2 E5|D5*6|.*6',
    }},
    form: [['A', 'flute', 0.8], ['A', 'fiddle', 0.6]],
    comp: [{ins: 'harp', low: 50, steps: ['012321'], vel: 0.6}, {ins: 'strings', low: 55, steps: ['x..'], vel: 0.22, hold: 3}],
    bass: {ins: 'drone', steps: ['R.....'], vel: 0.3, hold: 3},
    drums: {frame: ['x..o..']}, room: 0.38,
    mix: {lead: [0.55, 1.2], comp: [0.58, 0.5], bass: 1.02, drums: 1.73},
  },
  boss2: {
    name: 'The doctor calls the reel', bpm: 200, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'Em Em D D Em Em D Em',
      melody: 'E4 B4 B4 A4 B4*2 E5 B4|G4 B4 E5 B4 G4 B4 E4 G4|F#4 A4 A4 G4 A4*2 D5 A4|F#4 A4 D5 A4 F#4 E4 D4 F#4|E4 B4 B4 A4 B4*2 E5 F#5|G5 F#5 E5 D5 B4 D5 E5 G5|F#5 D5 A4 D5 F#4 A4 D5 B4|B4 G4 F#4 D4 E4*3 .',
    }, B: {
      chords: 'G D Em D G D Bm Em',
      melody: 'G5*2 F#5 G5 D5 G5 B5 G5|F#5*2 E5 F#5 A4 D5 F#5 D5|E5*2 G5 E5 B4 E5 G5 B5|A5 F#5 D5 F#5 A5 B5 A5 F#5|G5*2 B5 G5 D5 G5 B5 D6|A5*2 F#5 A5 D5 F#5 A5 F#5|B5 A5 F#5 D5 B4 D5 F#5 A5|G5 F#5 D5 F#5 E5*4',
    }},
    form: [['A', 'fiddle', 0.65], ['A', 'pipes', 0.5], ['B', 'fiddle', 0.65], ['B', 'pipes', 0.5]],
    comp: [{ins: 'steel', low: 52, steps: ['x..x..x.'], vel: 0.55, hold: 1}],
    bass: {ins: 'upright', steps: ['R...5...'], vel: 0.75},
    drums: {frame: ['x..o..x.'], march: ['o.oox.oo', 'o.ooxxoo']}, drone: ['E2', 'B2', 'E3'], room: 0.24,
    mix: {lead: [1.28, 2.48, 1.28, 2.48], comp: [0.54], bass: 0.65, drums: 1.12},
  },
  venue3: {
    name: 'Members only', bpm: 118, bar: 4, unit: 0.5, swing: 0.13,
    sections: {A: {
      chords: 'Ebmaj7 Cm7 Fm7 Bb7 Gm7 C7 Fm7 Bb7 Abmaj7 Abm6 Gm7 C7 Fm7 Bb7 Eb6 Bb7',
      melody: '. G4 Bb4 C5 D5*2 Bb4*2|G4*3 Eb5 . D5 C5*2|. Ab4 C5 Eb5 G5*2 Eb5*2|F5*3 D5 Bb4*4|. Bb4 D5 F5 A5*2 F5*2|E5*3 G5 . E5 C5*2|Ab4*2 C5 Eb5 . G5 F5*2|D5*4 .*4|. C5 Eb5 G5 Bb5*2 G5*2|Ab5*3 F5 Eb5*2 B4*2|D5*3 F5 . D5 Bb4*2|C5*2 Db5 C5 Bb4*2 G4*2|Ab4*3 C5 Eb5*2 G5*2|F5*2 Eb5 D5 C5*2 Bb4*2|Eb5*5 .*3|.*8',
    }},
    form: [['A', 'clarinet', 0.65], ['A', 'piano', 0.75]],
    comp: [{ins: 'piano', low: 55, steps: ['...x..x.', 'x....x..'], vel: 0.32, hold: 0.6}],
    bass: {ins: 'upright', steps: ['R.3.5.w.'], vel: 0.8},
    drums: {ride: ['x.xox.xo'], brush: ['..x...x.']}, room: 0.2,
    mix: {lead: [0.7, 0.65], comp: [0.33], bass: 0.61, drums: 2.56},
  },
  boss3: {
    name: 'His lordship plays', bpm: 116, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'Cm G7 Cm Fm Bb Eb Ab G7 Cm Fm Bb Eb Ab Ddim G7 Cm',
      melody: 'C5*2 Eb5 D5 C5 B4 C5 G4|D5*2 F5 Eb5 D5 C5 D5 G4|Eb5*2 G5 F5 Eb5 D5 Eb5 C5|F5*2 Ab5 G5 F5 Eb5 F5 C5|D5 F5 Bb5 F5 D5*2 F5*2|Eb5 G5 Bb5 G5 Eb5*2 G5*2|C5 Eb5 Ab5 Eb5 C5*2 Eb5*2|D5*2 B4*2 G4*4|G5*2 Eb5 F5 G5 Ab5 G5 F5|Ab5*2 F5 G5 Ab5 Bb5 Ab5 G5|F5*2 D5 Eb5 F5 G5 F5 Eb5|G5*2 Eb5 F5 G5*4|Ab5 G5 F5 Eb5 C5*2 Ab5*2|F5 Eb5 D5 C5 Ab4*2 F5*2|D5*2 Eb5 F5 B4*2 D5*2|C5*6 .*2',
    }},
    form: [['A', 'harpsi', 0.8], ['A', 'strings', 0.75]],
    comp: [{ins: 'harpsi', low: 48, steps: ['0121012101210121'], vel: 0.32}, {ins: 'strings', low: 55, steps: ['x.x.'], vel: 0.3, hold: 1.6}],
    bass: {ins: 'cello', steps: ['R.R.5.R.'], vel: 0.6, hold: 0.8},
    drums: {timp: ['x.....oo', 'x.......']}, room: 0.32,
    mix: {lead: [4.11, 1.05], comp: [1.51, 0.4], bass: 1.04, drums: 1.3},
  },
  venue4: {
    name: 'Harbour lights', bpm: 172, bar: 3, unit: 0.5,
    sections: {A: {
      chords: 'Am Am Dm Dm E7 E7 Am Am Am A7 Dm Dm B7 E7 Am E7',
      melody: 'E5*2 D#5 E5 C5*2|A4*4 C5*2|F5*2 E5 F5 D5*2|A4*6|G#4 B4 D5 F5 E5*2|D5*2 B4*2 G#4*2|A4 C5 E5*2 A5*2|E5*6|A5*2 G#5 A5 E5*2|G5*2 E5*2 C#5*2|F5*2 E5 F5 A5*2|D5*6|D#5*2 F#5*2 A5*2|G#5*2 F5*2 E5*2|A5*4 E5*2|.*6',
    }, B: {
      chords: 'A A F#7 Bm E7 E7 A E7 A A7 D Dm A E7 Am E7',
      melody: 'C#5*2 E5*2 A5*2|G#5*2 F#5*2 E5*2|C#5*2 E5*2 A#5*2|B5*6|D5*2 F#5*2 B5*2|G#5*2 F#5*2 D5*2|C#5*4 E5*2|B4*6|C#5*2 E5*2 A5*2|B5*2 A5*2 G5*2|F#5*4 A5*2|F5*6|E5*2 A5*2 C#6*2|B5*2 G#5*2 E5*2|A5*6|.*6',
    }},
    form: [['A', 'accordion', 0.7], ['B', 'accordion', 0.7], ['A', 'nylon', 0.95], ['B', 'accordion', 0.7]],
    comp: [{ins: 'steel', low: 52, steps: ['.xx'], vel: 0.5, hold: 0.4}],
    bass: {ins: 'upright', steps: ['R..', '5..'], vel: 0.8},
    drums: {brush: ['.oo']}, room: 0.22,
    mix: {lead: [1.12, 1.12, 1.32, 1.12], comp: [0.65], bass: 0.74, drums: 3},
  },
  boss4: {
    name: 'Double or nothing', bpm: 122, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'Dm Dm A7 A7 Gm Dm A7 Dm Bb F Gm Dm Gm Dm E7 A7',
      melody: 'A5*3 G#5 A5 F5 D5*2|.*2 D5 E5 F5 E5 D5*2|G5*3 F#5 G5 E5 C#5*2|.*2 C#5 E5 G5 Bb5 A5*2|Bb5*3 A5 G5*2 D5*2|A5*3 G5 F5*2 D5*2|E5 F5 G5 E5 C#5*2 A4*2|D5*4 .*4|D6*3 C6 Bb5*2 F5*2|C6*3 Bb5 A5*2 F5*2|Bb5*2 A5 G5 D5*2 G5*2|A5*6 .*2|G5*3 A5 Bb5 A5 G5*2|F5*3 G5 A5 G5 F5*2|E5*2 G#5*2 B5*2 D6*2|C#6*2 A5*2 E5*2 .*2',
    }},
    form: [['A', 'fiddle', 0.7], ['A', 'accordion', 0.7]],
    comp: [{ins: 'piano', low: 50, steps: ['x.x.x.xx'], vel: 0.5, hold: 0.45}, {ins: 'strings', low: 57, steps: ['x..x..x.'], vel: 0.24, hold: 0.7}],
    bass: {ins: 'cello', steps: ['R..R5.R.'], vel: 0.75, hold: 0.7},
    drums: {kick: ['x..xx...'], rim: ['..x...x.'], march: ['......oo']}, room: 0.24,
    mix: {lead: [1.02, 1.08], comp: [0.19, 0.7], bass: 0.87, drums: 1.1},
  },
  venue5: {
    name: 'Porch light', bpm: 112, bar: 4, unit: 0.5, swing: 0.08,
    sections: {A: {
      chords: 'G G C G G Em D7 D7 C C G Em C D7 G D7',
      melody: '.*2 D5 E5 G5*2 E5*2|D5*2 B4*2 G4*4|. E5 G5 A5 C6*2 A5*2|G5*3 E5 D5*4|.*2 D5 E5 G5*2 A5*2|B5*3 A5 G5*2 E5*2|F#5*2 D5 E5 F#5*2 A5*2|D5*6 .*2|C6*3 B5 A5*2 G5*2|E5*3 G5 C5*4|D5*3 E5 G5*2 B5*2|G5*3 E5 B4*4|C5*2 E5*2 G5*2 A5*2|F#5*3 E5 D5*2 C5*2|B4*2 D5 B4 G4*4|.*8',
    }},
    form: [['A', 'fiddle', 0.65], ['A', 'steel', 1]],
    comp: [{ins: 'banjo', low: 55, steps: ['0213021302130213'], vel: 0.42}, {ins: 'steel', low: 52, steps: ['..x...x.'], vel: 0.45, hold: 0.8}],
    bass: {ins: 'upright', steps: ['R...5...'], vel: 0.85},
    drums: {kick: ['x...x...'], brush: ['.oxo.oxo']}, room: 0.18,
    mix: {lead: [1.08, 2.3], comp: [1.08, 0.68], bass: 0.68, drums: 1.44},
  },
  boss5: {
    name: 'High noon', bpm: 108, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'Em Em C D Em G D B7 Am Em C B7 Am C B7 Em',
      melody: 'B4*2 E5 F#5 G5*4|F#5*2 E5 D5 B4*4|C5*2 E5 G5 A5*2 G5*2|F#5*6 D5*2|B4*2 E5 F#5 G5*4|B5*3 A5 G5*2 D5*2|A5*3 G5 F#5*2 D5*2|B4*2 D#5*2 F#5*4|C6*3 B5 A5*2 E5*2|B5*3 A5 G5*2 E5*2|G5*3 F#5 E5*2 C5*2|D#5*4 F#5*4|E5*2 A5*2 C6*3 B5|G5*3 E5 C5*4|B4*2 D#5*2 F#5*2 A5*2|E5*6 .*2',
    }},
    form: [['A', 'whistle', 0.7], ['A', 'brass', 0.65]],
    comp: [{ins: 'twang', low: 40, steps: ['0.0100.10.0100.1'], vel: 0.6, hold: 0.5}, {ins: 'strings', low: 55, steps: ['x...'], vel: 0.32, hold: 4}],
    bass: {ins: 'finger', steps: ['R..RR..R'], vel: 0.7},
    drums: {kick: ['x..xx..x'], march: ['o.ooo.ooo.ooo.oo'], snare: ['..x...x.'], bell: ['x', '', '', '']}, room: 0.36,
    mix: {lead: [0.55, 0.9], comp: [0.42, 0.33], bass: 1.01, drums: 0.81},
  },
  venue6: {
    name: 'Neon and brass', bpm: 140, bar: 4, unit: 0.5, swing: 0.13,
    sections: {A: {
      chords: 'Bb6 G7 Cm7 F7 Bb6 Bb7 Eb6 Ebm6 Bb6 G7 Cm7 F7 D7 G7 C7 F7',
      melody: '. F5 D5 F5 . G5 F5*2|D5*2 B4 D5 . F5 D5*2|. Eb5 C5 Eb5 . G5 Eb5*2|F5*3 Eb5 C5*2 A4*2|. F5 D5 F5 . Bb5 F5*2|Ab5*3 F5 D5*4|G5*2 Bb5*2 G5 Eb5 .*2|Gb5*3 Eb5 Bb4*4|F5 F5 . D5 . Bb4 D5*2|G5 F5 . D5 . B4 D5*2|Eb5 G5 . Bb5 . G5 Eb5*2|A5*2 F5*2 Eb5*2 C5*2|F#5*3 A5 . C6 A5*2|F5*3 G5 . B5 G5*2|E5 E5 . G5 . Bb5 G5*2|A5*2 . F5 A5 .*3',
    }},
    form: [['A', 'brass', 0.65], ['A', 'clarinet', 0.65]],
    comp: [{ins: 'piano', low: 55, steps: ['x..x....', '..x..x..'], vel: 0.4, hold: 0.5}, {ins: 'brass', low: 53, steps: ['', '', '', '...x..x.'], vel: 0.4, hold: 0.4}],
    bass: {ins: 'upright', steps: ['R.3.5.w.'], vel: 0.85},
    drums: {kick: ['o.o.o.o.'], ride: ['x.xox.xo'], hat: ['..x...x.'], snare: ['', '', '', '.....o.x']}, room: 0.2,
    mix: {lead: [1.1, 0.77], comp: [0.28, 0.32], bass: 0.5, drums: 1.44},
  },
  boss6: {
    name: 'The Legend', bpm: 122, bar: 4, unit: 0.5,
    sections: {A: {
      chords: 'Cm Cm Ab Bb Cm Eb Fm G7 Ab Bb Cm Cm Fm Ab G7 G7',
      melody: 'G5*3 Eb5 C5*4|.*2 C5 D5 Eb5*2 G5*2|Ab5*3 G5 Eb5*4|F5*3 Eb5 D5*2 Bb4*2|G5*3 Eb5 C6*4|Bb5*3 G5 Eb5*4|Ab5*2 C6*2 Ab5*2 F5*2|G5*4 B4*2 D5*2|C6*4 Ab5*2 Eb5*2|D6*4 Bb5*2 F5*2|Eb6*3 D6 C6*4|G5*6 .*2|C6*2 Ab5*2 F5*2 Ab5*2|Eb5*2 Ab5*2 C6*2 Eb6*2|D6*4 B5*2 G5*2|F5*2 D5*2 B4*2 .*2',
    }},
    form: [['A', 'brass', 0.65], ['A', 'synth', 0.6]],
    comp: [{ins: 'neon', low: 60, steps: ['0123210301232103'], vel: 0.34}, {ins: 'strings', low: 55, steps: ['x...'], vel: 0.38, hold: 4}],
    bass: {ins: 'synthbass', steps: ['RR8RRR8RRR8RRR8R'], vel: 0.6},
    drums: {kick: ['x...x...x...x...'], snare: ['....x.......x...', '....x.......x.xx'], hat: ['..x...x...x...x.'], cymbal: ['x', '', '', '', '', '', '', '']}, room: 0.24,
    mix: {lead: [0.91, 0.95], comp: [0.78, 0.28], bass: 0.37, drums: 0.76},
  },
};

/* ---- reading the notes ---- */
const LETTER = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
const SHIFT = {'#': 1, b: -1};
const KIND = {'': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim: [0, 3, 6]};
const pitchClass = s => LETTER[s[0]] + (SHIFT[s[1]] || 0);
const midi = s => pitchClass(s) + 12 * (Number(s.at(-1)) + 1);
const hertz = m => 440 * 2 ** ((m - 69) / 12);

function chordOf(text) {
  const [, root, kind, under] = /^([A-G][#b]?)([^/]*)(?:\/(.+))?$/.exec(text);
  const from = pitchClass(root);
  return {root: from, bass: under ? pitchClass(under) : from, notes: KIND[kind].map(n => (from + n) % 12), fifth: KIND[kind][2], third: KIND[kind][1]};
}

/* the melody as bars of {m, at, len}, in steps from the start of the bar */
function melodyOf(text) {
  return text.split('|').map(bar => {
    let at = 0;
    const notes = [];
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
function voicing(chord, low) {
  return chord.notes.map(n => low + ((n - low) % 12 + 12) % 12).sort((a, b) => a - b);
}

/* ---- instruments: each is play(studio, hertz, start, seconds, loudness) ---- */
function dice(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* attack, hold and release of one note */
function shape(st, at, len, loud, attack, release) {
  const g = st.ctx.createGain();
  const end = at + Math.max(len, attack);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + attack);
  g.gain.setValueAtTime(loud, end);
  g.gain.setTargetAtTime(0, end, release / 4);
  return g;
}

function ring(st, at, loud, decay) {
  const g = st.ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.004);
  g.gain.setTargetAtTime(0, at + 0.004, decay / 4);
  return g;
}

function osc(st, type, f, at, end, cents = 0) {
  const o = st.ctx.createOscillator();
  if (typeof type === 'string') o.type = type;
  else o.setPeriodicWave(type);
  o.frequency.value = f;
  o.detune.value = cents;
  o.start(at);
  o.stop(end);
  return o;
}

function filter(st, type, f, q = 0.7) {
  const b = st.ctx.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  return b;
}

/* a wave from the strength of each harmonic */
function wave(st, key, parts) {
  st.waves[key] ||= st.ctx.createPeriodicWave(new Float32Array(parts.length + 1), new Float32Array([0, ...parts]));
  return st.waves[key];
}

/* a slow wobble on pitch that comes in after the note has started, as a player's would */
function vibrato(st, list, at, end, rate, cents, wait = 0.18) {
  const lfo = osc(st, 'sine', rate, at, end);
  const g = st.ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.setValueAtTime(0, at + wait);
  g.gain.linearRampToValueAtTime(cents, at + wait + 0.25);
  lfo.connect(g);
  list.forEach(o => g.connect(o.detune));
}

/* a real string's sound: a burst of noise that goes round and round and loses its brightness (Karplus and Strong) */
function stringBuffer(st, f, bright, seconds) {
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

function plucked({bright, seconds, body = 0, level = 1, cut = 0.12}) {
  return (st, f, at, len, loud, out) => {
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
function sustained({type = 'sawtooth', cents = [0], cutoff, bright = 0, attack, release, level, wobble = 0, rate = 5.2, sweep = 0, breath = 0}: any) {
  return (st, f, at, len, loud, out) => {
    const end = at + len + release * 1.6;
    const g = shape(st, at, len * 0.96, loud * level / Math.sqrt(cents.length), attack, release);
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
function struck({ratio, depth, decay, level, tine = 0, tremolo = 0}) {
  return (st, f, at, len, loud, out) => {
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
      osc(st, 'sine', Math.min(f * 4, 14000), at, at + 0.3).connect(t).connect(out);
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
function pianoNote(st, f, at, len, loud, out) {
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

function synthBass(st, f, at, len, loud, out) {
  const g = shape(st, at, Math.min(len, 0.16), loud * 0.5, 0.004, 0.08);
  const lp = filter(st, 'lowpass', 300, 5);
  lp.frequency.setValueAtTime(1500, at);
  lp.frequency.setTargetAtTime(260, at, 0.05);
  [osc(st, 'sawtooth', f, at, at + len + 0.3), osc(st, 'square', f / 2, at, at + len + 0.3)].forEach(o => o.connect(lp));
  lp.connect(g).connect(out);
}

const together = (...all) => (...a) => all.forEach(f => f(...a));
const FAIR = [1, 0.7, 0.5, 0.45, 0.1, 0.2, 0, 0.25];
const PLAY = {
  nylon: plucked({bright: 0.35, seconds: 1.8, body: 220, level: 0.75}),
  harp: plucked({bright: 0.45, seconds: 2.4, level: 0.7, cut: 0.6}),
  steel: plucked({bright: 0.7, seconds: 1.8, body: 180, level: 0.6}),
  banjo: plucked({bright: 0.95, seconds: 0.7, body: 700, level: 0.5}),
  twang: plucked({bright: 0.8, seconds: 2, body: 900, level: 0.6}),
  harpsi: together(plucked({bright: 0.98, seconds: 1.4, level: 0.4, cut: 0.05}), (st, f, at, len, loud, out) => PLAY.harpsi2(st, f * 2, at, len, loud * 0.45, out)),
  harpsi2: plucked({bright: 0.98, seconds: 0.9, level: 0.4, cut: 0.05}),
  upright: together(plucked({bright: 0.18, seconds: 1.3, body: 110, level: 0.75, cut: 0.05}), (st, f, at, len, loud, out) => osc(st, 'sine', f, at, at + 0.8).connect(ring(st, at, loud * 0.4, 0.55)).connect(out)),
  finger: sustained({type: [1, 0.55, 0.3, 0.14, 0.08], cutoff: 500, bright: 1.5, attack: 0.006, release: 0.08, level: 0.5}),
  tuba: sustained({type: [1, 0.6, 0.35, 0.15, 0.06], cutoff: 420, bright: 1, attack: 0.02, release: 0.08, level: 0.55}),
  cello: sustained({cents: [-4, 4], cutoff: 700, bright: 2, attack: 0.03, release: 0.12, level: 0.38, wobble: 8}),
  drone: sustained({cents: [-3, 3], cutoff: 260, bright: 2, attack: 0.25, release: 0.5, level: 0.5}),
  synthbass: synthBass,
  piano: pianoNote,
  epiano: struck({ratio: 1, depth: 1.6, decay: 1.4, level: 0.4, tine: 0.05}),
  vibes: struck({ratio: 4, depth: 0.7, decay: 1.8, level: 0.5, tremolo: 0.35}),
  glock: struck({ratio: 3.5, depth: 1.1, decay: 1.1, level: 0.36, tine: 0.05}),
  neon: sustained({cents: [-7, 7], cutoff: 1100, bright: 1, attack: 0.004, release: 0.14, level: 0.34, sweep: 3500}),
  synth: sustained({cents: [-9, 0, 9], cutoff: 1800, bright: 2, attack: 0.02, release: 0.25, level: 0.42, wobble: 12}),
  flute: sustained({type: [1, 0.28, 0.1, 0.03], cutoff: 5000, attack: 0.045, release: 0.12, level: 0.42, wobble: 14, rate: 5, breath: 0.35}),
  whistle: sustained({type: [1, 0.04, 0.02], cutoff: 6000, attack: 0.05, release: 0.12, level: 0.46, wobble: 26, rate: 5.6, breath: 0.2}),
  clarinet: sustained({type: [1, 0.04, 0.55, 0.04, 0.3, 0.03, 0.14, 0.02, 0.06], cutoff: 1500, bright: 2, attack: 0.03, release: 0.08, level: 0.4, wobble: 7}),
  fiddle: sustained({cents: [-5, 5], cutoff: 1500, bright: 2.2, attack: 0.045, release: 0.1, level: 0.36, wobble: 16, rate: 5.8}),
  pipes: sustained({type: [1, 0.9, 0.8, 0.7, 0.5, 0.45, 0.3, 0.25, 0.15, 0.1], cents: [-3, 4], cutoff: 2600, bright: 1, attack: 0.012, release: 0.04, level: 0.24}),
  accordion: sustained({type: [1, 0.75, 0.6, 0.5, 0.4, 0.3, 0.2, 0.15, 0.1], cents: [-9, 0, 9], cutoff: 2600, bright: 1, attack: 0.03, release: 0.08, level: 0.36}),
  fair: sustained({type: FAIR, cents: [-6, 6], cutoff: 6000, attack: 0.012, release: 0.05, level: 0.34, wobble: 9, rate: 6.5, breath: 0.15}),
  fairsoft: sustained({type: [1, 0.4, 0.2, 0.2], cents: [-5, 5], cutoff: 2200, attack: 0.012, release: 0.05, level: 0.26}),
  strings: sustained({cents: [-10, 0, 10], cutoff: 1300, bright: 1.6, attack: 0.09, release: 0.35, level: 0.34}),
  brass: sustained({cents: [-6, 0, 6], cutoff: 900, bright: 1.6, attack: 0.03, release: 0.09, level: 0.42, sweep: 2600, wobble: 9}),
};

/* ---- drums ---- */
function hiss(st, at, end) {
  const s = st.ctx.createBufferSource();
  s.buffer = st.noise;
  s.loop = true;
  s.start(at, st.rnd());
  s.stop(end);
  return s;
}
const beat = (type, f, q, decay, level) => (st, at, loud, out) => hiss(st, at, at + decay * 1.6).connect(filter(st, type, f, q)).connect(ring(st, at, loud * level, decay)).connect(out);
const thud = (from, to, drop, decay, level) => (st, at, loud, out) => {
  const o = osc(st, 'sine', from, at, at + decay * 1.6);
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + drop);
  o.connect(ring(st, at, loud * level, decay)).connect(out);
};
const HIT = {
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
  bell: (st, at, loud, out) => [1, 2.01, 2.76, 5.4].forEach((r, i) => osc(st, 'sine', 164.8 * r, at, at + 4).connect(ring(st, at, loud * 0.2 / (i + 1), 3 / (i + 1))).connect(out)),
};

/* ---- from notes to sound ---- */
function lineup(name) {
  const t = TUNES[name];
  const read = Object.fromEntries(Object.entries<any>(t.sections).map(([k, s]) => [k, {chords: s.chords.split(' ').map(chordOf), bars: melodyOf(s.melody)}]));
  const bars = t.form.flatMap(([k, lead, vel], part) => read[k].bars.map((melody, i) => ({melody, chord: read[k].chords[i], lead, vel, part})));
  return {t, bars, seconds: bars.length * t.bar * 60 / t.bpm};
}

function roomBuffer(ctx, rnd) {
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
function place(st, pan, room, loud = 1) {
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
function clockOf(st, t) {
  const beatLen = 60 / t.bpm;
  return (bar, pos) => {
    const inBeat = pos - Math.floor(pos);
    const late = Math.abs(inBeat - 0.5) < 0.01 ? t.swing || 0 : 0;
    return Math.max(0, (bar * t.bar + pos + late) * beatLen + (st.rnd() - 0.5) * 0.009);
  };
}

function eachStep(steps, bar, t, go) {
  const row = steps[bar % steps.length];
  [...row].forEach((c, i) => {
    if (c !== '.') go(c, i * t.bar / row.length, t.bar / row.length);
  });
}

function bassNote(c, chord, next, low = 28) {
  const up = pc => low + ((pc - low) % 12 + 12) % 12;
  const root = up(chord.bass);
  if (c === '8') return root + 12;
  if (c === '5') return root + (root + chord.fifth > low + 16 ? chord.fifth - 12 : chord.fifth);
  if (c === '3') return root + chord.third;
  if (c === 'w') return up(next.bass) - 1;
  return root;
}

function playBand(st, {t, bars}, from, to) {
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
      const pick = s === 'x' ? notes : [notes[s % notes.length] + 12 * Math.floor(s / notes.length)];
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

function studio(seconds, kept) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const st = {...kept, ctx, waves: {}, out: ctx.createGain(), room: ctx.createConvolver()};
  st.room.buffer = kept.echo;
  st.out.connect(ctx.destination);
  st.room.connect(ctx.destination);
  return st;
}

/* a few bars at a time, because a phone slows down with thousands of notes waiting. onPart gets each piece as it is ready, so a tune can start before it is finished.
   What rings on past the last bar goes back to the start, so the loop has no seam. go() says whether the tune is still wanted */
async function draw(name, onPart = (...part) => {}, go = () => true) {
  const tune = lineup(name);
  const barLen = tune.t.bar * 60 / tune.t.bpm;
  const rnd = dice(name.length * 7919 + name.codePointAt(name.length - 1));
  const paper = new OfflineAudioContext(2, 1, RATE);
  const loop = paper.createBuffer(2, Math.round(tune.seconds * RATE), RATE);
  const noise = paper.createBuffer(1, RATE * 2, RATE);
  noise.getChannelData(0).forEach((_, i, d) => { d[i] = rnd() * 2 - 1; });
  const kept = {rnd, noise, echo: roomBuffer(paper, rnd), strings: {}};
  for (let from = 0; from < tune.bars.length; from += PART) {
    const st = studio(PART * barLen + TAIL, kept);
    playBand(st, tune, from, from + PART);
    const made = await st.ctx.startRendering();
    if (!go()) return null;
    const at = Math.round(from * barLen * RATE);
    for (let c = 0; c < 2; c++) {
      const to = loop.getChannelData(c);
      const bit = made.getChannelData(c);
      for (let i = 0; i < bit.length; i++) to[(at + i) % to.length] += bit[i];
    }
    onPart(made, from * barLen, tune.seconds);
  }
  return loop;
}

/* ---- playing ---- */
let now = null; // the tune playing: its name, its own volume, and the pieces that sound
let wanted = ''; // the tune the screen asks for, kept while the app is out of sight
const loops = new Map(); // the last two tunes, so map and table don't draw theirs again

function source(ctx, buffer, out, at, late = 0) {
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  s.connect(out);
  s.start(at, late);
  return s;
}

function loopFrom(tune, ctx, buffer, at) {
  const s = source(ctx, buffer, tune.out, at);
  s.loop = true;
  tune.playing.push(s);
}

function keep(name, buffer) {
  loops.delete(name);
  loops.set(name, buffer);
  if (loops.size > 2) loops.delete(loops.keys().next().value);
}

/* the first time round, each piece plays as it is drawn; the finished loop takes over when it comes round again */
async function begin(ctx, tune) {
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

function hush(seconds) {
  if (!now) return;
  const {ctx, out, playing} = now;
  now = null;
  out.gain.cancelScheduledValues(ctx.currentTime);
  out.gain.setTargetAtTime(0, ctx.currentTime, seconds / 4);
  playing.forEach(s => s.stop(ctx.currentTime + seconds));
}

function start(ctx) {
  const out = ctx.createGain();
  out.gain.value = LEVEL;
  out.connect(ctx.destination);
  now = {name: wanted, ctx, out, playing: []};
  return begin(ctx, now);
}

/* ctx is the app's own sound, already allowed to play by a tap */
let sound = null;
function play(name, ctx) {
  wanted = name;
  sound = ctx;
  if ((now?.name === name && now.ctx === ctx) || document.hidden) return;
  hush(0.8);
  void start(ctx);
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

app.Music = {TUNES, draw, lineup, melodyOf, play, stop, playing: () => now?.name || ''};
