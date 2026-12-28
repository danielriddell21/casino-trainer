/* Christmas: snow, crackers and presents. Loaded only in season (packages/state/seasons.ts, which also has the dates, the Santa hat and the prizes), and joins
   the app through hook() */
import './christmas.css';
import { cracker, joke, motion, presents, won } from './Popups.svelte';

import {
  $,
  app,
  curPanel,
  frame,
  haptic,
  hook,
  ls,
  motionOff,
  parts,
  prizeCount,
  prizeRule,
  prizeWon,
  pTxt,
  reward,
  rnd,
  saveSet,
  Screen,
  seasonNow,
  seasonOf,
  seasonSave,
  seasonSaved,
  SET,
  sfx,
  shakeAsks,
  spd,
  toast,
  xclose,
  xmod,
  xq,
} from '@casino/state';
import { CARDS, CP, NAV, PSC, pgEl } from '../nav.ts';
import { WEL } from '../welcome.ts';
import { badgeNow, celebrate } from '../events.ts';
import { renderSet, syncUI } from '../settings.ts';
import { pushSoon } from '../daily.ts';
import { pcDraw } from '../player-card.ts';

const CHRISTMAS = seasonOf('christmas');

/* where something is on the screen */
type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>;
/* words the snow keeps off: [where, how much room, corner radius, how soft the edge] */
type Warm = [at: Box & { width: number; height: number }, room: number, corner?: number, soft?: number];
/* a thing that stands out of the snow: [where, corner radius, gap, how far the snow may creep over, shift in the pattern] */
type Skin = [at: Box, corner: number, gap: number, creep: number, shift?: number];
/* a card, chip or landed number. t: c a card, o round. b: its edges. n: its shift in the pattern. kept: it only moved a little */
interface Lying {
  t: string;
  n: number;
  b: number[];
  kept?: boolean;
}
/* what the dealer sweeps off. p: where it is at each share of the way. s: seconds. t: how far along. r: how wide */
interface Haul {
  x: number;
  y: number;
  p: (share: number) => number[];
  s: number;
  t: number;
  r: number;
}
/* what each layer of snow is made with. root: the page to read. reg: where the snow lies. cov: how much of it fills up in the end. dust: the least there is.
   host: the pull-down card it lies on. bar: the bar it lies on. z: how high it lies */
interface Ground {
  root: () => HTMLElement;
  reg: () => { left: number; top: number; width: number; height: number };
  dust: number;
  cov: number;
  host?: HTMLElement;
  bar?: string;
  z?: number;
}
/* a pull-down card with snow on it. xb: where its bottom edge was. rest: frames since it moved. fd: how far the finger was */
type SnowCard = (typeof CARDS)[number] & { xs?: Snow; xb?: number | null; rest?: number; fd?: number };
const SHEETS: SnowCard[] = CARDS;
/* a bit in the air. w: a wisp, not a ball. vx, vy: its speed. g: how fast it falls. t, l: its age and how long it lasts. s: its size */
interface Bit {
  w?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g?: number;
  t: number;
  l: number;
  s: number;
}
/* a lump on the wheel. a, r: its angle and how far out. b: its own turn. t: when it flies off. x, y, w: where it is now */
interface Lump {
  a: number;
  r: number;
  s: number;
  b: number;
  t: number;
  x?: number;
  y?: number;
  w?: number;
}
/* a flake coming down. z: how near. o, w: its sway and how fast */
interface Flake {
  x: number;
  y: number;
  z: number;
  o: number;
  w: number;
}
/* the hidden canvas, its WebGL and where its settings go */
interface Painter {
  c: HTMLCanvasElement;
  g: WebGL2RenderingContext;
  u: Record<string, WebGLUniformLocation | null>;
}
type Sprites = Record<'ball' | 'wisp' | 'flake', HTMLCanvasElement>;

function xmOn() {
  return seasonNow() === CHRISTMAS;
}

/* ---- snow. It settles on every page and on the two pull-down cards, and everything that moves pushes it: a finger, a swipe, a tap, a card, a chip, a pulled
   card, a scroll, the wheel.
   Each page has its own low-resolution depth map (X px a square). Words and numbers are warm zones it can't settle on, so nothing goes unreadable; it creeps a
   little way over the edges of buttons, cards and chips */
/* XRDY: everything is built and it may show */
let XRDY = false;
const XQUICK = 6; // seconds it settles faster: as the app opens, and after a card was over it

let XRUN = false;
let XSTART: () => void;

let XISON: boolean | null = null;
let XFC: HTMLCanvasElement;

let XSL = 0;
const XSN: Record<string, Snow> = {};
let XBARS: Snow[] = [];
let XCUR = '';
let XP: Bit[] = [];

let XFL: Flake[] = [];
let XPAR: HTMLCanvasElement;

let XPON = false;

function xNoise(W: number, H: number, s: number) {
  const gw = Math.ceil(W / s) + 2;
  const g: number[] = [];
  const o = new Float32Array(W * H);
  const X: number[] = [];
  const F: number[] = [];
  let x, y;
  for (let i = 0; i < gw * (Math.ceil(H / s) + 2); i++) {
    g.push(Math.random());
  }
  /* the same across every row, so worked out once */
  for (x = 0; x < W; x++) {
    let u = x / s;
    X.push(Math.trunc(u));
    u -= X[x];
    F.push(u * u * (3 - 2 * u));
  }
  for (y = 0; y < H; y++) {
    let fy = y / s;
    const iy = Math.trunc(fy);
    const k = iy * gw;
    fy -= iy;
    fy = fy * fy * (3 - 2 * fy);
    for (x = 0; x < W; x++) {
      const a = k + X[x];
      const f = F[x];
      o[y * W + x] = (g[a] * (1 - f) + g[a + 1] * f) * (1 - fy) + (g[a + gw] * (1 - f) + g[a + gw + 1] * f) * fy;
    }
  }
  return o;
}

/* the height that a share f of the map stands above, from a count of how many squares there are at each height: far quicker than sorting them */
function xTally(a: Float32Array) {
  const n = new Uint32Array(4096);
  a.forEach(v => {
    n[Math.min(4095, Math.trunc(v * 4096))]++;
  });
  return n;
}

function xCut(n: Uint32Array, f: number) {
  let t = 0;
  let i = 4096;
  n.forEach(v => {
    t += v;
  });
  t *= f;
  while (i > 0 && t > 0) {
    t -= n[--i];
  }
  return i / 4096;
}

function xSt(v: number) {
  v = Math.max(0, Math.min(1, v));
  return v * v * (3 - 2 * v);
}

/* distance from a rounded box in map squares: under 0 inside it */
function xSdf(x: number, y: number, cx: number, cy: number, hx: number, hy: number, R: number) {
  const dx = Math.abs(x + 0.5 - cx) - hx + R;
  const dy = Math.abs(y + 0.5 - cy) - hy + R;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - R;
}

/* ---- the painter. One hidden WebGL canvas turns a depth map into lit snow at full screen sharpness, then stamps it on the page's own canvas. No WebGL: a
   plain soft white */
/* how strong the light and shade is on the steps inside the snow: 1 as first drawn, 0 nearly none */
const XLN = 0.45;
/* how much snow: 0 a light covering, 1 nearly all white */
const XAM = 0.7;

let XRES = Math.min(2, devicePixelRatio || 1);
let XGL: Painter | false | null = null;

const XFS = `#version 300 es
precision highp float;uniform sampler2D D,N;uniform vec2 S,G;uniform vec3 F;uniform float K;in vec2 p;out vec4 o;
float dep(vec2 q){if(q.y>F.x&&q.y<F.y){q.y+=F.z;}
vec2 u=q/S*G-.5,f=fract(u),i=u-f,g=1.-f,w0=g*g*g/6.,w1=2./3.-.5*f*f*(2.-f),w2=2./3.-.5*g*g*(2.-g),w3=f*f*f/6.,a=w0+w1,b=w2+w3;
vec4 k=vec4(i-.5+w1/a,i+1.5+w3/b)/G.xyxy;return a.y*(a.x*texture(D,k.xy).r+b.x*texture(D,k.zy).r)+b.y*(a.x*texture(D,k.xw).r+b.x*texture(D,k.zw).r);}
float lev(vec2 q){if(q.y>F.x&&q.y<F.y){q.y+=F.z;}return texture(D,q/S).b;}
// D.b: softest of all, for the steps between levels. D.r is the depth rounded off, so drifts have the same soft corners as the panels and cards; D.g is smoother still, for the shading
float f(vec2 q){return dep(q);}
float wide(vec2 q){if(q.y>F.x&&q.y<F.y){q.y+=F.z;}return texture(D,q/S).g;}
void main(){
float e=f(p),w=max(fwidth(e)*1.1,.05),a=smoothstep(.42-w,.42+w,e),fs=f(p-vec2(1.6,4.)),fk=f(p+vec2(1.1,2.2)),s=smoothstep(.1,.95,fs);
if(e<.03&&s<.004){o=vec4(0);return;}
// v: a pillow's shading, light from the top left; n: gentle dips in the middle; m: piled up; ud: the lit rim
vec2 L=vec2(5.,8.);float v=wide(p-L)-wide(p+L),t=(texture(N,(p-L)/330.).r-texture(N,(p+L)/330.).r)*1.1,lit=clamp(.62-v*.62+t,0.,1.),
u=f(p-vec2(1.1,1.9)),ud=1.-smoothstep(.42-w,.42+w,u),kd=1.-smoothstep(.42-w,.42+w,fk),m=0.;vec3 c,z=vec3(0.,.05,.03);float S=.42;
vec3 sh=vec3(.70,.80,.765),md=vec3(.925,.945,.915),hi=vec3(1.,.996,.975);
c=lit<.5?mix(sh,md,lit*2.):mix(md,hi,lit*2.-1.);c=mix(c,hi,max(ud*.7,m*.5));c=mix(c,sh*.94,kd*.45);
// the higher levels: each has a lit rim, a shaded foot and a shadow on the level below
c*=vec3(.93,.952,.943);float g0=lev(p),g1=lev(p-vec2(2.,4.5)),g2=lev(p-vec2(1.6,2.6)),g3=lev(p+vec2(2.2,4.));for(int i=0;i<2;i++){
float h=1.34+.7*float(i),y=.22*(1.-K),up=smoothstep(h-.17-y,h+.17+y,g0),sd=smoothstep(h-.42,h+.42,g1)*(1.-up),
rim=up*(1.-smoothstep(h-.2,h+.26,g2)),ft=up*(1.-smoothstep(h-.2,h+.34,g3));
c*=1.-sd*K*vec3(.2,.14,.15);vec3 t2=lit<.5?mix(sh*1.1,md,lit*2.):mix(md,hi,lit*2.-1.);t2*=i==0?vec3(.975,.985,.98):vec3(1.);
t2=mix(t2,vec3(1.),rim*.6*K);t2=mix(t2,sh*1.06,ft*.42*K);c=mix(c,min(t2,1.),up);}
float dv=(.36+.3*(texture(N,p/300.).b*.5+texture(N,p/120.).g-.75))*smoothstep(.04,.2,e)*mix(.55,1.5,smoothstep(.1,.36,e))*(1.-a);
c=mix(vec3(.93,.96,.94),c,a/max(a+dv,.001));a+=dv;s*=smoothstep(.3,.7,s);float q=a+s*S*(1.-a);o=vec4(c*a+z*s*S*(1.-a),q);}`;

let XNT: Uint8Array | null = null;

