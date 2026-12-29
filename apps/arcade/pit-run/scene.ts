/* Pit Run's picture, painted on a canvas: a casino carpet running to the horizon, slot machines down both sides, the gates, the coins and the player.
   Everything is placed by its depth: one lens makes the far things small */
import { coinArt, heroArt, type Pose, sprite } from '../art.ts';
import { FAR, type Track } from './track.ts';

const LENS = 2.2;
const SLOT =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-66 -192 132 194" width="132" height="194">' +
  '<rect x="-48" y="-190" width="96" height="190" rx="12" fill="#7f1f28" stroke="#e0bf63" stroke-width="4"/>' +
  '<rect x="-48" y="-190" width="96" height="34" rx="10" fill="#e0bf63"/><rect x="-36" y="-142" width="72" height="48" rx="5" fill="#fffdf6"/>' +
  '<g font-family="system-ui,sans-serif" font-weight="800" font-size="30" text-anchor="middle"><text x="-22" y="-107" fill="#c8202f">7</text><text y="-107" fill="#1b1b1b">♠</text>' +
  '<text x="24" y="-107" fill="#c8202f">7</text></g><rect x="-30" y="-76" width="60" height="12" rx="6" fill="#4d0c14"/></svg>';

let art: { slot: Paint; coin: Paint; hero: Record<Pose, Paint> } | undefined;
type Paint = ReturnType<typeof sprite>;
/* made once, for the game and the cabinet */
function drawn() {
  art ||= {
    slot: sprite(SLOT),
    coin: sprite(coinArt()),
    hero: { run: sprite(heroArt('run')), run2: sprite(heroArt('run2')), jump: sprite(heroArt('jump')), trip: sprite(heroArt('trip')), roll: sprite(heroArt('roll')) },
  };
  return art;
}
/* so the pictures are there before the first run starts */
export const ready = () => { drawn(); };

/* where the picture is seen from. left: how much of a wide screen the question takes. top: how much of a tall one */
export interface View {
  w: number;
  h: number;
  left: number;
  top: number;
}

export function lens({ w, h, left, top }: View) {
  const vx = left + (w - left) / 2;
  const vy = top + (h - top) * 0.1;
  const y0 = h - (h - vy) * 0.13; // the player's feet
  const lane = Math.min((w - left) * 0.315, (h - vy) * 0.52); // how wide a lane is at his feet
  const size = (z: number) => LENS / (LENS + z);
  return { vx, vy, y0, lane, size, y: (z: number) => vy + (y0 - vy) * size(z), x: (at: number, z: number) => vx + (at - 1) * lane * size(z) };
}

function floor(c: CanvasRenderingContext2D, v: View, L: ReturnType<typeof lens>, gone: number) {
  c.fillStyle = '#10291f';
  c.fillRect(0, 0, v.w, v.h);
  c.fillStyle = '#133f2c';
  c.fillRect(0, L.vy, v.w, v.h - L.vy);
  const deep = (v.h - L.vy) / (L.y0 - L.vy); // from the horizon to the bottom of the screen
  const edge = (at: number) => L.vx + at * L.lane * deep;
  const wedge = (from: number, to: number, colour: string) => {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(L.vx, L.vy);
    c.lineTo(edge(from), v.h);
    c.lineTo(edge(to), v.h);
    c.fill();
  };
  wedge(-1.5, 1.5, '#6d1a22');
  /* the pattern runs towards the player */
  c.fillStyle = '#8d2a33';
  for (let i = 0; i < 14; i++) {
    const z = i - (gone % 1) - 0.6;
    const s = L.size(z);
    for (let at = 0; at < 3; at++) {
      const x = L.x(at, z);
      const y = L.y(z);
      const r = L.lane * 0.17 * s;
      c.beginPath();
      c.moveTo(x, y - r * 0.55);
      c.lineTo(x + r, y);
      c.lineTo(x, y + r * 0.55);
      c.lineTo(x - r, y);
      c.fill();
    }
  }
  [-1.5, -0.5, 0.5, 1.5].forEach(at => wedge(at - 0.012, at + 0.012, Math.abs(at) > 1 ? '#e0bf63' : '#e0bf6399'));
}

function gate(c: CanvasRenderingContext2D, L: ReturnType<typeof lens>, g: Track['gates'][number]) {
  const s = L.size(g.z);
  const w = L.lane * s;
  const y = L.y(g.z);
  g.q.answers.forEach((a, at) => {
    const x = L.x(at, g.z);
    /* once passed, the right one stays lit and the others go out */
    c.globalAlpha = g.took === undefined || a.right ? 1 : 0.35;
    c.fillStyle = '#e0bf63';
    c.fillRect(x - w * 0.46, y - w, w * 0.035, w);
    c.fillRect(x + w * 0.425, y - w, w * 0.035, w);
    c.fillStyle = a.look;
    c.beginPath();
    c.roundRect(x - w * 0.48, y - w * 1.12, w * 0.96, w * 0.42, w * 0.05);
    c.fill();
    c.fillStyle = '#1b1b1b';
    c.font = `900 ${Math.min(w * 0.23, (w * 1.45) / a.t.length)}px system-ui,sans-serif`;
    c.fillText(a.t, x, y - w * 0.9);
  });
  c.globalAlpha = 1;
}

export function paint(c: CanvasRenderingContext2D, v: View, t: Track) {
  const pics = drawn();
  const L = lens(v);
  const unit = L.lane / 100;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  floor(c, v, L, t.gone);
  for (let i = 7; i >= 0; i--) {
    const z = i * 1.6 - (t.gone % 1.6) - 0.9;
    [-1.35, 3.35].forEach(at => pics.slot(c, L.x(at, z), L.y(z), 0.95 * unit * L.size(z)));
  }
  const far = (a: { z: number }, b: { z: number }) => b.z - a.z;
  const things = [...t.gates.map(g => ({ z: g.z, g })), ...t.coins.map(k => ({ z: k.z, lane: k.lane }))].filter(o => o.z < FAR + 1).sort(far);
  const thing = (o: (typeof things)[number]) => {
    if ('g' in o) gate(c, L, o.g);
    else pics.coin(c, L.x(o.lane, o.z), L.y(o.z) - 8 * unit * L.size(o.z), 0.9 * unit * L.size(o.z));
  };
  /* a gate goes by over his head, but one he ran into stays behind him */
  const over = (o: { z: number }) => o.z < 0 && t.tripping <= 0;
  things.filter(o => !over(o)).forEach(thing);
  /* the player */
  const x = L.x(t.x, 0);
  c.fillStyle = '#0006';
  c.beginPath();
  c.ellipse(x, L.y0, 32 * unit, 7 * unit, 0, 0, 7);
  c.fill();
  let pose: Pose = Math.floor(t.gone * 3.2) % 2 ? 'run2' : 'run';
  if (t.tripping > 0 || t.caught) pose = 'trip';
  const hop = pose === 'trip' ? 0 : Math.abs(Math.sin(t.gone * 3.2 * Math.PI)) * 5 * unit;
  pics.hero[pose](c, x, L.y0 + 3 * unit - hop, 0.8 * unit, pose === 'trip' ? -0.25 : (t.lane - t.x) * 0.3);
  things.filter(over).forEach(thing);
}

/* a canvas as sharp as the phone, but never more than twice, which is as much as it can keep up with */
export function fit(canvas: HTMLCanvasElement, w: number, h: number) {
  const by = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(w * by);
  canvas.height = Math.round(h * by);
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  c.setTransform(by, 0, 0, by, 0, 0);
  return c;
}
