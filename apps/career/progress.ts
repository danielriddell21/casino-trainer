/* How far career mode has come (ct_career), what it has given out, and the secret rewards */
import { app, fmBosses, FMD, fmEq, ls, parts, saveW } from '@casino/state';
import { BD, CB, CHP, FDB, LINES2 } from './art.ts';
import type { Game } from './table.ts';
import { V } from './venues.ts';
import LETTERS from './pinyon-script.woff2?inline';

/* a won boss joins the app's own floor managers; before that they only exist in career mode */
fmBosses(BD);

app.TIPX = (l: string, md: string) => {
  const L = LINES2[fmEq()];
  if (!L || l !== 'Result') return '';
  if (md === 'wow') return L[0];
  return md === 'sad' ? L[1] : '';
};

/* who joins from casino i, and their name */
export const mgr = (i: number) => V[i]?.boss[0];
export const mgrN = (i: number) => (i === 3 ? 'Old-school gent' : V[i]?.boss[1]);

function join(i: number) {
  const k = mgr(i);
  if (!k) return;
  parts.shop.SHOP.own[`fm.${k}`] = 1;
  if ('bl'.includes(k)) {
    FMD[k][2] = '';
    FMD[k][15] = "You beat me fair and square. I'll run your floor now.";
    return;
  }
  if (FMD[k]) return;
  const d = BD[k].d;
  d[0] = mgrN(i);
  d[4] = `Beat ${d[0]}`;
  d[15] = LINES2[k][2];
  FMD[k] = d;
  parts.shop.SHOPI.fm.it.push([k, d[0], 0, '#1f5e3b', '', V[i].c]);
  const seen = ls('ct_fmu') || [];
  if (!seen.includes(k)) {
    seen.push(k);
    ls('ct_fmu', seen);
  }
}

/** icon, name, what for
    @type {[string, string, string][]} */
export const BADGE: [string, string, string][] = [
  ['🎪', 'Pier pressure', 'Beat Candyfloss Kit in Blackpool'],
  ['🎤', 'Encore', 'Beat Sonny Mills in Manchester'],
  ['🥃', 'Second opinion', 'Beat Dr Munro in Edinburgh'],
  ['🏛️', 'Old money', 'Beat Lord Ashby in London'],
  ['👑', 'Coup de grâce', 'Beat Le Comte in Monte Carlo'],
  ['🤠', 'Last one standing', 'Beat Ruby Vance in Dallas'],
  ['☄️', 'End of the legend', 'Beat The Legend in Las Vegas'],
  ['🔑', 'Both sides of the table', 'Finish career mode'],
];

/* secret rewards for how a casino is beaten, after the bonus challenges of a good heist game: three badges, then three trophies (KEEP 8 to 10).
   Icon, name, what for, and the clue that shows while it is still to win. A clue never says how many casinos or bosses there are */
export const SEC: [icon: string, name: string, about: string, clue: string][] = [
  ['🧤', 'Clean gloves', 'Three stars at every table in one casino', 'Be spotless at every table in one casino'],
  ['🎧', 'No earpiece', 'Win every table in one casino without the strategy card', 'Beat a casino without the strategy card'],
  ['🏃', 'Quick exit', 'Clean out a boss before the tenth hand', 'Clean out a boss before they’ve warmed up'],
  ['', 'Not a scratch', 'Clear a casino without going broke, losing to its boss or walking out while down', 'Get through a casino without a knock'],
  ['', 'Same crew', 'Beat all seven bosses with the same floor manager', 'Bring the same face to every boss'],
  ['', 'Gambler Mastermind', 'All 28 tables in order: no strategy card, one floor manager, never broke', 'The whole story in one perfect run, without the strategy card'],
];

