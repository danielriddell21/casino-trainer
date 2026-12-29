/* The song of Double Time: when each question meets the line, what a tap is worth, and how fast the song goes. It knows no screen and no pot.
   Time is counted in beats, so the song can speed up without anything jumping. */

export type Grade = 'perfect' | 'good' | 'right' | 'wrong' | 'missed';

/* a question coming down the road. beat: when it meets the line. lag: how much nearer it still looks, while it is wound back after a mistake.
   grade: once it is over, and `over` is when that was */
export interface Note<Ask> {
  id: number;
  beat: number;
  lag: number;
  ask: Ask;
  grade?: Grade;
  over?: number;
}

export interface Song<Ask> {
  at: number; // beats since the song began
  bpm: number;
  look: number; // how many beats of road can be seen
  notes: Note<Ask>[];
  made: number;
  score: number;
  row: number; // right in a row
  bestRow: number;
  right: number;
  wrong: number;
  lives: number;
  still: boolean; // Animations off: nothing moves, and the next question waits for the answer
}

export const LIVES = 3;
const SLOW = 92; // beats a minute, at the start
const FAST = 140;
const SLIP = 8; // how much slower the song goes after a mistake
const GAP = 4; // beats between questions
const DOUBLE_GAP = 2;
const DOUBLE_ROW = 20; // right in a row that starts double time
const LEAD = 8; // beats before the first question
const LOOK = 10;
const DOUBLE_LOOK = 6;
const QUEUE = 4; // questions made ahead
const REST = 6; // beats more after a mistake, to read the right answer
const REWIND = 4; // how many times faster than the song the road is wound back
const STAYS = 1.5; // beats a question stays once it is over
const STAYS_WRONG = 3.5;

/* how far from the line, in seconds. LATE is also when a question is gone */
const PERFECT = 0.1;
const GOOD = 0.22;
const LATE = 0.32;
const OPEN = 0.6; // a tap counts from this share of the gap before the line, so a double tap never answers the next one

const POINTS: Record<Grade, number> = { perfect: 100, good: 70, right: 40, wrong: 0, missed: 0 };

export function start<Ask>(still: boolean): Song<Ask> {
  return { at: 0, bpm: SLOW, look: LOOK, notes: [], made: 0, score: 0, row: 0, bestRow: 0, right: 0, wrong: 0, lives: LIVES, still };
}

export function doubled(song: Song<unknown>) {
  return song.row >= DOUBLE_ROW;
}

export function finished(song: Song<unknown>) {
  return song.lives <= 0;
}

/* what a right answer is multiplied by: one more for every ten in a row, up to 4 */
export function times(row: number) {
  return Math.min(4, 1 + Math.floor(row / 10));
}

/* the question a tap would answer */
export function nextUp<Ask>(song: Song<Ask>) {
  return song.notes.find(note => !note.grade);
}

function inSeconds(song: Song<unknown>, beats: number) {
  return (beats * 60) / song.bpm;
}

function gapNow(song: Song<unknown>) {
  return doubled(song) ? DOUBLE_GAP : GAP;
}

/* questions are made just ahead of when they are seen */
function fill<Ask>(song: Song<Ask>, ask: () => Ask) {
  const want = song.still ? 1 : QUEUE;
  while (song.notes.filter(note => !note.grade).length < want) {
    const last = song.notes.at(-1);
    let beat = last ? last.beat + gapNow(song) : LEAD;
    if (song.still) beat = song.at;
    song.notes.push({ id: song.made++, beat, lag: 0, ask: ask() });
  }
}

function settle<Ask>(song: Song<Ask>, note: Note<Ask>, grade: Grade) {
  note.grade = grade;
  note.over = song.at;
  if (POINTS[grade]) {
    song.right++;
    song.row++;
    song.bestRow = Math.max(song.bestRow, song.row);
    song.bpm = Math.min(FAST, song.bpm + 1);
    song.score += POINTS[grade] * times(song.row);
    return;
  }
  song.wrong++;
  song.lives--;
  rewind(song, note);
  song.row = 0;
  song.bpm = Math.max(SLOW, song.bpm - SLIP);
}

/* after a mistake what is still to come is wound back up the road, at the slower gap */
function rewind<Ask>(song: Song<Ask>, from: Note<Ask>) {
  let beat = Math.max(from.beat, Math.ceil(song.at)) + REST;
  for (const note of song.notes) {
    if (note.grade) continue;
    note.lag += beat - note.beat;
    note.beat = beat;
    beat += GAP;
  }
}

function gone(song: Song<unknown>, note: Note<unknown>) {
  if (note.over === undefined) return false;
  return song.still || song.at - note.over >= (POINTS[note.grade as Grade] ? STAYS : STAYS_WRONG);
}

/* moves the song on by some seconds. Returns the question that got past the line unanswered, if one did */
export function step<Ask>(song: Song<Ask>, seconds: number, ask: () => Ask) {
  const was = song.at;
  if (!finished(song)) song.at += (seconds * song.bpm) / 60;
  const look = doubled(song) ? DOUBLE_LOOK : LOOK;
  song.look += Math.sign(look - song.look) * Math.min(Math.abs(look - song.look), song.at - was);
  let missed: Note<Ask> | undefined;
  const next = nextUp(song);
  if (next && !song.still && inSeconds(song, song.at - next.beat) > LATE) {
    settle(song, next, 'missed');
    missed = next;
  }
  for (const note of song.notes) note.lag = Math.max(0, note.lag - (song.at - was) * REWIND);
  song.notes = song.notes.filter(note => !gone(song, note));
  if (!finished(song)) fill(song, ask);
  return missed;
}

/* a tap. ok: whether that was the right answer, asked only when the tap counts. Returns the question it answered, if any */
export function tap<Ask>(song: Song<Ask>, ok: (ask: Ask) => boolean) {
  const next = nextUp(song);
  if (!next || finished(song)) return undefined;
  const off = inSeconds(song, song.at - next.beat);
  if (!song.still && -off > inSeconds(song, gapNow(song)) * OPEN) return undefined;
  if (ok(next.ask)) settle(song, next, song.still ? 'good' : gradeOf(Math.abs(off)));
  else settle(song, next, 'wrong');
  return next;
}

function gradeOf(off: number): Grade {
  if (off <= PERFECT) return 'perfect';
  return off <= GOOD ? 'good' : 'right';
}

/* how near a moment of the song is, and so how big: a quarter at the far end of the road and 1 at the line */
export function near(song: Song<unknown>, beat: number) {
  return 1 / (1 + Math.max(-0.2, (beat - song.at) / song.look) * 3);
}
/* the same for a question. Once answered it stays where it was hit */
export function place(song: Song<unknown>, note: Note<unknown>) {
  return near(song, note.beat - note.lag + (note.over === undefined ? 0 : song.at - note.over));
}

/* the sounds of the band between two moments, one for every half beat gone by. bass: which of its four notes */
export function band(from: number, to: number, fast: boolean) {
  const heard: string[] = [];
  for (let half = Math.floor(from * 2) + 1; half <= Math.floor(to * 2); half++) {
    const inBar = half % 8;
    if (inBar === 0 || inBar === 4 || (fast && inBar === 3)) heard.push('kick');
    if (inBar === 2 || inBar === 6) heard.push('clap');
    if (half % 2 || fast) heard.push('hat');
    if (inBar !== 2 && inBar !== 6) heard.push(`bass${Math.floor(half / 8) % 4}`);
  }
  return heard;
}