function xNoiseTex() {
  if (XNT) return XNT;
  const Z = 512;
  const o = new Uint8Array(Z * Z * 4);
  function lay(n: number, k: Float32Array) {
    const g: number[] = [];
    let i;
    for (i = 0; i < n * n; i++) {
      g.push(Math.random());
    }
    const I: number[] = [];
    const J: number[] = [];
    const U: number[] = [];
    for (i = 0; i < Z; i++) {
      const fx = (i * n) / Z;
      const ix = Math.trunc(fx);
      I.push(ix);
      J.push((ix + 1) % n);
      U.push(xSt(fx - ix));
    }
    for (let y = 0; y < Z; y++) {
      const fy = (y * n) / Z;
      const iy = Math.trunc(fy);
      const v = xSt(fy - iy);
      const a = iy * n;
      const b = ((iy + 1) % n) * n;
      for (let x = 0; x < Z; x++) {
        const u = U[x];
        const p = I[x];
        const q = J[x];
        k[y * Z + x] += (g[a + p] * (1 - u) + g[a + q] * u) * (1 - v) + (g[b + p] * (1 - u) + g[b + q] * u) * v;
      }
    }
  }
  function mix(ns: [across: number, share: number][]) {
    const s = new Float32Array(Z * Z);
    let t = 0;
    ns.forEach(q => {
      const k = new Float32Array(Z * Z);
      lay(q[0], k);
      t += q[1];
      for (let i = 0; i < k.length; i++) {
        s[i] += k[i] * q[1];
      }
    });
    return s.map(v => v / t);
  }
  const A = mix([
    [5, 1],
    [11, 0.5],
    [23, 0.22],
  ]);
  const B = mix([
    [9, 1],
    [21, 0.6],
    [47, 0.35],
  ]);
  for (let i = 0; i < Z * Z; i++) {
    o[i * 4] = A[i] * 255;
    o[i * 4 + 1] = B[i] * 255;
    o[i * 4 + 2] = Math.random() * 255;
    o[i * 4 + 3] = Math.random() < 0.004 ? 120 + Math.random() * 135 : 0;
  }
  XNT = o;
  return o;
}

/* go: called once it is ready, without holding up the page while the phone builds it */
function xGl(go?: () => void): Painter | false {
  if (XGL !== null) {
    if (go) {
      go();
    }
    return XGL;
  }
  const c = document.createElement('canvas');
  const found = c.getContext('webgl2', { premultipliedAlpha: true, antialias: false, depth: false });
  if (!found) {
    XGL = false;
    if (go) {
      go();
    }
    return false;
  }
  const g = found;
  function up(go?: () => void) {
    function sh(t: number, s: string) {
      const k = g.createShader(t) as WebGLShader;
      g.shaderSource(k, s);
      g.compileShader(k);
      g.attachShader(P, k);
    }
    const P = g.createProgram();
    sh(
      g.VERTEX_SHADER,
      '#version 300 es\nuniform vec2 S;out vec2 p;void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;p=v*S;gl_Position=vec4(v.x*2.-1.,1.-v.y*2.,0,1);}',
    );
    sh(g.FRAGMENT_SHADER, XFS);
    g.linkProgram(P);
    if (!go) {
      fin(P);
      return;
    }
    const X = g.getExtension('KHR_parallel_shader_compile');
    const t = performance.now();
    (function wait() {
      if (X && performance.now() - t < 4000 && !g.getProgramParameter(P, X.COMPLETION_STATUS_KHR)) {
        setTimeout(wait, 30);
        return;
      }
      fin(P);
      go();
    })();
  }
  function fin(P: WebGLProgram) {
    if (!g.getProgramParameter(P, g.LINK_STATUS)) {
      if (!g.isContextLost()) {
        XGL = false;
      }
      return;
    }
    g.useProgram(P);
    const u: Painter['u'] = {};
    ['S', 'G', 'F', 'D', 'N', 'K'].forEach(k => {
      u[k] = g.getUniformLocation(P, k);
    });
    g.uniform1i(u.N, 1);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    [1, 0].forEach(i => {
      g.activeTexture(g.TEXTURE0 + i);
      g.bindTexture(g.TEXTURE_2D, g.createTexture());
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      if (!i) {
        [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(w => {
          g.texParameteri(g.TEXTURE_2D, w, g.CLAMP_TO_EDGE);
        });
      } else {
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 512, 512, 0, g.RGBA, g.UNSIGNED_BYTE, xNoiseTex());
      }
    });
    XGL = { c, g, u };
  }
  XGL = false;
  up(go);
  /* iPhone drops it when the app goes to the background: build it again and repaint */
  c.addEventListener('webglcontextlost', e => {
    e.preventDefault();
  });
  c.addEventListener('webglcontextrestored', () => {
    up();
    for (const k in XSN) {
      XSN[k].dirty = true;
    }
    SHEETS.forEach(q => {
      if (q.xs) {
        q.xs.dirty = true;
      }
    });
  });
  return XGL;
}

let XBLURT: Float32Array | null = null;

function xBlur(a: Float32Array, o: Float32Array, W: number, H: number) {
  let t = XBLURT;
  if (t?.length !== a.length) {
    t = XBLURT = new Float32Array(a.length);
  }
  let x, y, i;
  const L = W * H;
  for (y = 0; y < H; y++) {
    for (x = 0; x < W; x++) {
      i = y * W + x;
      t[i] = (6 * a[i] + 4 * (a[x ? i - 1 : i] + a[x < W - 1 ? i + 1 : i]) + a[x > 1 ? i - 2 : i] + a[x < W - 2 ? i + 2 : i]) / 16;
    }
  }
  for (i = 0; i < L; i++) {
    o[i] = (6 * t[i] + 4 * (t[i < W ? i : i - W] + t[i + W < L ? i + W : i]) + t[i < 2 * W ? i : i - 2 * W] + t[i + 2 * W < L ? i + 2 * W : i]) / 16;
  }
}

/* and sometimes it never gives it back: after a second and a half the painter is built afresh. Until then the page stays marked as unpainted */
let XLOST = 0;

function xLost(S: Snow) {
  S.dirty = true;
  XLOST = XLOST || performance.now();
  if (performance.now() - XLOST > 1500) {
    XLOST = 0;
    XGL = null;
  }
}

/* career mode covers the whole app: the snow under it rests, and a finger there doesn't touch it */
function xCover() {
  const c = $('career');
  return !!c && !c.hidden;
}

function xPaint(S: Snow) {
  const w = Math.round(S.w * XRES);
  const h = Math.round(S.h * XRES);
  const L = xGl();
  const g = L && L.g;
  let i;
  if (g && g.isContextLost()) {
    xLost(S);
    return;
  }
  XLOST = 0;
  if (S.c.width !== w || S.c.height !== h) {
    /* resizing a canvas empties it, and a phone may show that frame: draw a new one and leave the old in place until it is up */
    if (S.up) {
      const was = S.c;
      S.c = was.cloneNode() as HTMLCanvasElement;
      was.after(S.c);
      setTimeout(() => {
        was.remove();
      }, 90);
    }
    S.up = true;
    S.c.width = w;
    S.c.height = h;
  }
  const k = S.c.getContext('2d') as CanvasRenderingContext2D;
  if (!L || !g) {
    const t = S.lo || (S.lo = document.createElement('canvas'));
    t.width = S.W;
    t.height = S.H;
    const q = t.getContext('2d') as CanvasRenderingContext2D;
    const m = q.createImageData(S.W, S.H);
    for (i = 0; i < S.d.length; i++) {
      m.data[i * 4] = 240;
      m.data[i * 4 + 1] = 246;
      m.data[i * 4 + 2] = 253;
      m.data[i * 4 + 3] = 245 * xSt((S.d[i] - 0.2) / 0.4);
    }
    q.putImageData(m, 0, 0);
    k.clearRect(0, 0, w, h);
    k.imageSmoothingQuality = 'high';
    k.drawImage(t, 0, 0, w, h);
    return;
  }
  if (L.c.width < w || L.c.height < h) {
    L.c.width = Math.max(w, L.c.width);
    L.c.height = Math.max(h, L.c.height);
  }
  g.viewport(0, L.c.height - h, w, h);
  const n = S.d.length;
  if (S.b1.length !== n) {
    S.b1 = new Float32Array(n);
    S.b2 = new Float32Array(n);
    S.b3 = new Float32Array(n * 3);
  }
  const A = S.b1;
  const B = S.b2;
  const C = S.b3;
  xBlur(S.d, A, S.W, S.H);
  xBlur(A, B, S.W, S.H);
  for (i = 0; i < n; i++) {
    C[i * 3] = A[i];
  }
  xBlur(B, B, S.W, S.H);
  for (i = 0; i < n; i++) {
    C[i * 3 + 2] = B[i];
    B[i] = Math.min(1, A[i]) + 0.55 * Math.max(0, Math.min(1.8, A[i] - 1));
  }
  xBlur(B, B, S.W, S.H);
  xBlur(B, B, S.W, S.H);
  xBlur(B, B, S.W, S.H);
  for (i = 0; i < n; i++) {
    C[i * 3 + 1] = B[i];
  }
  g.texImage2D(g.TEXTURE_2D, 0, g.RGB16F, S.W, S.H, 0, g.RGB, g.FLOAT, C);
  g.uniform2f(L.u.S, S.w, S.h);
  g.uniform1f(L.u.K, XLN);
  g.uniform2f(L.u.G, S.W, S.H);
  const f = S.sr || [0, 0];
  g.uniform3f(L.u.F, f[0], f[1], S.sf * S.X);
  g.drawArrays(g.TRIANGLES, 0, 3);
  k.globalCompositeOperation = 'copy';
  k.drawImage(L.c, 0, 0, w, h, 0, 0, w, h);
  k.globalCompositeOperation = 'source-over';
}

/* soft round pictures for everything in the air: a ball of snow lit from the top left, a wisp of powder, a flake out of focus */
let XSP: Sprites | null = null;

function xBall(st: [at: number, colour: string][], x: number, y: number) {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const r = g.createRadialGradient(x, y, 1, 24, 24, 23);
  st.forEach(s => {
    r.addColorStop(s[0], s[1]);
  });
  g.fillStyle = r;
  g.fillRect(0, 0, 48, 48);
  return c;
}

function xSpr(): Sprites {
  if (XSP) return XSP;
  XSP = {
    ball: xBall(
      [
        [0, '#fff'],
        [0.6, '#fffdf6'],
        [0.86, '#d5dccd'],
        [0.94, 'rgba(190,202,186,.9)'],
        [1, 'rgba(190,202,186,0)'],
      ],
      17,
      15,
    ),
    wisp: xBall(
      [
        [0, 'rgba(255,255,255,.5)'],
        [0.4, 'rgba(248,252,255,.24)'],
        [1, 'rgba(240,247,255,0)'],
      ],
      24,
      24,
    ),
    flake: xBall(
      [
        [0, '#fff'],
        [0.5, 'rgba(255,255,255,.85)'],
        [1, 'rgba(255,255,255,0)'],
      ],
      24,
      24,
    ),
  };
  return XSP;
}

function xClip() {
  let e = $('xclip');
  if (!e) {
    e = document.createElement('div');
    e.id = 'xclip';
    if (motionOff()) {
      e.className = 'now';
    }
    document.body.appendChild(e);
  }
  return e;
}

