/* The map: the UK, and from Monte Carlo on the rest of the world beside it. Works out where everything goes; MapView.svelte draws it */
import { addSwipe, csAt, csDraw, csSlide, haptic, motionOff, pace, Screen, type Switch } from '@casino/state';
import GEO from './map-shapes.json';
import MapScene from './MapScene.svelte';
import Flight from './Flight.svelte';
import Invite from './Invite.svelte';
import { P, ST, cur, kk, save, waits } from './progress.ts';
import { act, inPage, later, ph, play, scene, sheetShut, tune } from './stage.ts';
import { V } from './venues.ts';

/* how far down a latitude is drawn */
const my = (l: number) => (-180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (l * Math.PI) / 360));
type At = [x: number, y: number];
const LHR: At = [-0.13, 51.5];

/* where the plane is going, and when it left: 0 while it stands still */
let flyTo = 0;
let leftAt = 0;
const eu = () => cur() < 5 && flyTo <= 4;

/* the part of the world in view, in degrees */
const VIEW = {
  uk: { x0: -8.4, x1: 2.2, y0: 58.8, y1: 49.8 },
  eu: { x0: -13, x1: 21, y0: 59.5, y1: 37 },
  world: { x0: -169, x1: 39, y0: 72, y1: 14 },
};

/* what lies over the map takes up room above and below it */
const abroad = () => (eu() ? 'eu' : 'world');

function above(uk: boolean, wide: boolean, low: boolean) {
  if (!wide) return 66;
  return low && uk ? 14 : 56;
}

function below(uk: boolean, wide: boolean, low: boolean) {
  const flying = play.scene === 'flight';
  if (!wide) return flying ? 215 : 108;
  if (flying) return low ? 190 : 170;
  if (uk) return 20;
  return low ? 96 : 60;
}

function camera(w: number, h: number, uk: boolean) {
  const c = VIEW[uk ? 'uk' : abroad()];
  const wd = w > h;
  const lo = wd && h < 520;
  const top = above(uk, wd, lo);
  const bot = below(uk, wd, lo);
  const hh = Math.max(120, h - top - bot);
  const a = my(c.y0);
  const b = my(c.y1);
  const s = Math.min(w / (c.x1 - c.x0), hh / (b - a));
  const cx = (c.x0 + c.x1) / 2;
  const cy = (a + b) / 2;
  return { s, x: cx - (w * (lo && uk ? 0.62 : 0.5)) / s, y: cy - (top + hh / 2) / s, w: w / s, h: h / s };
}

/* the way of a flight, curving up by k: its line, and where the plane is and points to after a part of it */
interface Way {
  d: string;
  at: (t: number) => number[];
  an: (t: number) => number;
}
function arc(p: At, q: At, k: number): Way {
  const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - k];
  return {
    d: `M${p}Q${m} ${q}`,
    at: t => [0, 1].map(i => (1 - t) ** 2 * p[i] + 2 * t * (1 - t) * m[i] + t * t * q[i]),
    an: t => {
      const [x, y] = [0, 1].map(i => 2 * (1 - t) * (m[i] - p[i]) + 2 * t * (q[i] - m[i]));
      return (Math.atan2(y, x) * 180) / Math.PI;
    },
  };
}
/* a casino has just opened */
const fresh = () => cur() > (ST.seen || 0) && play.scene === 'map';

/* where the way to the next casino points: at Edinburgh and before, at the casino itself. After that, only roughly at where in the world it is */
function pointing(p: At, c: number, pp: (i: number) => At): At {
  if (c < 3) return pp(c + 1);
  const [x, y] = [[50, 80], [-100, -46], [-90, -70]][c - 3];
  return [p[0] + x, p[1] + y];
}

const STATE = { done: 'beaten', now: 'open', lock: 'locked' };