/* each boss gives pieces of the types the shop already sells: [type, id, name]. An x marks the ones that were in the shop before */
export type Gift = [kind: string, id: string, name: string, extra?: string];
export const GIVE: Gift[][] = [
  [
    ['fd', 'kit', 'Seaside rock'],
    ['cb', 'kit', 'Candy stripe'],
  ],
  [
    ['fd', 'sonny', 'Stage lights'],
    ['chips', 'sonny', 'Blue note'],
  ],
  [
    ['fd', 'munro', 'Highland weave'],
    ['cb', 'munro', 'Tartan'],
  ],
  [
    ['fd', 'ashby', 'Club quilt'],
    ['chips', 'ashby', 'Private club'],
  ],
  [
    ['fd', 'comte', 'Riviera fans'],
    ['cb', 'comte', 'Harlequin'],
  ],
  [
    ['fd', 'ruby', 'Texas sunset'],
    ['cb', 'ruby', 'Sunburst'],
  ],
  [
    ['fd', 'legend', 'Neon nights'],
    ['cb', 'legend', 'Neon rings'],
  ],
  [
    ['fd', 'pitboss', 'Pinstripe'],
    ['title', 'house', 'The House'],
    ['frame', 'marquee', 'Marquee lights'],
  ],
];
export const TYP: Record<string, string> = {
  fd: 'Felt design',
  cb: 'Card back',
  chips: 'Chips',
  title: 'Title',
  frame: 'Profile frame',
  cel: 'Celebration',
  cf: 'Card faces',
  felt: 'Table felt',
};

const EX: Gift[] = [
  ['chips', 'pastel', 'Pastel', 'x'],
  ['cel', 'sparks', 'Gold sparks', 'x'],
  ['cf', 'vintage', 'Vintage', 'x'],
  ['cf', 'ivory', 'Ivory classic', 'x'],
  ['cb', 'diamond', 'Diamond', 'x'],
  ['cel', 'fireworks', 'Fireworks', 'x'],
  ['felt', 'gold', 'Gilded', 'x'],
  ['cel', 'goldrain', 'Golden rain', 'x'],
];
GIVE.forEach((g, i) => g.push(EX[i]));

/* how a piece looks in the shop: its colour, and the picture on it */
const COLOUR: Record<string, string> = { fd: '#1e6d48', title: '', frame: '#b3182b' };
const PICTURE: Record<string, (i: number) => string> = {
  fd: i =>
    `<i class="fdp" style='right:auto;bottom:auto;width:250%;height:250%;transform:scale(.4);transform-origin:0 0;background:${FDB[i]}'></i>`,
  cb: i => `<i class="card back" style="width:30px;height:42px;border-width:2px;${CB[i]}"></i>`,
  chips: i => `<i class="chip" style="width:36px;height:36px;font-style:normal;${CHP(i)}">£10</i>`,
};
const shopItem = (i: number, [c, id, n]: Gift): [string, string, number, string, string, string] => [
  id,
  n,
  0,
  COLOUR[c] ?? '#14402b',
  PICTURE[c]?.(i) ?? '',
  V[Math.min(i, 6)].c,
];

/* progress on the secret rewards. nc: tables won without the strategy card (bits). cl: tables cleared in a row in each casino. cr: who ran the floor at each boss.
   n and w: how far the full run is, and with whom */
interface Secrets {
  nc: number[];
  cl: number[];
  cr: string[];
  n: number;
  w: string;
}
/* what is saved. on: unlocked. P: stars at the four tables of each casino. job: the Legend's job is taken. sh: stars for each shift. got: bosses' prizes.
   sec: secret rewards. f: failed tries since each table was last won. card: tables with the strategy card out (bits). let: the last letter read. seen: the newest casino seen on the map */
interface Story {
  on: boolean;
  P: number[][] | null;
  job: boolean;
  sh: number[];
  got: number[];
  sec: number[];
  x: Secrets;
  f: number[][];
  card: number[];
  let?: number;
  seen?: number;
}
const none = () => Array.from({ length: 7 }, () => [0, 0, 0, 0]);
export const ST: Story = { on: false, P: null, job: false, sh: [0, 0, 0, 0], got: [], sec: [], f: none(), card: [0, 0, 0, 0, 0, 0, 0], ...ls('ct_career') };
ST.x = { nc: [0, 0, 0, 0, 0, 0, 0], cl: [0, 0, 0, 0, 0, 0, 0], cr: ['', '', '', '', '', '', ''], n: 0, w: '', ...(ST.x as object) } as Story['x'];