class Snow {
  root: Ground['root'];
  reg: Ground['reg'];
  dust: number;
  cov: number;
  host?: HTMLElement;
  bar?: string;
  c = document.createElement('canvas');
  lo?: HTMLCanvasElement; // the small one it is drawn on when there is no WebGL
  /* its size and top on the screen, and how much of the top the phone's own clock takes. X: the size of a square. W, H: how many squares */
  w = 0;
  h = 0;
  t?: number;
  top = 0;
  X = 2;
  W = 0;
  H = 0;
  /* the map. d: how deep it is. cap: how deep it may get. w0: where it may lie at all. n: a fine grain. b, v, e: where drifts, dust and edges are. k: how
     loose it is. z: how many squares there are at each height. lim, l2, l3: the heights the three levels start from */
  d = new Float32Array();
  cap = new Float32Array();
  w0 = new Float32Array();
  n = new Float32Array();
  b = new Float32Array();
  v = new Float32Array();
  e = new Float32Array();
  k = new Float32Array();
  z = new Uint32Array();
  lim = 0;
  l2 = 0;
  l3 = 0;
  /* the painter's softened copies of the map */
  b1 = new Float32Array();
  b2 = new Float32Array();
  b3 = new Float32Array();
  /* dirty: it has to be painted. hot: some has to melt. up: it has been painted before. act: seconds that heaps still slide. mv: the page is sliding */
  dirty = false;
  hot = false;
  up = false;
  act = 0;
  mv = false;
  sig = ''; // where everything was when the zones were last worked out
  seen: Record<string, Lying> = {};
  sk = 0; // how much it has just been shaken
  sf = 0; // a scroll's leftover part of a square
  sr?: number[]; // the top and bottom of the list that scrolls
  rg: number[] | null = null; // the ridge in front of a pulled card, as square, depth before
  dr: Haul[] = [];
  haulAt = 0;
  gone = 0; // when its page was left
  lx = 0; // how far it has slid
  fast = 0; // seconds it settles faster
  sy = 0; // when the bar's was last worked out
  at0 = 0; // when the snow angel was last looked for

