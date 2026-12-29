/* Loose Chip's picture, painted on a canvas: a park at night in the shape of the four suits, with a roulette wheel to loop. The world is laid out at one size
   and scaled to fit, upright or sideways */
import { isRed, WHEEL } from '@casino/rules';
import type { TableCard } from '@casino/state';
import { coinArt, heroArt, type Pose, sprite } from '../art.ts';
import { LOOKS } from '../ask.ts';
import { type Dash, JUMP, looseAt, RING, RING_IN, RING_OUT } from './dash.ts';

const CHIP = 38; // the chip, from the middle to its edge
const RAMP = 560; // how long the upper track of a split is
const DECK = 82; // and how high
const SLOPE = 170;
const FONT = 'system-ui,sans-serif';
const GOLD = '#e0bf63';
const INK = '#1b1b1b';

type C = CanvasRenderingContext2D;
type Paint = ReturnType<typeof sprite>;
type Shown = Extract<Pose, 'jump' | 'trip' | 'roll'>;

/* where the picture is seen from. left and top: how much of the screen the question takes */
export interface View {
  w: number;
  h: number;
  left: number;
  top: number;
}

/* the world's scale and its fixed places, in its own pixels */
export function stage({ w, h, left, top }: View) {
  const ground = h * (left || w >= h ? 0.8 : 0.76);
  const scale = Math.max(0.3, Math.min((ground - top) / 330, (w - left) / 370));
  return { scale, width: w / scale, height: h / scale, left: left / scale, ground: ground / scale, chip: left / scale + 84 };
}
type Stage = ReturnType<typeof stage>;

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/* the height of the upper track, this far past the fork */
export function deck(past: number) {
  return DECK * smooth(past / SLOPE) * smooth((RAMP - past) / SLOPE);
}

function wheelArt() {
  const step = (2 * Math.PI) / WHEEL.length;
  const at = (turn: number, r: number) => `${(Math.sin(turn) * r).toFixed(1)} ${(Math.cos(turn) * r).toFixed(1)}`;
  const colour = (n: number) => {
    if (n === 0) return '#1d8a4b';
    return isRed(n) ? '#b8222d' : '#17171a';
  };
  /* zero is at the foot, where the chip comes in */
  const pockets = WHEEL.map((n, i) => {
    const a = (i - 0.5) * step;
    const b = (i + 0.5) * step;
    return `<path d="M${at(a, RING - 3)}L${at(b, RING - 3)}L${at(b, RING - 28)}L${at(a, RING - 28)}Z" fill="${colour(n)}" stroke="${GOLD}"/>` +
      `<text transform="translate(${at(i * step, RING - 16)}) rotate(${((-i * step * 180) / Math.PI).toFixed(1)})" y="4">${n}</text>`;
  });
  const size = 2 * RING + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-size / 2} ${-size / 2} ${size} ${size}" width="${size}" height="${size}">` +
    `<g font-family="${FONT}" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">${pockets.join('')}</g>` +
    `<circle r="${RING}" fill="none" stroke="#8a5a2b" stroke-width="7"/><circle r="${RING - 29}" fill="none" stroke="${GOLD}" stroke-width="3"/></svg>`;
}

let art: { coin: Paint; wheel: Paint; hero: Record<Shown, Paint> } | undefined;
/* made once, for the game and the cabinet */
function drawn() {
  art ||= {
    coin: sprite(coinArt()),
    wheel: sprite(wheelArt()),
    hero: { jump: sprite(heroArt('jump')), trip: sprite(heroArt('trip')), roll: sprite(heroArt('roll')) },
  };
  return art;
}

const SPADE = 'M0 -300C-50 -200 -140 -150 -140 -70C-140 10 -50 10 -20 -30L-50 60L50 60L20 -30C50 10 140 10 140 -70C140 -150 50 -200 0 -300Z';
const CLUB = 'M-62 -290a62 62 0 1 1 124 0a62 62 0 1 1 -124 0M-135 -165a66 66 0 1 1 132 0a66 66 0 1 1 -132 0M3 -165a66 66 0 1 1 132 0a66 66 0 1 1 -132 0M-20 -250H20V-100L50 60H-50L-20 -100Z';