/* everything on one map */
export function mapNow(uk: boolean) {
  const w = ph.clientWidth;
  const h = ph.clientHeight;
  const cam = camera(w, h, uk);
  const c = cur();
  const xy = ([a, b]: At): At => [(a - cam.x) * cam.s, (my(b) - cam.y) * cam.s];
  /* how far a pin stands from where the casino really is, so that names and pins don't cover each other */
  const OFF: Record<number, At> = {
    0: [-14, -8],
    1: [10, 7],
    4: eu() ? [0, 0] : [9, 24],
    5: w < 700 ? [14, 16] : [4, 6],
    6: w < 700 ? [-10, -10] : [0, 0],
  };
  const pp = (i: number): At => {
    const p = xy(V[i].at);
    const o = OFF[i] || [0, 0];
    return [p[0] + o[0], p[1] + o[1]];
  };
  const pins = (uk ? [0, 1, 2, 3] : [4, 5, 6])
    .filter(i => i <= c)
    .map(i => {
      const v = V[i];
      const [x, y] = pp(i);
      const reached = i === c ? 'now' : 'lock';
      const st = i < c ? 'done' : reached;
      return {
        i,
        x,
        y,
        st,
        look: st + (fresh() && i === c ? ' nw' : ''),
        name: v.c,
        label: `${v.c}, ${STATE[st]}`,
        side: v.side,
        stars: Math.floor(P[i].reduce((a, b) => a + b, 0) / 4),
        min: kk(v.min),
      };
    });
  /* the start of the way to the next casino, and a "?" where it goes */
  let next: { x: number; y: number; d: string } | null = null;
  const from = uk ? Math.min(c, 3) : c;
  if (play.scene === 'map' && c < 6 && uk === c < 4) {
    const p = pp(from);
    const q = pointing(p, c, pp);
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const L = 88;
    const x = p[0] + ((q[0] - p[0]) / d) * L;
    const y = p[1] + ((q[1] - p[1]) / d) * L;
    next = { x, y, d: `M${p}L${[x, y]}` };
  }
  const world = uk ? null : [arc(xy(LHR), pp(4), 14), arc(pp(4), pp(5), 90), arc(pp(5), pp(6), 26)];
  return {
    box: `${cam.x} ${cam.y} ${cam.w} ${cam.h}`,
    s: cam.s,
    far: uk ? GEO.near : GEO.rest,
    near: uk ? [GEO.uk] : [...(eu() ? [] : [GEO.hi.us]), GEO.hi.fr, eu() ? GEO.uk : GEO.hi.uk],
    roads: uk ? [0, 1, 2].filter(i => i < c).map(i => `M${pp(i)}L${pp(i + 1)}`) : [],
    flights: world ? world.map(a => a.d).filter((_, k) => c >= 4 + k) : [],
    next,
    pins,
    london: world && xy(LHR),
    plane: world && plane(world, c),
  };
}

function plane(way: Way[], c: number) {
  const at = (a: Way, t: number, small?: boolean) => {
    const [x, y] = a.at(t);
    return { x, y, turn: a.an(t), small };
  };
  if (leftAt) {
    const long = flyTo === 5 ? 3200 : 1800;
    const t = motionOff() ? 1 : Math.min(1, (performance.now() - leftAt) / pace(long));
    return at(way[flyTo - 4], t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2);
  }
  const small = c < 5;
  if (play.scene === 'flight') return at(way[flyTo - 4], flyTo === 6 ? 0.35 : 0.04, small);
  return at(way[c >= 5 ? 1 : 0], 0.5, small);
}

/* ---- the scenes ---- */
export const maps = new Screen();
/* the maps on screen: the open one, and while it is swiped the other side beside it */
let SIDES: { uk: boolean }[] = [];

export function sidesNow() {
  return [...SIDES];
}

export function flyNow() {
  return leftAt > 0;
}

/* a letter that has not been read comes first */
export function invite() {
  scene('invite', Invite, { i: Math.min(cur(), 6) });
}

export function map() {
  if (waits()) return invite();
  flyTo = leftAt = 0;
  if (cur() < 4) play.map = 'uk';
  settle = null;
  SIDES = [{ uk: play.map === 'uk' }];
  scene('map', MapScene);
  if (fresh()) {
    later(() => {
      ST.seen = cur();
      save();
      haptic('good');
    }, 900);
  }
}

export function flight(d: number) {
  flyTo = d;
  leftAt = 0;
  play.map = 'intl';
  settle = null;
  SIDES = [{ uk: false }];
  const [from, to] = [
    ['London', 'Monte Carlo'],
    ['Monte Carlo', 'Dallas'],
    ['Dallas', 'Las Vegas'],
  ][d - 4];
  scene('flight', Flight, { d, from, to });
}