  constructor(o: Ground) {
    this.root = o.root;
    this.reg = o.reg;
    this.dust = o.dust;
    this.cov = o.cov;
    this.host = o.host;
    this.bar = o.bar;
    this.c.className = `xsnow${o.host ? ' xin' : ''}`;
    (o.host || (o.z ? document.body : xClip())).appendChild(this.c);
    if (o.z) {
      this.c.style.cssText = `position:fixed;z-index:${o.z}`;
    }
  }
  size() {
    const r = this.reg();
    if (r.width < 40 || r.height < 40) return false;
    const w = Math.round(r.width);
    const h = Math.round(r.height);
    const t = Math.round(r.top);
    this.top = this.host || this.bar ? 0 : Math.max(0, Number.parseFloat(getComputedStyle(document.querySelector('.top') as Element).paddingTop) - 10);
    if (!this.host && t !== this.t) {
      this.t = t;
      this.c.style.top = `${t}px`;
    }
    if (w === this.w && h === this.h) return true;
    this.w = w;
    this.h = h;
    const X = (this.X = Math.max(2, Math.sqrt((w * h) / 60000)));
    const W = (this.W = Math.ceil(w / X));
    const H = (this.H = Math.ceil(h / X));
    this.sig = '';
    this.sf = 0;
    if (!this.host) {
      this.c.style.left = `${Math.round(r.left)}px`;
      this.c.style.width = `${w}px`;
      this.c.style.height = `${h}px`;
    }
    this.pat();
    this.d = new Float32Array(W * H);
    this.zones();
    this.d = this.cap.map(v => v * 0.75);
    this.dirty = true;
    return true;
  }
  /* where the drifts lie: different every time */
  pat() {
    const W = this.W;
    const H = this.H;
    const k = 2 / this.X;
    this.n = xNoise(W, H, 3);
    const b1 = xNoise(W, H, 24 * k);
    const b2 = xNoise(W, H, 13 * k);
    this.b = b1.map((v, i) => v * 0.88 + b2[i] * 0.12);
    this.z = xTally(this.b);
    this.v = xNoise(W, H, 30 * k);
    this.e = xNoise(W, H, 15 * k);
    this.lims();
    const q = xNoise(W, H, 8 * k);
    let lo = 1;
    let hi = 0;
    let bt = 0;
    q.forEach(v => {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    });
    this.b.forEach(v => {
      bt = Math.max(bt, v);
    });
    /* loose at the rim, firm in the middle, so a drift shrinks instead of getting holes */
    const B = this.b;
    const L = this.lim;
    this.k = q.map((v, i) => (0.5 * (v - lo)) / (hi - lo) + 0.5 * Math.max(0, Math.min(1, (B[i] - L) / (bt - L))));
  }
  /* how far the drifts reach. Two higher levels stand on the first, and between the drifts lies a dusting, thicker in some places than others */
  lims() {
    const z = this.z;
    const A = XAM;
    const C = this.cov * (0.16 + 0.84 * A);
    this.lim = xCut(z, C);
    this.l2 = xCut(z, C * (0.5 + 0.2 * A));
    this.l3 = xCut(z, C * (0.2 + 0.18 * A));
  }
  fresh() {
    if (this.W) {
      this.pat();
      this.zones();
      const c = this.cap;
      const d = this.d;
      for (let i = 0; i < d.length; i++) {
        if (c[i] < 0.1 && d[i] > c[i]) {
          d[i] = c[i];
        }
      }
      this.dirty = true;
    }
  }
  box(r: Box) {
    const T = this.c.getBoundingClientRect();
    const k = this.W / T.width;
    const j = this.H / T.height;
    return [(r.left - T.left) * k, (r.top - T.top) * j, (r.right - T.left) * k, (r.bottom - T.top) * j];
  }
  /* back to the screen, for the bits that fly off */
  at(x: number, y: number) {
    const T = this.c.getBoundingClientRect();
    return [T.left + (x / this.W) * T.width, T.top + (y / this.H) * T.height];
  }
  zones(same?: boolean) {
    const Z = this.warm();
    let g = Z.map(
      z => `${Math.round(z[0].left / 2)},${Math.round(z[0].top / 2)},${Math.round(z[0].width / 2)},${Math.round(z[0].height / 2)}`,
    ).join();
    const K = this.skins();
    g += K.map(z => `${Math.round(z[0].left / 2)}.${Math.round(z[0].top / 2)}`).join();
    if (same && g === this.sig) return;
    this.sig = g;
    this.hot = true;
    const W = this.W;
    const H = this.H;
    const X = this.X;
    const m = new Float32Array(W * H);
    const w0 = new Float32Array(W * H).fill(1);
    const b = this.b;
    let i, x, y;
    if (!this.bar) {
      for (i = 0; i < m.length; i++) {
        m[i] = Math.max(this.dust * (0.75 + 1.1 * this.v[i]), 0.95 * xSt((b[i] - this.lim) / 0.2 + 0.35));
      }
      /* drifts along the rail of a table, the edge of a card, and above the bar */
      const edges = this.host ? [this.c] : [...this.root().querySelectorAll<HTMLElement>('.tbl,.laywrap')].filter(e => e.offsetWidth);
      edges.forEach(e => {
        const q = this.box(e.getBoundingClientRect());
        const lo = this.host ? 4 : 7;
        const deep = this.host ? 14 : 26;
        const O = this.host ? 0 : 20 / X;
        const x0 = Math.max(0, Math.trunc(q[0] - O));
        const x1 = Math.min(W, q[2] + O);
        for (y = Math.max(0, Math.trunc(q[1] - O)); y < Math.min(H, q[3] + O); y++) {
          for (x = x0; x < x1; x++) {
            i = y * W + x;
            const u = Math.max(q[0] - x, 0, x + 1 - q[2]);
            const v = Math.max(q[1] - y, 0, y + 1 - q[3]);
            const d = Math.min(x - q[0], y - q[1], q[2] - 1 - x, q[3] - 1 - y) * X;
            const outside = (Math.hypot(u, v) * X) / (1 + 19 * b[i] * b[i] * (0.3 + 0.7 * XAM));
            const inside = d / (lo + deep * b[i] * (0.15 + 0.85 * XAM));
            m[i] = Math.max(m[i], xSt(1.3 - (u || v ? outside : inside)));
          }
        }
      });
      /* ragged at the sides, and only dusted behind the phone's own clock */
      if (!this.host) {
        for (y = 0; y < H; y++) {
          for (x = 0; x < W; x++) {
            i = y * W + x;
            const ed = (Math.min(x, W - 1 - x) * X) / (4 + 44 * b[i]);
            const tp = (y * X - this.top) / (1 + 13 * b[i]);
            if (ed < 1.2) {
              m[i] *= xSt(ed - 0.1);
            }
            if (this.top && tp < 1.2) {
              m[i] = Math.max(this.dust * 0.8, m[i] * xSt(tp - 0.1));
            }
          }
        }
      }
      if (!this.host) {
        for (y = Math.max(0, H - Math.ceil(22 / X)); y < H; y++) {
          for (x = 0; x < W; x++) {
            i = y * W + x;
            m[i] = Math.max(m[i], xSt(1.25 - ((H - 1 - y) * X) / (4 + 16 * b[i])));
          }
        }
      }
    }
    /* thin near words and numbers, deep where there is nothing to read */
    const far = new Float32Array(W * H).fill(1);
    const FR = 24 / X;
    Z.forEach(z => {
      const q = this.box(z[0]);
      const hx = (q[2] - q[0]) / 2;
      const hy = (q[3] - q[1]) / 2;
      const cx = (q[0] + q[2]) / 2;
      const cy = (q[1] + q[3]) / 2;
      for (let y = Math.max(0, Math.floor(cy - hy - FR)), y1 = Math.min(H, cy + hy + FR); y < y1; y++) {
        for (let x = Math.max(0, Math.floor(cx - hx - FR)), x1 = Math.min(W, cx + hx + FR); x < x1; x++) {
          const e = Math.hypot(Math.max(0, Math.abs(x + 0.5 - cx) - hx), Math.max(0, Math.abs(y + 0.5 - cy) - hy)) / FR;
          const i = y * W + x;
          if (e < far[i]) {
            far[i] = e;
          }
        }
      }
    });
    for (i = 0; i < m.length; i++) {
      if (m[i] > 0.3) {
        m[i] *= 1 + xSt((far[i] - 0.3) / 0.5) * (0.8 * xSt((b[i] - this.l2) / 0.13 + 0.5) + 0.8 * xSt((b[i] - this.l3) / 0.12 + 0.5));
      }
    }
    /* buttons, switches, cards and chips keep clear, but here and there the snow has crept a little way over an edge, on any side */
    K.forEach(z => {
      const q = this.box(z[0]);
      const hx = (q[2] - q[0]) / 2;
      const hy = (q[3] - q[1]) / 2;
      const cx = (q[0] + q[2]) / 2;
      const cy = (q[1] + q[3]) / 2;
      const R = Math.min(z[1] / X, hx, hy);
      const f = z[2];
      const F = (f + z[3]) / X;
      const o = z[4] || 0;
      const x1 = Math.min(W, cx + hx + F);
      const y1 = Math.min(H, cy + hy + F);
      for (let y = Math.max(0, Math.floor(cy - hy - F)); y < y1; y++) {
        for (let x = Math.max(0, Math.floor(cx - hx - F)); x < x1; x++) {
          const D = xSdf(x, y, cx, cy, hx, hy, R) * X;
          const i = y * W + x;
          const a = (z[3] * (this.e[(i + o) % this.e.length] - 0.62 + 0.16 * XAM)) / 0.3;
          const c = a > 0 ? 0.95 * xSt((a - Math.abs(D)) / 7 + 0.3) : 0;
          const v = D <= 0 ? 0 : xSt(D / f);
          if (D < f + z[3]) {
            m[i] = Math.max(m[i] * v, c);
            w0[i] = Math.max(w0[i] * v, c > 0.3 ? 1 : 0);
          }
        }
      }
    });
    Z.forEach(z => {
      const q = this.box(z[0]);
      const g = z[1] / X;
      const f = ((z[3] ?? 5) + 5) / X;
      const hx = (q[2] - q[0]) / 2 + g;
      const hy = (q[3] - q[1]) / 2 + g;
      const cx = (q[0] + q[2]) / 2;
      const cy = (q[1] + q[3]) / 2;
      const R = Math.min((z[2] || 12) / X, hx, hy);
      const x1 = Math.min(W, cx + hx + f);
      const y1 = Math.min(H, cy + hy + f);
      for (let y = Math.max(0, Math.floor(cy - hy - f)); y < y1; y++) {
        for (let x = Math.max(0, Math.floor(cx - hx - f)); x < x1; x++) {
          const e = xSdf(x, y, cx, cy, hx, hy, R);
          if (e < f) {
            const v = e <= 0 ? 0 : xSt(0.12 + (0.88 * e) / f);
            m[y * W + x] *= v;
            w0[y * W + x] *= v;
          }
        }
      }
    });
    this.cap = m;
    this.w0 = w0;
  }
  /* words, icons, buttons, and whatever lies on the table */
  warm() {
    const z: Warm[] = [];
    const R = this.c.getBoundingClientRect();
    const root = this.root();
    const els = this.bar || this.host ? [root] : [root, ...xHead()];
    const ws = els.map(e => document.createTreeWalker(e, 4));
    const r = document.createRange();
    function on(q: DOMRect) {
      return q.width && q.bottom > R.top && q.top < R.bottom && q.right > R.left && q.left < R.right;
    }
    ws.forEach(w => {
      while (w.nextNode()) {
        const n = w.currentNode as Text;
        if (!n.data.trim()) continue;
        r.selectNodeContents(n);
        const q = r.getBoundingClientRect();
        if (on(q) && n.parentElement?.checkVisibility({ visibilityProperty: true })) {
          z.push([q, 2]);
        }
      }
    });
    els.forEach(E => {
      E.querySelectorAll(
        'svg,img,input,.mini,.pin,.cs button,.stp>*,.bdg,#psheet button:not(.pbx),#chart,.rch,.rtog button,.sw,.tipk,.ptbar',
      ).forEach(e => {
        if ((e.querySelector('text') && e.id === 'tsvg') || e.closest('.chips button,.stk,.chw,.ch3s,.card')) return;
        const q = e.getBoundingClientRect();
        if (on(q) && e.checkVisibility({ visibilityProperty: true })) {
          z.push([q, 0, e.matches('button') ? 12 : 5, 2]);
        }
      });
    });

    /* your seat's label is drawn by the stylesheet, so it has no text to find */
    const label = $('mine')?.dataset.lab;
    if (label && root.contains($('mine'))) {
      const M = $('mine').getBoundingClientRect();
      const zf = M.width / $('mine').offsetWidth;
      z.push([
        {
          left: M.left + 10 * zf,
          top: M.top + 5 * zf,
          right: M.left + (10 + 6.3 * label.length) * zf,
          bottom: M.top + 19 * zf,
          width: 6.3 * label.length * zf,
          height: 14 * zf,
        },
        3,
      ]);
    }
    return z;
  }
  /* what lies on the table or stands out from it */
  skins() {
    const z: Skin[] = [];
    const R = this.c.getBoundingClientRect();
    if (this.host) return z;
    for (const k in this.seen) {
      const o = this.seen[k];
      const w = o.b[2] - o.b[0];
      z.push([{ left: o.b[0], top: o.b[1], right: o.b[2], bottom: o.b[3] }, o.t === 'o' ? 99 : 5, 6, o.t === 'o' ? w * 0.18 : w * 0.34, o.n]);
    }
    const LAND = parts.roulette.LZ.matches;
    let out: Element[] = [];
    if (this.bar) out = [document.querySelector(this.bar) as Element];
    else {
      [this.root(), ...xHead()].forEach(E => {
        out.push(...E.querySelectorAll('.btn,.pls,.seg,.chips button,#wal,#scard,#hold'));
      });
      if (LAND) out.push(xHead()[1]);
    }
    out.forEach(e => {
      const q = e.getBoundingClientRect();
      if (q.width && q.bottom > R.top && q.top < R.bottom && e.checkVisibility({ visibilityProperty: true })) {
        if (e.matches('#wal,#scard,#hold')) {
          z.push([q, e.id === 'hold' ? 999 : 9, 3, 9]);
          return;
        }
        const chip = e.matches('.chips button');
        let corner = 12;
        if (chip) corner = 99;
        else if (e.matches('.nav') && !LAND) corner = 0;
        z.push([q, corner, 5, chip ? 9 : 15]);
      }
    });
    return z;
  }
  /* cards, chips and landed numbers dig themselves a space */
  sync() {
    if (!this.size()) return;
    const now: Record<string, Lying> = {};
    const R = this.c.getBoundingClientRect();
    const root = this.root();
    const old = Object.keys(this.seen)
      .map(q => this.seen[q])
      .filter(o => o.t === 'o');
    const add = (e: Element, t: string) => {
      const r = e.getBoundingClientRect();
      const k = `${t + Math.round(r.left / 5)},${Math.round(r.top / 5)},${Math.round(r.width / 5)}`;
      let o = this.seen[k];
      if (
        !r.width ||
        r.bottom < R.top ||
        r.top > R.bottom ||
        !e.checkVisibility({ visibilityProperty: true }) ||
        (!o && e.getAnimations().some(a => a.playState === 'running'))
      ) {
        return;
      }
      if (!o) {
        const was = t === 'o' && old.find(q => Math.abs(q.b[0] + q.b[2] - r.left - r.right) < 6 && Math.abs(q.b[3] - r.bottom) < 9);
        if (was) {
          was.kept = true;
        } else {
          this.dig(r, t === 'o');
        }
        o = { t, n: was ? was.n : rnd(9999), b: [] };
      }
      o.b = [r.left, r.top, r.right, r.bottom];
      now[k] = o;
    };
    if (!this.host && !this.bar) {
      root.querySelectorAll('.card').forEach(e => {
        add(e, 'c');
      });
      root.querySelectorAll('.stk,.chw,.ch3s,.rball,.rhead .hist span[class],#tchips circle').forEach(e => {
        if (!e.parentElement?.closest('.chw,.ch3s')) {
          add(e, 'o');
        }
      });
    }
    const gone: Lying[] = [];
    for (const q in this.seen) {
      if (!now[q]) {
        gone.push(this.seen[q]);
      }
    }
    if (Date.now() - this.haulAt >= 1500) {
      gone.forEach(o => {
        if (o.t === 'o' && !o.kept) {
          this.jolt(o.b);
        }
      });
    }
    this.seen = now;
    this.zones(true);
  }
  /* where it may no longer lie it melts away in a moment, never in one frame */
  ease(dt: number) {
    if (!this.hot || !this.W) return;
    const d = this.d;
    const c = this.cap;
    const w0 = this.w0;
    let h = false;
    for (let i = 0; i < d.length; i++) {
      if (d[i] > 0.02 && c[i] < d[i] - 0.02 && w0[i] < 0.3) {
        d[i] = Math.max(c[i], d[i] - dt * 5);
        h = true;
      }
    }
    this.hot = h;
    this.dirty = true;
  }
  dig(r: Box, c?: boolean) {
    if (!this.W) return;
    const b = this.box(r);
    const W = this.W;
    const H = this.H;
    const R = 16 / this.X;
    let hit = 0;
    const hx = (b[2] - b[0]) / 2 + 1.5;
    const hy = (b[3] - b[1]) / 2 + 1.5;
    const cx = (b[0] + b[2]) / 2;
    const cy = (b[1] + b[3]) / 2;
    const q = c ? Math.min(hx, hy) : 4;
    for (let y = Math.max(0, Math.floor(cy - hy - R)); y < Math.min(H, cy + hy + R); y++) {
      for (let x = Math.max(0, Math.floor(cx - hx - R)); x < Math.min(W, cx + hx + R); x++) {
        const e = xSdf(x, y, cx, cy, hx, hy, q);
        const i = y * W + x;
        if (e < 1) {
          hit += this.d[i];
          this.d[i] = 0;
        } else if (e < R && this.d[i] > 0.15) {
          this.d[i] = Math.min(Math.max(1.35, this.d[i]), this.d[i] * Math.min(1, e / 3) + 0.4 * Math.sin((Math.PI * (e - 1)) / (R - 1)));
        }
      }
    }
    if (hit > 4) {
      xPuff((r.left + r.right) / 2, (r.top + r.bottom) / 2, Math.min(16, 4 + hit / 10), (r.right - r.left) / 2, (r.bottom - r.top) / 2);
    }
    this.dirty = true;
  }
  /* whatever pushes through keeps the snow it moves: it goes in front and to the sides, and piles up */
  brush(px: number, py: number, rad: number, dx = 0, dy = 0) {
    if (!this.W) return 0;
    const b = this.box({ left: px, top: py, right: px, bottom: py });
    const W = this.W;
    const H = this.H;
    const d = this.d;
    const w0 = this.w0;
    const cx = b[0];
    const cy = b[1];
    const R = rad / this.X;
    const Q = 9 / this.X;
    const l = Math.hypot(dx || 0, dy || 0);
    const ux = l ? dx / l : 0;
    const uy = l ? dy / l : 0;
    let hit = 0;
    let sw = 0;
    const ring: number[] = [];
    const x0 = Math.max(0, Math.floor(cx - R - Q));
    const x1 = Math.min(W, cx + R + Q + 1);
    for (let y = Math.max(0, Math.floor(cy - R - Q)); y < Math.min(H, cy + R + Q + 1); y++) {
      for (let x = x0; x < x1; x++) {
        const e = Math.hypot(x - cx, y - cy);
        const i = y * W + x;
        if (e < R) {
          const z = d[i] * xSt((e / R - 0.78) / 0.6);
          hit += d[i] - z;
          d[i] = z;
        } else if (e < R + Q && w0[i] > 0.5) {
          const g = ((x - cx) / e) * ux + ((y - cy) / e) * uy;
          const f = (l ? Math.max(0, 0.3 + g) : 0.6) * Math.sin((Math.PI * (e - R)) / Q);
          sw += f;
          ring.push(i, f);
        }
      }
    }
    if (hit > 0.5 && sw) {
      const q = (hit * 0.85) / sw;
      for (let j = 0; j < ring.length; j += 2) {
        const i = ring[j];
        d[i] = Math.min(2.9, d[i] + Math.min(0.5, q * ring[j + 1]));
      }
    }
    if (hit > 6) {
      xPuff(px + ux * rad, py + uy * rad, 2, 8, 8);
    }
    if (hit) {
      this.act = 0.9;
      this.dirty = true;
    }
    return hit;
  }
  /* a heap too steep to stand slides outwards */
  slump(dt: number) {
    if (this.act <= 0) return;
    this.act -= dt;
    let moved = false;
    const c = this.cap;
    const d = this.d;
    const W = this.W;
    const w0 = this.w0;
    const L = W * (this.H - 1) - 1;
    const N = [1, -1, W, -W];
    for (let i = W + 1; i < L; i++) {
      const v = d[i];
      if (v > 1.04 && v > c[i] + 0.1) {
        const q = (v - Math.max(1, c[i])) * 0.16;
        for (let j = 0; j < 4; j++) {
          const k = i + N[j];
          if (d[k] < v - 0.12 && w0[k] > 0.5) {
            d[k] += q;
            d[i] -= q;
            moved = true;
          }
        }
      }
    }
    if (moved) {
      this.dirty = true;
    }
  }
  /* a chip picked up only disturbs the snow right around it */
  jolt(r: number[]) {
    xPuff((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 5, (r[2] - r[0]) / 2, (r[3] - r[1]) / 2);
    const b = this.box({ left: r[0] - 9, top: r[1] - 9, right: r[2] + 9, bottom: r[3] + 9 });
    const W = this.W;
    for (let y = Math.max(0, Math.trunc(b[1])); y < Math.min(this.H, b[3]); y++) {
      for (let x = Math.max(0, Math.trunc(b[0])); x < Math.min(W, b[2]); x++) {
        const i = y * W + x;
        this.d[i] *= 0.55 + 0.5 * this.n[i];
      }
    }
    this.act = 0.9;
    this.dirty = true;
  }
  /* the table is cleared: the dealer's stack of cards or pile of chips ploughs its way off */
  haul(path: Haul['p'], sec: number, r: number) {
    if (motionOff() || !this.W) return;
    const p = path(0);
    this.haulAt = Date.now();
    this.dr = this.dr.concat({ x: p[0], y: p[1], p: path, s: sec, t: 0, r: Math.max(8, Math.min(30, r)) });
  }
  /* movement shakes it loose in clumps. The more it has just moved, the more comes off */
  shake(f: number, r?: Box | null, top?: number) {
    if (!this.W) return;
    this.sk = Math.max(this.sk, Math.min(top || 0.8, this.sk + f));
    const W = this.W;
    const H = this.H;
    const b = r ? this.box(r) : [0, 0, W, H];
    let n = 0;
    for (let y = Math.max(0, Math.trunc(b[1])); y < Math.min(H, b[3]); y++) {
      for (let x = Math.max(0, Math.trunc(b[0])); x < Math.min(W, b[2]); x++) {
        const i = y * W + x;
        const e = (this.k[i] - this.sk) / 0.13;
        if (this.d[i] && e < 1) {
          if (e < 0 && this.d[i] > 0.5 && Math.random() < 0.02 && n++ < 18) {
            const p = this.at(x, y);
            xPuff(p[0], p[1], 1, 3, 3, true);
          }
          this.d[i] = Math.min(this.d[i], xSt(e) * Math.max(1, this.cap[i]));
        }
      }
    }
    this.dirty = true;
  }
  /* a pulled card pushes the snow down in front of it */
  plow(r: Box, down: boolean) {
    if (!this.W) return;
    this.unplow();
    const b = this.box(r);
    const W = this.W;
    const H = this.H;
    const d = this.d;
    const x0 = Math.max(0, Math.trunc(b[0]));
    const x1 = Math.min(W, Math.ceil(b[2]));
    const yb = b[3];
    const F = 14 / this.X;
    let hit = 0;
    const R: number[] = [];
    for (let y = Math.max(0, Math.trunc(b[1])); y < Math.min(H, yb + F); y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * W + x;
        if (y < yb) {
          if (d[i] > 0.2) {
            hit++;
          }
          d[i] = 0;
        } else if (down) {
          const v = 1.2 * Math.sin(Math.PI * (1 - (y - yb) / F) * 0.8) * (0.55 + 0.6 * this.b[i]) * xSt(Math.min(x - x0, x1 - x) / F + 0.1);
          if (v > d[i]) {
            R.push(i, d[i]);
            d[i] = v;
          }
        }
      }
    }
    this.rg = R;
    if (hit > 20) {
      xPuff((r.left + r.right) / 2, r.bottom, Math.min(9, hit / 60), (r.right - r.left) / 2, 4);
    }
    this.dirty = true;
  }
  /* the ridge travels with the card: it is lifted before each step, and gone once the card stops or turns back */
  unplow() {
    const R = this.rg;
    if (!R?.length) return;
    for (let j = 0; j < R.length; j += 2) {
      this.d[R[j]] = Math.min(this.d[R[j]], R[j + 1]);
    }
    this.rg = null;
    this.dirty = true;
  }
  /* a list scrolls and its snow goes with it, losing a little. What leaves at one end comes in at the other, and the drift along the bar stays put */
  shift(r: Box, dy: number) {
    if (!this.W) return;
    this.sf = this.sf + dy / this.X;
    const n = Math.trunc(this.sf);
    const b = this.box(r);
    b[3] = Math.min(b[3], this.H - Math.ceil(24 / this.X));
    this.sr = [b[1] * this.X, b[3] * this.X];
    this.dirty = true;
    if (!n) return;
    this.sf -= n;
    const W = this.W;
    const H = this.H;
    const x0 = Math.max(0, Math.trunc(b[0]));
    const x1 = Math.min(W, Math.trunc(b[2]));
    const y0 = Math.max(0, Math.trunc(b[1]));
    const y1 = Math.min(H, Math.trunc(b[3]));
    const o = this.d.slice();
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        let q = y + n;
        q = y0 + ((((q - y0) % (y1 - y0)) + y1 - y0) % (y1 - y0));
        this.d[y * W + x] = o[q * W + x];
      }
    }
    this.hot = true;
    this.shake(Math.min(0.03, Math.abs(dy) / 2400), r);
  }
  grow(dt: number) {
    if (!this.W || Date.now() < XHOLD) return;
    if (!this.mv) {
      this.sk = Math.max(0, this.sk - dt * 20);
    }
    const d = this.d;
    const c = this.cap;
    let h = false;
    for (let i = 0; i < d.length; i++) {
      if (d[i] < c[i]) {
        d[i] = Math.min(c[i], d[i] + dt * (0.4 + 1.2 * this.n[i]) * (0.6 + c[i] * 0.8));
        h = true;
      } else if (d[i] > c[i] + 0.001) {
        d[i] = Math.max(c[i], d[i] - dt * 3.2);
        h = true;
      }
    }
    if (h) {
      this.dirty = true;
    }
  }
  draw() {
    if (this.dirty && this.W) {
      this.dirty = false;
      xPaint(this);
      if (!this.bar && !this.host) {
        xClip().classList.add('on');
      }
    }
  }
  mvs(p: 'transition' | 'transform' | 'opacity', v: string) {
    this.c.style[p] = v;
  }
  tick(dt: number) {
    this.dr = this.dr.filter(o => {
      o.t += dt / o.s;
      const u = Math.min(1, o.t);
      const q = o.p(u);
      const x = q[0];
      const y = q[1];
      const dx = x - o.x;
      const dy = y - o.y;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 7));
      XV = [(dx / dt) * 0.35, (dy / dt) * 0.35];
      for (let i = 1; i <= n; i++) {
        this.brush(o.x + (dx * i) / n, o.y + (dy * i) / n, o.r, dx, dy);
      }
      XV = [0, 0];
      o.x = x;
      o.y = y;
      return u < 1;
    });
  }
}

