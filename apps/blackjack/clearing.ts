/* Clearing the table: hands to the discard tray, lost bets to the dealer, losing roulette chips off past the zero. */
import { $, fire, motionOff, spd } from '@casino/state';
import { G, type Seat } from './blackjack.ts';

/* the table is cleared the way a dealer does it, on copies above the page, so the next hand or spin never waits. A season can follow the same path ('swept').
   offTake copies what is there before the redraw; then offCards scoops the hands into one stack, offLost pulls lost bets to the dealer's tray and offSweep
   gathers losing chips into a pile */
let OFFL: HTMLElement | null = null;

/* something on its way off the table: c is drawn, from x, y at width w and scale z. at: where it is after so many ms, as [x, y, turn, size, width of the
   face, shown] */
interface Flying {
  c: HTMLElement;
  x: number;
  y: number;
  w: number;
  z: number;
  at: Path;
}
/* a copy of something on the table. k: which thing. who: whose. hand: the box it lay in. t: when the hand reaches it */
interface Copy extends Flying {
  k: string;
  who: string;
  hand: ParentNode | null;
  t: number;
}
type Path = (ms: number) => number[];

export function offClear() {
  if (OFFL) {
    OFFL.remove();
    OFFL = null;
  }
}

function offBox(e: Element) {
  const r = e.getBoundingClientRect();
  return [r.left, r.top, r.right, r.bottom];
}

function offKey(e: Element) {
  const b = offBox(e);
  return `${e.nodeName + Math.round((b[0] + b[2]) / 8)},${Math.round(b[3] / 4)}`;
}

function offWho(e: Element) {
  const s = e.closest<HTMLElement>('[data-k=seatv]');
  if (s) return s.dataset.v || '';
  return e.closest('#mine') ? 'you' : '';
}

/* a chip on the racetrack is a circle and its label in the drawing: copy both into a small drawing of their own */
function offCopy(e: HTMLElement): HTMLElement {
  if (e.nodeName !== 'circle') {
    const c = e.cloneNode(true) as HTMLElement;
    c.classList.remove('in', 'flip');
    /* its real size: --cw may be a share of the seat, which means something else up here */
    const now = getComputedStyle(e);
    c.style.setProperty('--cw', now.width);
    c.style.width = now.width;
    c.style.height = now.height;
    return c;
  }
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const b = (e as unknown as SVGCircleElement).getBBox();
  const w = b.width + 2;
  s.setAttribute('viewBox', `${b.x - 1} ${b.y - 1} ${w} ${w}`);
  s.style.width = s.style.height = `${offBox(e)[2] - offBox(e)[0]}px`;
  s.append(e.cloneNode(), (e.nextSibling as Node).cloneNode(true));
  return s as unknown as HTMLElement;
}