if (ST.P?.length === 6) {
  ST.P.splice(5, 0, [0, 0, 0, 0]);
  ST.got = ST.got.filter(i => i < 5);
  ST.job = false;
  ST.sh = [0, 0, 0, 0];
}

export const save = () => {
  ST.P = P;
  ls('ct_career', ST);
};

/* £10k for 10,000 */
export const kk = (n: number) => (n >= 1000 ? `£${(n / 1000).toString().replace(/\.0$/, '')}k` : `£${n}`);
export const P: number[][] = ST.P || none();
export const starsN = () => [...P.flat(), ...ST.sh].reduce((a, b) => a + b, 0);

/* the casino being played: 7 when they are all beaten */
export const cur = () => {
  const i = P.findIndex(a => !a[3]);
  return i < 0 ? 7 : i;
};

/* its next table: 3 is the boss */
export const nextM = (i: number) => {
  const k = P[i].findIndex(s => !s);
  return k < 0 ? 3 : k;
};

/* a letter has not been read */
export const waits = () => {
  const c = cur();
  return c > 0 && c < 7 && (ST.let || 0) < c;
};

export const won = (i: number) => {
  if (i < 7) return `Won from ${V[i].boss[1]} in ${V[i].c}`;
  return i === 7 ? 'Handed over by The Legend' : SEC[i - 5][2];
};
/* the shelf on the player card: what was won, and one "?" while there are bosses' trophies left. The secret ones still to win stand greyed out after it */
export const won8 = () => [...[...ST.got].sort((a, b) => a - b), ...ST.sec.filter(k => k > 2).sort((a, b) => a - b).map(k => k + 5)];
export const more = () => ST.got.length < 8;
export const secretsLeft = () => [3, 4, 5].filter(k => !ST.sec.includes(k)).map(k => k + 5);

/* how far a secret reward is: [now, target]. No target where the number would say how much of the story is left, null while there is nothing to count */
export function secretFar(k: number): [now: number, target?: number] | null {
  const { nc, cl, cr, n } = ST.x;
  const most = (l: number[]) => Math.max(...l);
  const now = [
    most(P.map(a => a.filter(s => s === 3).length)),
    most(nc.map(bits => [0, 1, 2, 3].filter(t => bits & (1 << t)).length)),
    0,
    most(cl),
    most(cr.map(w => (w ? cr.filter(c => c === w).length : 0))),
    n,
  ][k];
  if ([0, 1, 3].includes(k)) return [now, 4];
  return now ? [now] : null;
}

export function unlock() {
  ST.on = true;
  save();
  extras();
}

/* badges and boss tables join the app's own lists once career mode is open */
export function extras() {
  ST.got.forEach(own);
  if (P.some(clean) && !ST.sec.includes(0)) ST.sec.push(0);
  if (ST.on) [0, 1, 2].forEach(secretBadge);
}

const clean = (a: number[]) => a.every(n => n === 3);

/* a secret badge stands with the app's own: its clue until it is won, then what it was for */
function secretBadge(k: number) {
  const [icon, name, about, clue] = SEC[k];
  const says = ST.sec.includes(k) ? about : clue;
  const there = parts.practice.BADGES.find(b => b[1] === name);
  if (there) there[2] = says;
  else parts.practice.BADGES.push([icon, name, says, () => ST.sec.includes(k)]);
}

function pin(n: string) {
  if (!app.BGOT) app.BGOT = ls('ct_bdg') || [];
  if (!app.BGOT.includes(n)) app.BGOT.push(n);
  ls('ct_bdg', app.BGOT);
}