/* ---- bits in the air, over everything but popups */
let XV = [0, 0];
let XHOLD = 0;

function xPuff(x: number, y: number, n: number, rx: number, ry: number, big?: boolean) {
  if (motionOff() || XP.length > 260) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.3;
    const v = 40 + Math.random() * 80;
    const c = Math.cos(a);
    const s = Math.sin(a);
    XP.push({
      x: x + c * rx * 0.8,
      y: y + s * ry * 0.8,
      vx: c * v + XV[0],
      vy: s * v - 40 + XV[1],
      t: 0,
      l: (big ? 0.6 : 0.38) + Math.random() * 0.35,
      s: big ? 1.6 + Math.random() * 2.6 : 0.8 + Math.random() * 1.5,
    });
    if (i % 2 === 0) {
      XP.push({
        w: 1,
        x: x + c * rx * 0.7,
        y: y + s * ry * 0.7,
        vx: c * v * 0.8 + XV[0] * 0.7,
        vy: s * v * 0.6 - 16 + XV[1] * 0.7,
        g: 14,
        t: 0,
        l: 0.55 + Math.random() * 0.5,
        s: 6 + Math.random() * 8,
      });
    }
  }
}

function xCv(c: string, z: number) {
  const e = document.createElement('canvas');
  e.className = c;
  e.style.zIndex = String(z);
  document.body.appendChild(e);
  return e;
}

function xFit(c: HTMLCanvasElement, x?: number) {
  const q = XRES;
  const W = Math.round((innerWidth + (x || 0)) * q);
  const H = Math.round(innerHeight * q);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  if (c.width !== W || c.height !== H) {
    c.width = W;
    c.height = H;
  }
  g.setTransform(q, 0, 0, q, 0, 0);
  g.clearRect(0, 0, innerWidth + (x || 0), innerHeight);
  return g;
}

function xAir(dt: number) {
  if (!XP.length && !XWH) {
    if (XPON) {
      xFit(XPAR);
      XPON = false;
    }
    return;
  }
  XPON = true;
  const g = xFit(XPAR);
  const P = xSpr();
  xWheelDraw(g, P);
  XP = XP.filter(p => {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const k = Math.exp(-(p.w ? 3.4 : 1.5) * dt);
    const u = p.t / p.l;
    const z = p.w ? p.s * (1 + 1.6 * u) : p.s * 1.15;
    p.vx *= k;
    p.vy = p.vy * k + (p.g ?? 230) * dt;
    if (u < 1) {
      g.globalAlpha = p.w ? 0.8 * (1 - u) : Math.min(1, 2.5 * (1 - u));
      g.drawImage(p.w ? P.wisp : P.ball, p.x - z, p.y - z, z * 2, z * 2);
    }
    return u < 1;
  });
  g.globalAlpha = 1;
}

/* the wheel starts with snow on it and flings it off as it turns */
let XWH: { P: Lump[]; t0: number } | null = null;

function xWheel() {
  if (motionOff() || !xmOn() || $('wov').hidden) return;
  const P: Lump[] = [];
  const f = spd();
  for (let i = 0; i < 96; i++) {
    const rim = i < 66;
    P.push({
      a: Math.random() * 6.283,
      r: rim ? 0.86 + Math.random() * 0.15 : 0.3 + Math.random() * 0.4,
      s: rim ? 3.5 + Math.random() * 4 : 3 + Math.random() * 3.5,
      b: Math.random() * 6.3,
      t: (0.35 + Math.random() * 1.5) * f,
    });
  }
  XWH = { P, t0: performance.now() };
}

function xWheelDraw(g: CanvasRenderingContext2D, P: Sprites) {
  if (!XWH) return;
  const r = (document.querySelector('.wb') as Element).getBoundingClientRect();
  const R = r.width / 2;
  const cx = r.left + R;
  const cy = r.top + R;
  const m = new DOMMatrix(getComputedStyle($('wheel')).transform);
  const w = Math.atan2(m.b, m.a);
  const t = (performance.now() - XWH.t0) / 1000;
  if (!R || $('wov').hidden) {
    XWH = null;
    return;
  }
  XWH.P = XWH.P.filter(p => {
    const a = p.a + w;
    const x = cx + Math.cos(a) * p.r * R;
    const y = cy + Math.sin(a) * p.r * R;
    if (t > p.t) {
      const v = 200 + Math.random() * 220;
      const o = 70 + Math.random() * 130;
      for (let i = 0; i < 3; i++) {
        XP.push({
          x: x + Math.random() * 5,
          y: y + Math.random() * 5,
          vx: -Math.sin(a) * v + Math.cos(a) * o + Math.random() * 40,
          vy: Math.cos(a) * v + Math.sin(a) * o + Math.random() * 40,
          g: 330,
          t: 0,
          l: 0.7 + Math.random() * 0.5,
          s: p.s * (0.25 + Math.random() * 0.3),
        });
      }
      XP.push({ w: 1, x, y, vx: -Math.sin(a) * v * 0.7, vy: Math.cos(a) * v * 0.7, g: 20, t: 0, l: 0.7, s: 9 });
      return false;
    }
    p.x = x;
    p.y = y;
    p.w = a;
    return true;
  });
  XWH.P.forEach(({ x = 0, y = 0, w = 0, b, s }) => {
    [
      [b + 2.4, 0.9, 0.62],
      [b, 0.95, 0.78],
      [0, 0, 1.05],
    ].forEach(q => {
      const X = x + Math.cos(q[0] + w) * q[1] * s;
      const Y = y + Math.sin(q[0] + w) * q[1] * s;
      const z = s * q[2] * 1.1;
      g.drawImage(P.ball, X - z, Y - z, z * 2, z * 2);
    });
  });
  if (!XWH.P.length) {
    XWH = null;
  }
}