act.board = d => {
  leftAt = performance.now();
  maps.redraw();
  const f = () => {
    if (play.scene !== 'flight' || !leftAt) return;
    maps.redraw();
    if (motionOff() || performance.now() - leftAt >= pace(+d === 5 ? 3200 : 1800)) landed(+d);
    else requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
};

function landed(d: number) {
  later(() => {
    map();
    act.venue(d);
  }, 500);
}

/* ---- UK and International lie side by side: the second is drawn when a finger, or the switch, first needs it ---- */
let SEG: Switch | null = null;
/* finishes a slide that is still under way */
let settle: (() => void) | null = null;

/* the switch above the map */
export function segment(el: Switch) {
  SEG = el;
  el.at = () => (play.map === 'uk' ? 0 : 1);
  const off = csSlide(el);
  csDraw(el, csAt(el));
  return () => {
    off();
    if (SEG === el) SEG = null;
  };
}
const both = () => [...ph.querySelectorAll<HTMLElement>('.mv')];

function slide(x: number, ms?: number) {
  const uk = play.map === 'uk';
  const off = [0, (uk ? 1 : -1) * ph.clientWidth];
  if (!SIDES[1] && cur() > 3) {
    SIDES = [SIDES[0], { uk: !uk }];
    maps.redraw();
    const b = both()[1];
    b.style.transform = `translateX(${off[1]}px)`;
    b.getBoundingClientRect();
  }
  both().forEach((e, i) => {
    e.style.transition = ms ? `transform ${ms}ms cubic-bezier(.2,.8,.3,1)` : 'none';
    e.style.transform = `translateX(${x + off[i]}px)`;
  });
}

function glide(go: boolean) {
  const to = play.map === 'uk' ? 'intl' : 'uk';
  const ms = pace(260);
  const w = ph.clientWidth;
  const end = go ? to : play.map;
  let x = 0;
  if (go) x = to === 'intl' ? -w : w;
  slide(x, ms);
  if (SEG) csDraw(SEG, end === 'uk' ? 0 : 1);
  settle = () => {
    settle = null;
    if (play.scene !== 'map') return;
    if (go) {
      play.map = to;
      tune(to);
    }
    SIDES = [SIDES[go ? 1 : 0]];
    maps.redraw();
    const m = both()[0];
    m.style.transition = m.style.transform = '';
  };
  if (ms) later(() => settle?.(), ms);
  else settle();
}

act.mv = v => {
  settle?.();
  if (v !== play.map) glide(true);
};

const free = (e: PointerEvent) => e.clientX > 22 && e.clientX < innerWidth - 22;
const wide = () => innerWidth > innerHeight;

let t0 = 0;
const canGo = (d: number) => cur() > 3 && (play.map === 'uk' ? d < 0 : d > 0);

addSwipe(ph, {
  axis: 'x',
  ok: e => {
    if (play.scene !== 'map' || inPage('#sheet') || inPage('#pop') || !free(e) || (e.target as Element).closest('.mh,.dock')) return false;
    settle?.();
    t0 = e.timeStamp;
    return true;
  },
  move: d => {
    if (motionOff()) return;
    const ok = canGo(d);
    slide(ok ? d : d * 0.25);
    if (SEG) csDraw(SEG, csAt(SEG) - (ok ? d / ph.clientWidth : 0), true);
  },
  end: (d, e) => {
    const go = canGo(d) && (Math.abs(d) >= 70 || (Math.abs(d) > 28 && Math.abs(d) / Math.max(1, e.timeStamp - t0) > 0.45));
    if (go) haptic('tick');
    glide(go);
  },
});

/* a sheet goes back the way it came: down, or to the right on wide screens */
(['y', 'x'] as const).forEach(ax => {
  let s: HTMLElement | null = null;
  const put = (d: string, ms?: number) => {
    if (!s) return;
    s.style.transition = ms ? `transform ${ms}ms cubic-bezier(.2,.8,.3,1)` : 'none';
    s.style.transform = d ? `translate${ax.toUpperCase()}(${d})` : '';
  };
  addSwipe(ph, {
    axis: ax,
    down: true,
    ok: e => {
      s = (e.target as Element).closest<HTMLElement>('#sheet>div');
      return !!s && !inPage('#pop') && wide() === (ax === 'x') && (ax === 'x' || s.scrollTop <= 0);
    },
    move: d => {
      if (!motionOff()) put(`${Math.max(0, d)}px`);
    },
    end: d => {
      const ms = pace(220);
      const o = s?.parentNode as HTMLElement;
      const shut = () => {
        if (o.isConnected) sheetShut();
      };
      if (d <= 90) return put('', ms);
      put('110%', ms);
      o.style.pointerEvents = 'none';
      haptic('tap');
      if (ms) later(shut, ms);
      else shut();
    },
  });
});

new ResizeObserver(() => {
  settle?.();
  SIDES.length = Math.min(1, SIDES.length);
  both()[0]?.removeAttribute('style');
  if (play.scene === 'map' || play.scene === 'flight') maps.redraw();
}).observe(ph);