export function offTake(root: Element, sel: string): Copy[] | null {
  if (motionOff()) return null;
  return [...root.querySelectorAll<HTMLElement>(sel)]
    .filter(e => e.getBoundingClientRect().width && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
    .map(e => {
      const b = offBox(e);
      return {
        k: offKey(e),
        who: offWho(e),
        hand: e.parentNode,
        x: (b[0] + b[2]) / 2,
        y: (b[1] + b[3]) / 2,
        w: b[2] - b[0],
        c: offCopy(e),
        z: e.offsetWidth ? (b[2] - b[0]) / e.offsetWidth : 1,
      } as Copy;
    });
}

function offIn(t: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

/* a hand's way through [time, x, y] points: one smooth curve, a little slower at each */
function offPath(P: number[][]): Path {
  return function (t) {
    let i = 1;
    while (i < P.length - 1 && t > P[i][0]) {
      i++;
    }
    const a = P[i - 1];
    const b = P[i];
    const o = P[i - 2] || a;
    const n = P[i + 1] || b;
    const v = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
    const u = v * 0.45 + offIn(v, 0, 1) * 0.55;
    const u2 = u * u;
    const u3 = u2 * u;
    return [1, 2].map(
      k => (2 * u3 - 3 * u2 + 1) * a[k] + ((u3 - 2 * u2 + u) * (b[k] - o[k])) / 2 + (3 * u2 - 2 * u3) * b[k] + ((u3 - u2) * (n[k] - a[k])) / 2,
    );
  };
}

/* moves L along for so many ms. path: the hand that takes them, r: how wide it is, for a season. Everything goes under the table's rail on its way out */
function offPlay(L: Flying[], root: Element, ms: number, path: Path, r: number) {
  offClear();
  const T = root.getBoundingClientRect();
  const e = root.clientLeft;
  const W = (OFFL = document.createElement('div'));
  const n = Math.ceil(ms / 22);
  W.className = 'offl';
  W.setAttribute('aria-hidden', 'true');
  W.style.clipPath = `inset(${T.top + e}px ${innerWidth - T.right + e}px ${innerHeight - T.bottom + e}px ${T.left + e}px round 14px)`;
  document.body.appendChild(W);
  L.forEach((o, i) => {
    const c = o.c;
    const K: Keyframe[] = [];
    W.appendChild(c);
    c.style.left = `${o.x - (c.offsetWidth || o.w) / 2}px`;
    c.style.top = `${o.y - (c.offsetHeight || o.w) / 2}px`;
    for (let j = 0; j <= n; j++) {
      const q = o.at((ms * j) / n);
      const move = `translate(${(q[0] - o.x).toFixed(1)}px,${(q[1] - o.y).toFixed(1)}px)`;
      K.push({
        transform: `${move} rotate(${q[2].toFixed(1)}deg) scale(${(o.z * q[3] * q[4]).toFixed(3)},${(o.z * q[3]).toFixed(3)})`,
        opacity: q[5],
      });
    }
    const a = c.animate(K, { duration: ms * spd(), fill: 'both' });
    if (!i) {
      a.onfinish = function () {
        W.remove();
        if (OFFL === W) {
          OFFL = null;
        }
      };
    }
  });
  fire('swept', (u: number) => path(u * ms), (ms * spd()) / 1000, r);
}

/* hand by hand in the order they were dealt, the dealer's own last, each squared onto the stack. Then it is turned face down and goes to the discard tray, on
   the dealer's right */
export function offCards(L: Copy[] | null, root: Element) {
  if (!L?.length) return;
  const H: { el: Copy['hand']; n: number; L: Copy[]; t: number }[] = [];
  const T = root.getBoundingClientRect();
  const ord = G.seats.map((s: Seat) => (s.you ? 'you' : s.name));
  L.forEach(o => {
    let h = H.find(q => q.el === o.hand);
    if (!h) {
      h = { el: o.hand, n: o.who ? ord.indexOf(o.who) : 99, L: [], t: 0 };
      H.push(h);
    }
    h.L.push(o);
  });
  H.sort((a, b) => a.n - b.n);
  const S = Math.max(...L.map(o => o.w)) * 0.8;
  const step = Math.min(230, 760 / Math.max(1, H.length - 1));
  const P: number[][] = [];
  const all: Flying[] = [];
  const cards: Copy[] = [];
  H.forEach((h, i) => {
    let x = 0;
    let y = 0;
    h.t = 130 + i * step;
    h.L.forEach(o => {
      x += o.x / h.L.length;
      y += o.y / h.L.length;
      o.t = h.t;
      cards.push(o);
    });
    if (!i) {
      P.push([0, x, y]);
    }
    P.push([h.t, x, y]);
  });
  const e = P.at(-1) as number[];
  const end = e[0] + 470;
  const back = document.createElement('div');
  P.push([e[0] + 150, e[1] - S * 0.35, e[2] + S * 0.12], [end, T.left - S * 0.9, T.top + S * 1.1]);
  const path = offPath(P);
  const f0 = e[0] + 30;
  const f1 = e[0] + 210;
  function stack(t: number) {
    const p = path(t);
    const q = path(t - 30);
    return [p[0], p[1], Math.max(-9, Math.min(9, (p[0] - q[0]) * 0.45))];
  }
  cards.forEach((o, i) => {
    const jx = (Math.random() - 0.5) * 3;
    const jy = (Math.random() - 0.5) * 3 - i * 0.25;
    const jr = (Math.random() - 0.5) * 5;
    const k = S / o.w;
    o.at = t => {
      const p = stack(t);
      const w = offIn(t, o.t - 130, o.t);
      const u = offIn(t, f0, f1);
      return [o.x + (p[0] + jx - o.x) * w, o.y + (p[1] + jy - o.y) * w, (p[2] + jr) * w, 1 + (k - 1) * w, Math.max(0.02, 1 - 2 * u), u < 0.5 ? 1 : 0];
    };
    all.push(o);
  });
  back.className = 'card back';
  back.style.setProperty('--cw', `${S}px`);
  all.push({
    c: back,
    x: e[1],
    y: e[2],
    w: S,
    z: 1,
    at(t) {
      const p = stack(t);
      const u = offIn(t, f0, f1);
      return [p[0], p[1] - all.length * 0.25, p[2], 1, Math.max(0.02, 2 * u - 1), u < 0.5 ? 0 : 1];
    },
  });
  offPlay(all, root, end, path, S * 0.5);
}

/* a bet that lost is pulled in to the dealer's chip tray, at the top of the table */
export function offLost(L: Copy[] | null, root: Element) {
  if (!L) return;
  const k = G.wk || {};
  L = L.filter(o => {
    if (o.who === 'you') return k.m < 0 && !$('mine').querySelector('.stk');
    return o.who && !k[`b:${o.who}`] && ![...root.querySelectorAll('.sbst>.stk')].some(e => offWho(e) === o.who);
  });
  if (!L.length) return;
  const T = root.getBoundingClientRect();
  const P: number[][] = [];
  L.sort((a, b) => b.y - a.y);
  L.forEach((o, i) => {
    o.t = 60 + i * 150;
    if (!i) {
      P.push([0, o.x, o.y]);
    }
    P.push([o.t, o.x, o.y]);
  });
  const end = (P.at(-1) as number[])[0] + 520;
  P.push([end, T.left + T.width / 2, T.top - L[0].w]);
  const path = offPath(P);
  L.forEach((o, i) => {
    o.at = t => {
      const p = path(t);
      const w = offIn(t, o.t - 110, o.t);
      return [o.x + (p[0] + (i % 2 ? 9 : -9) * (i ? 1 : 0) - o.x) * w, o.y + (p[1] + i * 4 - o.y) * w, 0, 1, 1, 1];
    };
  });
  offPlay(L, root, end, path, L[0].w * 0.5);
}

/* the losing chips are swept up from the far end of the board into one growing pile, off past the zero to the wheel. Winners stay */
export function offSweep(L: Copy[] | null, root: Element, sel: string) {
  if (!L) return;
  const left = new Set([...root.querySelectorAll(sel)].map(offKey));
  L = L.filter(o => !left.has(o.k));
  if (!L.length) return;
  const T = root.getBoundingClientRect();
  const X = !$('lay').hidden && $('lay').classList.contains('hz');
  const a = X ? 'x' : 'y';
  const b = X ? 'y' : 'x';
  const end = 1050;
  const N = 60;
  const far = Math.max(...L.map(o => o[a]));
  const out = (X ? T.left : T.top) - 34;
  const M: number[][] = [];
  let n = 0;
  let sum = 0;
  L.sort((p, q) => q[a] - p[a]);
  let c = L[0][b];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const v = u * 0.35 + offIn(u, 0, 1) * 0.65;
    const at = far + (out - far) * v;
    while (n < L.length && L[n][a] >= at - 6) {
      sum += L[n][b];
      L[n].t = Math.max(90, u * end);
      n++;
    }
    c += (sum / Math.max(1, n) - c) * 0.16;
    M.push(X ? [at, c] : [c, at]);
  }
  function path(t: number) {
    const q = Math.max(0, Math.min(N - 0.001, (t / end) * N));
    const j = Math.floor(q);
    const f = q - j;
    return [0, 1].map(k => M[j][k] + (M[j + 1][k] - M[j][k]) * f);
  }
  L.forEach((o, i) => {
    const g = Math.random() * 6.3;
    const d = Math.min(24, 3.4 * Math.sqrt(i)) * (0.75 + Math.random() * 0.4);
    const dx = Math.cos(g) * d;
    const dy = Math.sin(g) * d;
    const tw = (Math.random() - 0.5) * 70;
    o.at = t => {
      const p = path(t);
      const w = offIn(t, o.t - 90, o.t + 110);
      return [o.x + (p[0] + dx - o.x) * w, o.y + (p[1] + dy - o.y) * w, tw * w, 1, 1, 1];
    };
  });
  offPlay(L, root, end, path, Math.min(26, 9 + 2.6 * Math.sqrt(L.length)));
}