/* ---- the flakes coming down */
function xFall(dt: number) {
  if (motionOff()) {
    if (XFL.length) {
      XFL = [];
      xFit(XFC);
    }
    return;
  }
  const g = xFit(XFC);
  const P = xSpr();
  while (XFL.length < 38) {
    const z = Math.random();
    XFL.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, z, o: Math.random() * 6, w: 0.6 + Math.random() * 0.9 });
  }
  XL2 += dt;
  const wd = Math.sin(XL2 * 0.31) * 9 + Math.sin(XL2 * 0.83) * 5;
  XFL.forEach(f => {
    const n = f.z > 0.9;
    const s = n ? 4.5 + f.z * 2 : 1 + f.z * 1.7;
    f.o += dt * f.w;
    f.y += (20 + 38 * f.z) * dt;
    f.x += (wd * (0.4 + f.z) + Math.cos(f.o) * 11) * dt;
    if (f.y > innerHeight + 8) {
      f.y = -8;
      f.x = Math.random() * innerWidth;
    }
    if (f.x < -10) {
      f.x = innerWidth + 8;
    } else if (f.x > innerWidth + 10) {
      f.x = -8;
    }
    g.globalAlpha = n ? 0.3 : 0.5 + 0.42 * f.z;
    g.drawImage(P.flake, f.x - s, f.y - s, s * 2, s * 2);
  });
  g.globalAlpha = 1;
}

let XL2 = 0;

/* ---- the pages */
/* one layer from the top of the screen to the bar: the header lies under the same snow as the table */
function xHead() {
  const all = [document.querySelector('.top') as HTMLElement, document.querySelector('.nav') as HTMLElement];
  return parts.roulette.LZ.matches ? all : all.slice(0, 1);
}

function xReg() {
  const n = (document.querySelector('.nav') as Element).getBoundingClientRect();
  const b = parts.roulette.LZ.matches ? innerHeight : n.top;
  return { left: -28, top: 0, width: innerWidth + 56, height: b };
}

function xKey() {
  return NAV.v === 'hist' ? 'hist' : NAV.g + NAV.v;
}

/* how much of each page the snow covers in the end */
const XCOVER: Record<string, number> = { bjplay: 0.74, rlplay: 0.62, hist: 0.7 };

function xPage() {
  const k = xKey();
  if (!XSN[k]) {
    XSN[k] = new Snow({
      root() {
        return NAV.v === 'hist' ? $('hist') : curPanel() || $('s_bp');
      },
      reg: xReg,
      dust: k === 'rlplay' ? 0.12 : 0.2,
      cov: XCOVER[k] || 0.7,
    });
  }
  return XSN[k];
}

/* the bottom bar, upright only: snow just creeps over its edge */
function xBars() {
  if (!XBARS.length) {
    XBARS = [
      new Snow({
        bar: '.nav',
        z: 31,
        root() {
          return document.querySelector('.nav') as HTMLElement;
        },
        reg() {
          const b = (document.querySelector('.nav') as Element).getBoundingClientRect();
          return { left: 0, top: b.top - 16, width: innerWidth, height: parts.roulette.LZ.matches ? 0 : innerHeight - b.top + 16 };
        },
        dust: 0,
        cov: 0.3,
      }),
    ];
  }
  return XBARS;
}

function xSheet(c: SnowCard) {
  if (!c.xs) {
    const e = c === PSC ? $('psheet') : $('csheet');
    c.xs = new Snow({
      host: e,
      root() {
        return e;
      },
      reg() {
        return { left: 0, top: 0, width: e.offsetWidth, height: e.offsetHeight };
      },
      dust: 0,
      cov: 0.34,
    });
  }
  return c.xs;
}

function xSync() {
  [0, 330].forEach(t => {
    setTimeout(() => {
      if (xmOn() && !xPage().mv) {
        xPage().sync();
      }
    }, t);
  });
}

/* another page or game: its own snow, a bit shaken by the move */
function xTurn() {
  const k = xKey();
  const was = XCUR;
  if (k === XCUR) return;
  if (XSN[XCUR]) {
    XSN[XCUR].gone = Date.now();
  }
  XCUR = k;
  for (const q in XSN) {
    XSN[q].c.style.display = q === k && xmOn() ? '' : 'none';
  }
  const S = xPage();
  S.c.style.display = xmOn() ? '' : 'none';
  S.mvs('transition', '');
  S.mvs('transform', '');
  S.mvs('opacity', '');
  S.mv = false;
  if (S.gone && S.W && Date.now() - S.gone > 3e3) {
    S.fresh();
    const c0 = S.cap;
    S.d = S.d.map((v, i) => Math.min(v, c0[i]));
  }
  S.sync();
  if (S.gone) {
    S.grow(Math.min(1, (Date.now() - S.gone) / 18e3 + 0.35));
  }
  if (was) {
    S.shake(0.25);
  }
  S.dirty = true;
}

function xSlide(S: Snow, x: number) {
  const l = S.lx;
  const f = Math.abs(x - l);
  S.mv = true;
  S.lx = x;
  S.mvs('transition', 'none');
  S.mvs('transform', `translateX(${x}px)`);
  XV = [Math.max(-420, Math.min(420, (x - l) * 22)), 0];
  S.shake(f / 700, null, 0.5);
  XV = [0, 0];
}

let XL = 0;
let XG = 0;
let XY = 0;
let XCP = 0;

(function () {
  XFC = xCv('xair', 21);
  XPAR = xCv('xair', 78);
  let od = 0;
  function loop(n: number) {
    if (!xmOn()) {
      XRUN = false;
      return;
    }
    requestAnimationFrame(loop);
    if (document.hidden || n - XL < 12) return;
    const dt = Math.min(0.1, (n - XL) / 1000);
    frame(n - XL, XRES);
    XL = n;
    xAir(dt);
    if (!$('shop').hidden || xCover()) return;
    od += dt;
    if (od > 0.03) {
      xFall(od);
      od = 0;
    }
    const S = xPage();
    /* a phone that can't keep up gets a coarser picture, not a jerky one */
    xAvaRun(dt);
    if (S.dirty || XP.length) {
      XSL = XSL * 0.95 + dt * 0.05;
      if (XSL > 0.036 && XRES > 1) {
        XRES = Math.max(1, XRES - 0.5);
        XSL = 0;
        S.dirty = true;
      }
    }
    S.ease(dt);
    if (!S.mv && S.sk && !XP.length) {
      S.sk = Math.max(0, S.sk - dt);
    }
    if (Math.abs(CP - XCP) > 0.004) {
      XCP = CP;
      const ch = $('cchip').getBoundingClientRect();
      const nv = document.querySelector('.nav') as HTMLElement;
      const cx = ch.left + ch.width / 2;
      slid(nv, cx, ch.width / 2 + 4);
      if (!parts.roulette.LZ.matches && !S.mv) {
        S.brush(cx, nv.getBoundingClientRect().top - 4, 15);
      }
    }
    const pop = !$('xmod').hidden || !$('wov').hidden;
    const open = SHEETS.findLast(c => c.y < 1);
    SHEETS.forEach(c => {
      if (c.y >= 1) {
        if (c.xb) {
          for (const u in XSN) {
            XSN[u].unplow();
            XSN[u].fast = XQUICK;
          }
          S.fresh();
        }
        c.xb = null;
        return;
      }
      const X = xSheet(c);
      const sheet = X.host as HTMLElement;
      if (!c.xb) {
        const q = sheet.style;
        const k = [q.transform, q.visibility];
        q.transform = 'none';
        q.visibility = 'visible';
        X.sync();
        X.ease(1);
        X.grow(0.5);
        q.transform = k[0];
        q.visibility = k[1];
      }
      const r = sheet.getBoundingClientRect();
      if (c.xb === null || c.xb === undefined || Math.abs(r.bottom - c.xb) > 0.5) {
        X.shake(c.xb ? Math.min(0.2, Math.abs(r.bottom - c.xb) / 1500) : 0, null, 0.45);
        S.plow(r, !c.xb || r.bottom > c.xb);
        c.xb = r.bottom;
        c.rest = 0;
      } else {
        c.rest = (c.rest || 0) + 1;
        if (c.rest === 2) S.unplow();
      }
    });
    const slow = n - XG > 100;
    const g = Math.min(1, (n - XG) / 1000);
    if (slow) {
      XG = n;
    }
    xBars().forEach(B => {
      if (slow && n - B.sy > 900) {
        B.sy = n;
        B.sync();
      }
      if (!B.W) return;
      B.ease(dt);
      if (slow) {
        B.grow(g / 12);
      }
      B.draw();
    });
    if (open) {
      const X = xSheet(open);
      if (X.W) {
        X.ease(dt);
      }
      if (slow && c0(open)) {
        if (n - XY > 700) {
          XY = n;
          X.sync();
        }
        X.grow(g / 16);
      }
      X.draw();
      S.draw();
      return;
    }
    if (pop) {
      S.draw();
      return;
    }
    S.tick(dt);
    S.slump(dt);
    if (slow && !S.mv) {
      if (n - XY > 700) {
        XY = n;
        S.sync();
      }
      S.grow((g / 18) * (S.fast > 0 ? 3 : 1));
      S.fast -= g;
    }
    S.draw();
  }
  function c0(c: SnowCard) {
    return c.y < 0.01 && (c.rest || 0) > 3;
  }
  /* ---- everything that pushes it */
  hook('drawn', xSync);
  hook('shown', () => {
    if (xmOn()) {
      xTurn();
      xSync();
    }
  });
  hook('bigWin', what => {
    if (xmOn()) {
      setTimeout(crackShow, what === 'number' ? 1500 : 1700);
    }
  });
  hook('dealing', () => {
    CHRISTMAS.worn = '';
    xCount('day');
  });
  hook('wheelTurns', xWheel);
  hook('celebrated', effect => {
    if (effect === 'snow') {
      xGust();
    }
  });
  hook('swept', (path, sec, r) => {
    if (xmOn()) {
      xPage().haul(path, sec, r);
    }
  });
  hook('dragged', (el: Element, d: number, can: unknown) => {
    if (!xmOn()) return;
    if (el === pgEl()) {
      xSlide(xPage(), can ? d : d * 0.25);
    } else {
      SHEETS.forEach(c => {
        if (c.y < 1 && c.xs) {
          c.xs.shake(Math.min(0.03, Math.abs(d - (c.fd || 0)) / 900), null, 0.4);
          c.fd = d;
        }
      });
    }
  });
  hook('letGo', el => {
    const S = xPage();
    if (el === pgEl() && S.mv) {
      S.lx = 0;
      S.mvs('transition', 'transform .25s cubic-bezier(.2,.8,.3,1)');
      S.mvs('transform', '');
      setTimeout(() => {
        S.mv = false;
        S.mvs('transition', '');
        xSync();
      }, 270);
    }
  });
  /* the snow of one page slides out with it, and the next one's slides in */
  let turning = false;
  hook('leaving', (el: Element, dir: number) => {
    turning = xmOn() && el === pgEl();
    if (!turning) return;
    const S = xPage();
    const w = Math.min(innerWidth, 600);
    const x = dir * -w * 0.6;
    xSlide(S, S.lx);
    S.shake(0.15, null, 0.5);
    S.mvs('transition', 'transform .16s ease-in,opacity .16s');
    S.mvs('transform', `translateX(${x}px)`);
    S.mvs('opacity', '0');
  });
  hook('arrived', dir => {
    if (!turning) return;
    turning = false;
    for (const k in XSN) {
      XSN[k].lx = 0;
      XSN[k].mv = false;
    }
    const w = Math.min(innerWidth, 600);
    const N = xPage();
    const c = N.c;
    N.mvs('transition', 'none');
    N.mvs('transform', `translateX(${dir * w * 0.45}px)`);
    N.mvs('opacity', '0');
    N.mv = true;
    c.getBoundingClientRect();
    N.mvs('transition', 'transform .26s cubic-bezier(.2,.8,.3,1),opacity .2s');
    N.mvs('transform', '');
    N.mvs('opacity', '');
    setTimeout(() => {
      N.mvs('transition', '');
      N.mv = false;
      N.lx = 0;
      xSync();
    }, 300);
  });
  /* a finger leaves a trail, whatever else it is doing */
  function on(t: Element) {
    const h = t.closest?.('.hcard');
    if (h) return SHEETS.map(c => c.xs).find(x => x?.host === h);
    return t.closest?.('#shop,#career,.cmod,.sheet,.tdrop,#tpan,.nav,#wov') ? null : xPage();
  }
  /* a thumb or the rolling chip pushes the snow off the switch it slides on */
  function slid(e: Element, x: number, w: number) {
    const B = e.closest('.nav') && !parts.roulette.LZ.matches ? xBars()[0] : xPage();
    const r = e.getBoundingClientRect();
    for (let y = r.top - 4; y < r.bottom + 5; y += 10) {
      B.brush(x, y, Math.min(22, w));
    }
  }
  /* the finger. x, y: where it was. S: the snow it is on. sl: the switch it slides. t: when it was last felt. m: it has moved */
  let f: { x: number; y: number; S?: Snow | null; sl: Element | null; t: number; id: number; m?: boolean } | null = null;
  addEventListener(
    'pointerdown',
    e => {
      f =
        xmOn() && e.isPrimary !== false
          ? { x: e.clientX, y: e.clientY, S: on(e.target as Element), sl: (e.target as Element).closest?.('.seg,.pls,.nav'), t: 0, id: e.pointerId }
          : null;
    },
    true,
  );
  addEventListener(
    'pointermove',
    e => {
      if (e.pointerId !== f?.id) return;
      if (f.sl) {
        slid(f.sl, e.clientX, 24);
      }
      if (!f.S) return;
      const dx = e.clientX - f.x;
      const dy = e.clientY - f.y;
      const d = Math.hypot(dx, dy);
      if (!f.m && d < 8) return;
      f.m = true;
      XV = [Math.max(-300, Math.min(300, dx * 18)), Math.max(-300, Math.min(300, dy * 18))];
      const n = Math.max(1, Math.ceil(d / 8));
      let h = 0;
      for (let i = 1; i <= n; i++) {
        h += f.S.brush(f.x + (dx * i) / n, f.y + (dy * i) / n, 17, dx, dy);
      }
      XV = [0, 0];
      XHOLD = Date.now() + 1600;
      xAngel(f.S);
      f.x = e.clientX;
      f.y = e.clientY;
      if (h > 8 && Date.now() - f.t > 90) {
        f.t = Date.now();
        haptic('brush');
      }
    },
    true,
  );
  ['pointerup', 'pointercancel'].forEach(n => {
    addEventListener(
      n,
      () => {
        f = null;
      },
      true,
    );
  });
  /* a tap knocks it off the thing you tapped; opening a day or a round shakes the list under it */
  document.addEventListener(
    'click',
    e => {
      const b = (e.target as Element).closest?.('button,[data-k]');
      if (!b) return;
      const sl = b.closest('.seg,.pls');
      const S = xmOn() && on(b);
      if (sl && xmOn()) {
        const c = b.getBoundingClientRect();
        slid(sl, c.left + c.width / 2, c.width / 2);
      }
      if (!S || !S.W) return;
      const r = b.getBoundingClientRect();
      if (!sl && r.width * r.height < S.w * S.h * 0.35 && !b.closest('#mine,#lay,#tsvg,.seat')) {
        S.dig(r);
      }
      const L = b.closest('#hlist');
      if (L) {
        S.shake(0.4, { left: r.left, right: r.right, top: r.top - 6, bottom: S.c.getBoundingClientRect().bottom });
      }
      xSync();
    },
    true,
  );
  document.addEventListener(
    'scroll',
    e => {
      const t = e.target as Element & { _xy?: number };
      if (!xmOn() || !t.getBoundingClientRect) return;
      const S = on(t);
      const y = t.scrollTop;
      const d = y - (t._xy || 0);
      t._xy = y;
      if (!S || !d || Math.abs(d) > 400) return;
      const R = t.getBoundingClientRect();
      S.shift(R, d);
      S.zones();
    },
    true,
  );
  addEventListener('resize', () => {
    setTimeout(xSync, 120);
  });
  XSTART = () => {
    if (!XRUN) {
      XRUN = true;
      XL = performance.now();
      requestAnimationFrame(loop);
    }
  };
})();