function backdrop(c: C, s: Stage, gone: number) {
  c.fillStyle = '#0f3a3a';
  c.fillRect(0, 0, s.width, s.height);
  c.fillStyle = '#d8ca90';
  c.beginPath();
  c.arc(s.left + (s.width - s.left) * 0.8, Math.max(56, s.ground - 300), 38, 0, 7);
  c.fill();
  c.fillStyle = '#14504a';
  const spade = new Path2D(SPADE);
  const club = new Path2D(CLUB);
  for (let x = -((gone * 0.2) % 640) - 60; x < s.width + 160; x += 320) {
    const second = Math.round((x + ((gone * 0.2) % 640) + 60) / 320) % 2;
    c.save();
    c.translate(x, s.ground + 20);
    c.scale(0.75, 0.75);
    c.fill(second ? club : spade);
    c.restore();
  }
  c.fillStyle = '#1b6a50';
  for (let x = -((gone * 0.5) % 150) - 40; x < s.width + 130; x += 150) {
    c.beginPath();
    c.ellipse(x, s.ground + 30, 120, 74, 0, 0, 7);
    c.fill();
  }
}

function floor(c: C, s: Stage, gone: number) {
  c.fillStyle = '#4a2417';
  c.fillRect(0, s.ground, s.width, s.height - s.ground);
  c.fillStyle = '#5d2f1f';
  for (let row = 0, y = s.ground + 38; y < s.height + 10; y += 40, row++) {
    for (let x = -(gone % 44) + (row % 2) * 22; x < s.width + 10; x += 44) {
      c.beginPath();
      c.moveTo(x, y - 10);
      c.lineTo(x + 9, y);
      c.lineTo(x, y + 10);
      c.lineTo(x - 9, y);
      c.fill();
    }
  }
  c.fillStyle = '#1f7a52';
  c.fillRect(0, s.ground, s.width, 14);
  c.fillStyle = GOLD;
  c.fillRect(0, s.ground + 14, s.width, 4);
}

function tag(c: C, x: number, y: number, text: string, colour: string) {
  c.font = `900 17px ${FONT}`;
  const w = c.measureText(text).width + 24;
  c.fillStyle = colour;
  c.beginPath();
  c.roundRect(x - w / 2, y - 15, w, 30, 15);
  c.fill();
  c.fillStyle = INK;
  c.fillText(text, x, y + 1);
}

function cardBox(c: C) {
  c.fillStyle = '#fffdf6';
  c.beginPath();
  c.roundRect(-29, -41, 58, 82, 8);
  c.fill();
}

function faceDown(c: C, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.rotate(0.1);
  cardBox(c);
  c.fillStyle = '#7f1f28';
  c.beginPath();
  c.roundRect(-24, -36, 48, 72, 5);
  c.fill();
  c.strokeStyle = GOLD;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(0, -18);
  c.lineTo(13, 0);
  c.lineTo(0, 18);
  c.lineTo(-13, 0);
  c.closePath();
  c.stroke();
  c.restore();
}

function faceUp(c: C, x: number, y: number, card: TableCard, turn: number) {
  c.save();
  c.translate(x, y);
  c.scale(Math.max(0.05, turn), 1);
  cardBox(c);
  c.fillStyle = card.s === '♥' || card.s === '♦' ? '#c8202f' : INK;
  c.font = `900 32px ${FONT}`;
  c.fillText(card.r, 0, -12);
  c.font = `26px ${FONT}`;
  c.fillText(`${card.s}\uFE0E`, 0, 20);
  c.restore();
}

/* the answer roulette proposes, on a sign to jump at */
function sign(c: C, x: number, y: number, text: string) {
  c.font = `900 26px ${FONT}`;
  const w = Math.max(76, c.measureText(text).width + 30);
  c.fillStyle = '#0a2a1c';
  c.strokeStyle = GOLD;
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(x - w / 2, y - 33, w, 66, 16);
  c.fill();
  c.stroke();
  c.fillStyle = '#f4efe1';
  c.fillText(text, x, y + 1);
}

function ramp(c: C, s: Stage, x: number) {
  const line = (down: number) => {
    c.beginPath();
    for (let past = 0; past <= RAMP; past += 14) c.lineTo(x + past, s.ground + down - deck(past));
    c.stroke();
  };
  c.lineCap = 'butt';
  c.strokeStyle = GOLD;
  c.lineWidth = 18;
  line(9);
  c.strokeStyle = '#1f7a52';
  c.lineWidth = 13;
  line(6);
}

/* what is ahead: the fork first, if there is one, then the card or the sign */
function ahead(c: C, s: Stage, d: Dash) {
  if (d.phase !== 'ask') return;
  const x = d.still ? s.chip + 150 : s.chip + d.card;
  const y = s.ground - CHIP - JUMP;
  const roulette = d.q.g === 'rl';
  if (d.fork !== null && !d.still) tag(c, s.chip + d.fork + 60, s.ground - 118, 'Jump: split', LOOKS.P);
  if (x < s.width + 100) {
    if (roulette) sign(c, x, y, d.q.offer || '');
    else faceDown(c, x, y);
    if (d.still) return;
    tag(c, x, y - 62, roulette ? 'Jump: yes' : 'Jump: hit', LOOKS.H);
    tag(c, x, s.ground - 22, roulette ? 'Roll under: no' : 'Roll under: stand', LOOKS.S);
  }
}