/* a table is won: moves the secret rewards on, and gives back the ones just earned */
export function secWon(g: Game) {
  const { i, k } = g;
  const x = ST.x;
  const w = fmEq();
  const at = i * 4 + k;
  if (!g.card) {
    x.nc[i] |= 1 << k;
    if (!at && (!x.n || x.w !== w)) {
      x.n = 1;
      x.w = w;
    } else if (at === x.n && x.w === w) x.n++;
  }
  if (x.cl[i] === k) x.cl[i]++;
  if (g.boss) x.cr[i] = w;
  const won = [
    clean(P[i]),
    x.nc[i] === 15,
    g.boss && g.n < 10 && g.him < g.v.min,
    x.cl[i] === 4,
    x.cr.every(c => c && c === x.cr[0]),
    x.n === 28,
  ];
  return SEC.filter((b, n) => {
    if (!won[n] || ST.sec.includes(n)) return false;
    ST.sec.push(n);
    if (n < 3) {
      secretBadge(n);
      pin(b[1]);
    }
    return true;
  });
}

/* a casino is no longer clean; going broke, or leaving with less than you came with, also ends the full run */
export function slip(i: number, down?: boolean) {
  ST.x.cl[i] = 0;
  if (down) ST.x.n = 0;
  save();
}

/* the strategy card: offered from the third failed try at one table, and kept until that table is won */
export const TRIES = 3;
export const hasCard = (i: number, k: number) => !!(ST.card[i] & (1 << k));

/* one more failed try. Answers with how many there have been */
export function failed(i: number, k: number) {
  ST.f[i][k]++;
  save();
  return ST.f[i][k];
}

/* taking the card ends the full run */
export function takeCard(i: number, k: number) {
  ST.card[i] |= 1 << k;
  ST.x.n = 0;
  save();
}

/* a won table starts over: no failed tries, and the card goes back */
export function cardBack(i: number, k: number) {
  ST.f[i][k] = 0;
  ST.card[i] &= ~(1 << k);
}

function own(i: number) {
  if (!parts.practice.BADGES.some(b => b[1] === BADGE[i][1])) parts.practice.BADGES.push([...BADGE[i], () => true]);
  GIVE[i].forEach(g => {
    const k = `${g[0]}.${g[1]}`;
    const it = parts.shop.SHOPI[g[0]].it;
    if (!it.some(x => x[0] === g[1])) {
      it.push(shopItem(i, g));
      parts.shop.SHOPU[k] = ['badge', BADGE[i][1]];
    }
    parts.shop.SHOP.own[k] = 1;
  });
  join(i);
}

export function prize(i: number, n: number) {
  if (ST.got.includes(i)) return;
  ST.got.push(i);
  app.WALLET += n;
  saveW();
  own(i);
  ls('ct_shop', parts.shop.SHOP);
  pin(BADGE[i][1]);
  const sn = ls('ct_shu') || [];
  GIVE[i].forEach(g => sn.push(`${g[0]}.${g[1]}`));
  ls('ct_shu', sn);
  save();
}

/* how each kind of piece looks once it is worn */
const WORN: Record<string, (i: number, id: string) => string> = {
  fd: (i, id) => `body[data-sfd=${id}] .tbl:not(.qb)::before{content:'';background:${FDB[i]};opacity:1}`,
  cb: (i, id) => `body[data-scb=${id}] .card.back{${CB[i]}}`,
  chips: (i, id) => `body[data-schips=${id}] :is(.chip,.rch,.chips button):not(#x){${CHP(i)}}`,
  frame: (_, id) =>
    `body[data-sframe=${id}] {--tier:linear-gradient(135deg,#d8303f,#8d0f1f 55%,#c22635);--tink:#ffe9a0}` +
    `body[data-sframe=${id}] .wal{box-shadow:0 0 0 5px #b3182b,0 0 14px #ff5b5b99;outline:3px dotted #ffe9a0;outline-offset:1px}`,
};
{
  const st = document.createElement('style');
  const worn = GIVE.flatMap((l, i) => l.filter(g => !g[3]).map(([c, id]) => WORN[c]?.(i, id) ?? ''));
  st.textContent =
    `@font-face{font-family:"Pinyon Script";src:url(${LETTERS}) format("woff2")}` +
    worn.join('') +
    '.sl{flex:none}.bsay{margin-top:3px;font-style:italic;color:var(--gold)}';
  document.head.append(st);
}