/* the snow win effect lays some of it on the table */
function xGust() {
  if (!xmOn()) return;
  const S = xPage();
  if (S.W) {
    for (let i = 1; i < 9; i++) {
      setTimeout(() => {
        S.grow(0.06);
      }, i * 220);
    }
  }
}

/* ---- shake the phone and all the snow on the page slides off the bottom, bar and open card too. It starts to settle again after a few seconds */
/* L: the layers. t: how far along. y: how far down. s: seconds it takes */
let XAV: { L: Snow[]; t: number; y: number; s: number } | null = null;
let XAVT = 0;

function xAva() {
  const S = xPage();
  if (XAV || !S.W || !xmOn() || WEL || !$('xmod').hidden || !$('wov').hidden || !$('shop').hidden || xCover()) return false;
  const L = [S, ...xBars(), ...SHEETS.filter(c => c.y < 1).map(c => c.xs)].filter(s => s?.W) as Snow[];
  if (!L.some(s => !s.bar && s.d.reduce((a, v) => a + (v > 0.42 ? 1 : 0), 0) > s.d.length * 0.04)) return false;
  L.forEach(s => {
    s.unplow();
    s.dr = [];
  });
  XHOLD = Date.now() + 5000;
  XAVT = Date.now() + 45e3;
  haptic('big');
  if (motionOff()) {
    L.forEach(xBare);
    xAvaWon();
  } else {
    XAV = { L, t: 0, y: 0, s: 0.85 * spd() };
  }
  return true;
}

function xBare(s: Snow) {
  s.d.fill(0);
  s.dirty = true;
}

/* the whole layer gathers speed, throwing up powder along its top edge as it goes */
function xAvaRun(dt: number) {
  if (!XAV) return;
  const A = XAV;
  A.t += dt / A.s;
  const y = (innerHeight + 40) * A.t * A.t;
  A.L.forEach(s => {
    const n = Math.min(s.H, Math.round(y / s.X) - Math.round(A.y / s.X));
    if (n > 0) {
      s.d.copyWithin(n * s.W, 0, (s.H - n) * s.W);
      s.d.fill(0, 0, n * s.W);
      s.dirty = true;
    }
  });
  XV = [0, Math.min(420, ((y - A.y) / dt) * 0.5)];
  for (let i = 0; i < 4; i++) {
    xPuff(Math.random() * innerWidth, y + Math.random() * 60, 2, 16, 14, true);
  }
  XV = [0, 0];
  A.y = y;
  if (A.t >= 1) {
    A.L.forEach(xBare);
    XAV = null;
    xAvaWon();
  }
}

function xAvaWon() {
  if (!seasonSaved('christmas').ava) {
    seasonSave('christmas', 'ava', 1);
    badgeNow();
  }
}

/* a shake is four hard pushes, each against the one before. Walking, or putting the phone down, is not */
let XSH = { n: 0, t: 0, x: 0, y: 0, z: 0 };
let XSG: { x: number; y: number; z: number } | null = null;

function xMotion(e: DeviceMotionEvent) {
  if (document.hidden || !xmOn() || SET.xshk === 'off') return;
  let a = e.acceleration as { x: number; y: number; z: number } | null;
  const g = e.accelerationIncludingGravity as { x: number; y: number; z: number } | null;
  if (typeof a?.x !== 'number') {
    if (typeof g?.x !== 'number') return;
    const w = XSG || { x: g.x, y: g.y, z: g.z };
    XSG = w;
    w.x += (g.x - w.x) * 0.1;
    w.y += (g.y - w.y) * 0.1;
    w.z += (g.z - w.z) * 0.1;
    a = { x: g.x - w.x, y: g.y - w.y, z: g.z - w.z };
  }
  app.SHAKEOK = true;
  if (Math.hypot(a.x, a.y, a.z) < 13) return;
  const now = Date.now();
  const late = now - XSH.t > 600;
  if (!late && a.x * XSH.x + a.y * XSH.y + a.z * XSH.z >= 0) return;
  XSH = { n: late ? 1 : XSH.n + 1, t: now, x: a.x, y: a.y, z: a.z };
  if (XSH.n >= 4) {
    XSH.n = 0;
    xAva();
  }
}
addEventListener('devicemotion', xMotion);

/* asks for motion, only ever from the switch in Settings or the popup */
function shkGet() {
  if (app.SHAKEOK || !shakeAsks()) return;
  window.DeviceMotionEvent.requestPermission().then((r: string) => {
    if (r === 'granted') {
      app.SHAKEOK = true;
      syncUI();
      renderSet();
    } else {
      shkNo();
    }
  }, shkNo);
}

function shkNo() {
  SET.xshk = 'off';
  saveSet();
  syncUI();
  renderSet();
  toast('No motion access. Reopen the app to try again', { mood: 'sad', gold: false, ms: 3200 });
}

document.addEventListener('click', e => {
  const b = (e.target as Element).closest?.<HTMLElement>('[data-x=shkyes],[data-x=shkno]');
  if (!b) return;
  const y = b.dataset.x === 'shkyes';
  SET.xshk = y ? 'on' : 'off';
  saveSet();
  syncUI();
  xclose();
  if (y) {
    shkGet();
  }
});

function shkTell() {
  if (SET.xshk || !shakeAsks() || !xmOn()) return;
  xq(() => {
    xmod(motion);
  });
}

/* the presents come first: this waits for the next time the app is opened */
if (ls('ct_xday')) {
  setTimeout(shkTell, 2300);
}

/* on or off, from the setting or the calendar */
function xApply() {
  const on = xmOn();
  if (!XRDY || on === XISON) return;
  XISON = on;
  document.querySelectorAll('.xsnow,.xair').forEach(c => {
    c.style.display = on ? '' : 'none';
  });
  XCUR = '';
  pcDraw();
  if (on) {
    xTurn();
    xSync();
    XSTART();
  } else {
    XP = [];
    XWH = null;
    CHRISTMAS.worn = '';
  }
}
hook('season', xApply);
hook('shakeWanted', shkGet);

/* ---- crackers: a blackjack, or a number that comes up. Pays 25p to £1 (47.5p on average), about 2p a hand: under 75% of the house edge */
const XJ = [
  ['What does Santa become when he loses all his chips?', 'Saint Nickel-less.'],
  ['What did the roulette ball get for Christmas?', 'Pocket money.'],
  ['Why does Rudolph always bet on red?', 'He thinks he nose best.'],
  ['Why was the turkey thrown out of the card room?', 'Fowl play.'],
  ['How do snowmen pay at the table?', 'Cold, hard cash.'],
  ["Why don't reindeer play blackjack?", 'Too many bucks at stake.'],
  ['What do blackjack dealers send at Christmas?', 'Cards.'],
  ['Why did the snowman stand on 12?', 'He was afraid of a meltdown.'],
  ['What do you get if you cross a snowman with a card shark?', 'Frostbite.'],
];