function loose(c: C, s: Stage, d: Dash, coin: Paint) {
  if (d.phase !== 'spill') return;
  d.loose.filter(k => !k.got).forEach(k => {
    const at = looseAt(k, d.t);
    coin(c, s.chip + at.x, s.ground - CHIP - at.y + 15, 1);
  });
}

function streaks(c: C, x: number, y: number) {
  c.strokeStyle = '#ffffff8c';
  c.lineWidth = 4;
  c.lineCap = 'round';
  [-22, -4, 14].forEach((down, i) => {
    c.beginPath();
    c.moveTo(x - 46, y + down);
    c.lineTo(x - 80 - i * 12, y + down);
    c.stroke();
  });
}

/* where the chip is and what he looks like. high: off the ground */
export function chipNow(d: Dash): { x: number; high: number; turn: number; pose: Shown } {
  if (d.phase === 'loop') {
    const turn = 2 * Math.PI * smooth((d.part() - RING_IN) / (RING_OUT - RING_IN));
    const reach = RING - 30 - CHIP;
    return { x: Math.sin(turn) * reach, high: (1 - Math.cos(turn)) * reach, turn: d.spin - turn, pose: 'roll' };
  }
  if (d.phase === 'fall' || d.phase === 'trip' || (d.phase === 'spill' && d.t < 0.5)) {
    const time = Math.min(1, d.t / 0.5);
    return { x: 0, high: Math.max(d.high * (1 - time), Math.sin(time * Math.PI) * 60), turn: -0.35 * time, pose: 'trip' };
  }
  if (d.phase === 'still') {
    if (!d.last?.ok) return { x: 0, high: 0, turn: -0.35, pose: 'trip' };
    return d.last.move === 'S' ? { x: 0, high: 0, turn: 0, pose: 'roll' } : { x: 0, high: 90, turn: 0.2, pose: 'jump' };
  }
  if (d.high > 2) return { x: 0, high: d.high, turn: d.hops === 2 ? d.spin : 0.2, pose: 'jump' };
  return { x: 0, high: 0, turn: d.spin, pose: 'roll' };
}

/* the card a hit or a double turned over */
function dealt(c: C, s: Stage, d: Dash) {
  const card = d.last?.cards?.at(-1);
  if (!card || d.phase === 'ask' || (d.phase === 'loop' && d.t > 0.4)) return;
  faceUp(c, s.chip + 70, s.ground - CHIP - JUMP - 30 * (d.still ? 1 : Math.min(1, d.t * 4)), card, d.still ? 1 : Math.min(1, d.t * 6));
}

export function paint(c: C, v: View, d: Dash) {
  const pics = drawn();
  const s = stage(v);
  d.sight = s.width - s.chip;
  c.save();
  c.scale(s.scale, s.scale);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  backdrop(c, s, d.gone);
  /* on a narrow screen he moves over while he loops, or half the wheel would be out of sight */
  const over = d.phase === 'loop' ? Math.max(0, s.left + RING + 8 - s.chip) * smooth(Math.min(d.part() / RING_IN, (1 - d.part()) / (1 - RING_OUT))) : 0;
  const ring = s.chip + over + d.ringAt - d.gone;
  if (ring < s.width + RING && ring > -RING) pics.wheel(c, ring, s.ground + 6, 1);
  floor(c, s, d.gone);
  const fork = s.chip + d.forkAt - d.gone;
  const split = d.phase === 'twin';
  /* a fork he rolled past is gone, or it would hang under the card */
  if (!d.still && (split || d.fork !== null || (d.last?.move === 'P' && d.phase !== 'ask')) && fork < s.width) ramp(c, s, fork);
  ahead(c, s, d);
  dealt(c, s, d);
  loose(c, s, d, pics.coin);
  const at = chipNow(d);
  /* a picture turns round the middle of its box, 12 below the middle of the chip, so it is moved to turn round the chip */
  const hero = (x: number, high: number, pose: Shown, turn: number) => {
    const y = s.ground - CHIP - high;
    pics.hero[pose](c, x - 12 * Math.sin(turn), y + 12 * Math.cos(turn) + 65, 1, turn);
  };
  const rushing = split || (d.phase === 'ask' && (d.hops > 0 || d.low));
  if (rushing) streaks(c, s.chip + at.x, s.ground - CHIP - at.high);
  hero(s.chip + over + at.x, at.high, at.pose, at.turn);
  if (split) hero(s.chip + 46, Math.max(deck(d.gone - d.forkAt + 46), 0), 'roll', d.spin + 1);
  c.restore();
}

/* so the pictures are there before the first go */
export const ready = () => { drawn(); };