let XJI = rnd(XJ.length);
/* the cracker that is open. v: what fell out. j: its joke */
let XCK: { v: number; j: string[] } = { v: 0, j: [] };

/* the paper crown from a cracker, worn until the next hand or spin */
function xCrown(colour: string) {
  return (
    `<path d="M-31 -14 L-34 -46 L-21 -33 L-12 -52 L0 -35 L12 -52 L21 -33 L34 -46 L31 -14 Q0 -25 -31 -14Z" fill="${colour}"/>` +
    '<path d="M-21 -33 L-19 -18 M0 -35 V-20 M21 -33 L19 -18" stroke="#000" stroke-opacity=".22" stroke-width="1.6"/>' +
    '<path d="M-31 -14 L-32 -24 Q0 -35 32 -24 L31 -14 Q0 -25 -31 -14Z" fill="#fff" opacity=".22"/>'
  );
}

const XCOL = ['#8b4fc0', '#2f9e5b', '#e0457b', '#e8a91c', '#2f7fd0'];

/* one end of a cracker. s: -1 is the left, 1 the right */
function crackHalf(s: number) {
  const g = `<g class="h ${s < 0 ? 'l' : 'r'}" style="transform-origin:160px 50px"><g transform="translate(160 50) scale(${s} 1)">` +
    '<path d="M0 -25 H62 Q70 0 62 25 H0Z" fill="#b3202c"/><path d="M0 -25 H62 Q64 -20 65 -14 H0Z" fill="#fff" opacity=".16"/>' +
    '<path d="M62 -25 Q76 -12 82 -9 Q84 0 82 9 Q76 12 62 25 Q70 0 62 -25Z" fill="#7d141e"/>' +
    '<path d="M80 -9 Q100 -20 132 -31 L124 -20 L136 -11 L126 0 L136 11 L124 20 L132 31 Q100 20 80 9 Q84 0 80 -9Z" fill="#b3202c"/>' +
    '<path d="M86 -5 L118 -17 M87 0 L120 0 M86 5 L118 17" stroke="#7d141e" stroke-width="2"/>' +
    '<rect x="76" y="-11" width="8" height="22" rx="4" fill="#e0bf63"/><rect x="48" y="-25" width="6" height="50" fill="#e0bf63"/>';
  return `${g}</g></g>`;
}

function crackSvg() {
  return (
    `<svg viewBox="0 0 320 100" aria-hidden="true">${crackHalf(-1)}${crackHalf(1)}<g class="h m">` +
    '<circle cx="160" cy="50" r="17" fill="#f4ead2" stroke="#e0bf63" stroke-width="3"/>' +
    '<path d="M160 39 C153 47 149 50 149 54 C149 59 155 60 158 57 L156 62 H164 L162 57 C165 60 171 59 171 54 C171 50 167 47 160 39Z" fill="#1b1b20"/>' +
    '</g></svg>'
  );
}

function crackShow() {
  xq(() => {
    const r = Math.random();
    let v = 1;
    if (r < 0.8) v = r < 0.5 ? 0.25 : 0.5;
    XCK = { v, j: XJ[XJI++ % XJ.length] };
    BANG = false;
    haptic('good');
    xmod(cracker, { art: crackSvg() });
    const c = $('xck');
    let x0: number | null = null;
    c.addEventListener('pointerdown', e => {
      x0 = e.clientX;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', e => {
      if (x0 === null) return;
      const d = Math.min(34, Math.abs(e.clientX - x0));
      (c.querySelector('.l') as HTMLElement).style.transform = `translateX(${-d * 0.5}px)`;
      (c.querySelector('.r') as HTMLElement).style.transform = `translateX(${d * 0.5}px)`;
      if (d >= 34) {
        x0 = null;
        crackPull();
      }
    });
    ['pointerup', 'pointercancel'].forEach(n => {
      c.addEventListener(n, () => {
        if (x0 === null) return;
        x0 = null;
        c.querySelectorAll<HTMLElement>('.h').forEach(h => {
          h.style.transform = '';
        });
      });
    });
  });
}

/* the cracker has gone bang */
export const pulled = new Screen();
let BANG = false;

export function bangNow() {
  return BANG;
}

function crackPull() {
  const c = $('xck');
  if (!c || c.classList.contains('go')) return;
  c.classList.add('go');
  c.querySelectorAll<HTMLElement>('.h').forEach(h => {
    h.style.transform = '';
  });
  c.querySelector('.m')?.remove();
  BANG = true;
  pulled.redraw();
  (document.querySelector('#xmod [data-x=pull]') as HTMLButtonElement).disabled = true;
  haptic('big');
  sfx('snap');
  xPaper(c);
  setTimeout(
    () => {
      CHRISTMAS.worn = xCrown(XCOL[rnd(XCOL.length)]);
      xmod(joke, { q: XCK.j[0], a: '' });
    },
    motionOff() ? 0 : 720,
  );
}

function xPaper(el: HTMLElement) {
  if (motionOff()) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('i');
    const a = Math.random() * 6.3;
    const d = 60 + Math.random() * 130;
    p.className = 'cfx confetti';
    p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${XCOL[i % 5]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d + 90}px;--r:${Math.random() * 720}deg`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1500);
  }
}

/* the answer goes on the same slip, so the popup is only drawn again */
function crackJoke() {
  xmod(joke, { q: XCK.j[0], a: XCK.j[1], won: pTxt(XCK.v) });
  haptic('win');
}

document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('[data-x]');
  if (!b) return;
  const k = b.dataset.x;
  if (k === 'pull') {
    crackPull();
  } else if (k === 'joke') {
    crackJoke();
  } else if (k === 'crack') {
    reward(XCK.v, 'Cracker', b);
    xclose();
    xCount('crack');
  }
});

/* as the app opens the snow settles on a bare table, the same way it grows back. With animations off it is already lying there */
function xSettle() {
  [xPage(), ...xBars()].forEach(S => {
    S.d = S.cap.map(v => motionOff() ? v : 0);
    S.fast = XQUICK;
  });
  XG = performance.now(); // it grows from now, not by all the time since the app opened
}

/* one heavy piece at a time, with room for the page to draw in between: the grain, the painter, then the snow itself */
setTimeout(() => {
  xNoiseTex();
  setTimeout(() => {
    xGl(() => {
      setTimeout(() => {
        parts.blackjack.fitMine();
        XRDY = true;
        xApply();
        if (xmOn()) {
          xBars()[0].sync();
          xSettle();
        }
        setTimeout(() => {
          parts.blackjack.fitMine();
          xSync();
        }, 400);
      }, 0);
    });
  }, 0);
}, 0);

/* ---- Open the app on any day of the season, 1 December to 5 January, and the snowman, snow coins, the snow win effect and a badge are yours for good */
function xDayGot() {
  return !!ls('ct_xday');
}

function xDay(force?: boolean) {
  const d = new Date();
  if (!force && (xDayGot() || !xmOn())) return;
  if (!xDayGot()) {
    ls('ct_xday', d.getFullYear());
    parts.shop.SHOP.own['coin.snow'] = parts.shop.SHOP.own['cel.snow'] = 1;
    ls('ct_shop', parts.shop.SHOP);
    app.BCT = 0;
    const f = ls('ct_fmu') || [];
    const s = ls('ct_shu') || [];
    if (!f.includes('m')) {
      f.push('m');
      ls('ct_fmu', f);
    }
    ['coin.snow', 'cel.snow'].forEach(k => {
      if (!s.includes(k)) {
        s.push(k);
      }
    });
    ls('ct_shu', s);
    if (!app.BGOT) {
      app.BGOT = ls('ct_bdg') || [];
    }
    if (!app.BGOT.includes('Merry Christmas')) {
      app.BGOT.push('Merry Christmas');
      ls('ct_bdg', app.BGOT);
    }
    pcDraw();
    pushSoon();
  }
  parts.shop.shRules();
  xq(() => {
    haptic('win');
    xmod(presents);
    const o = parts.shop.SHOP.eq.cel;
    parts.shop.SHOP.eq.cel = 'snow';
    celebrate(true);
    parts.shop.SHOP.eq.cel = o;
  });
}

document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('[data-x=dlater],[data-x=dwear]');
  if (!b) return;
  if (b.dataset.x === 'dwear') {
    parts.shop.SHOP.eq.fm = 'm';
    parts.shop.SHOP.eq.coin = 'snow';
    parts.shop.SHOP.eq.cel = 'snow';
    ls('ct_shop', parts.shop.SHOP);
    parts.shop.shopApply();
    pcDraw();
    fmRe();
    haptic('big');
  }
  xclose();
});

/* the manager's face wherever it is already on the page */
function fmRe() {
  try {
    parts.blackjack.render();
    parts.roulette.renderR();
  } catch {
    /* mid-hand: the next draw shows it */
  }
}
setTimeout(xDay, 1800);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    setTimeout(xDay, 900);
  }
});

function xCount(k: string) {
  if (prizeWon(k) || !xmOn()) return;
  const d = new Date();
  if (k === 'day') {
    const l = (seasonSaved('christmas').y === CHRISTMAS.year(d) && seasonSaved('christmas').day) || [];
    const n = (d.getMonth() + 1) * 100 + d.getDate();
    if (l.includes(n)) return;
    seasonSaved('christmas').y = CHRISTMAS.year(d);
    seasonSave('christmas', 'day', l.concat(n));
  } else {
    seasonSave('christmas', k, (seasonSaved('christmas')[k] || 0) + 1);
  }
  if (prizeCount(k) >= prizeRule(k)[1]) {
    seasonSave('christmas', 'got', (seasonSaved('christmas').got || []).concat(k));
    setTimeout(xWin, k === 'day' ? 400 : 900, prizeRule(k)[2], prizeRule(k)[0]);
  }
}

function xWin(k: string, why: string) {
  const a = k.split('.');
  const x = parts.shop.shIt(a[0], a[1]);
  const s = ls('ct_shu') || [];
  if (!s.includes(k)) {
    s.push(k);
    ls('ct_shu', s);
  }
  parts.shop.shRules();
  function go() {
    if ((parts.blackjack.G.phase !== 'bet' && parts.blackjack.G.phase !== 'done') || app.RSPIN) {
      setTimeout(go, 900);
      return;
    }
    xq(() => {
      haptic('win');
      sfx('win');
      xmod(won, { c: a[0], id: a[1], name: x[1], why });
    });
  }
  go();
}

document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('[data-x=wear]');
  if (b) {
    const a = (b.dataset.v as string).split('.');
    parts.shop.SHOP.eq[a[0]] = a[1];
    ls('ct_shop', parts.shop.SHOP);
    parts.shop.shopApply();
    pcDraw();
    xclose();
  }
});

/* Snow angel: a finger has cleared nearly all of the snow off a table */
function xAngel(S: Snow) {
  if (seasonSaved('christmas').ang || Date.now() < XAVT || NAV.v !== 'play' || S !== xPage() || !S.W) return;
  const e = S.root().querySelector('.tbl,.laywrap');
  if (!e || Date.now() - S.at0 < 250) return;
  S.at0 = Date.now();
  const b = S.box(e.getBoundingClientRect());
  let n = 0;
  let t = 0;
  const q = 14 / S.X;
  for (let y = Math.max(0, Math.trunc(b[1] + q)); y < Math.min(S.H, b[3] - q); y++) {
    for (let x = Math.max(0, Math.trunc(b[0] + q)); x < b[2] - q; x++) {
      const i = y * S.W + x;
      if (S.cap[i] > 0.5) {
        t++;
        if (S.d[i] > 0.42) {
          n++;
        }
      }
    }
  }
  if (t > 400 && n / t < 0.12) {
    seasonSave('christmas', 'ang', 1);
    haptic('big');
    badgeNow();
  }
}
