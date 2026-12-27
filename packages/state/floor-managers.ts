/* The floor managers: their faces, moods and lines. */
import { parts } from './parts.ts';
import { seasonHat } from './seasons.ts';
import { app } from './state.svelte.ts';
import { $, haptic, ls, xmod } from './core.ts';
import { sfx } from './sound.ts';

/* ---------- floor managers: ten faces, nine moods, drawn as inline SVG ---------- */
export const FMSK = '#F8DCC8';
export const FMSS = '#E7B597';
const FMIN = '#3a2414';

function fmTop(b: string) {
  return (
    `<rect x="-24" y="-80" width="48" height="58" rx="4" fill="#1c1c21"/><rect x="-24" y="-35" width="48" height="9" fill="${b}"/>` +
    '<rect x="-18" y="-76" width="6" height="38" rx="3" fill="#fff" opacity=".13"/><ellipse cx="0" cy="-23" rx="38" ry="7" fill="#0e0e11"/>'
  );
}

/* the hats, each with a band of colour b */
export const FMHAT: Record<string, (b: string) => string> = {
  top: fmTop,
  bowler(b: string) {
    return (
      `<path d="M-26 -20 Q-27 -64 0 -64 Q27 -64 26 -20 Z" fill="#2a1d14"/><rect x="-26" y="-30" width="52" height="7" fill="${b}"/>` +
      '<path d="M-12 -58 Q-6 -62 2 -61" stroke="#fff" stroke-opacity=".18" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="0" cy="-21" rx="36" ry="6" fill="#1d130c"/>'
    );
  },
  visor(b: string) {
    return (
      `<path d="M-31 -10 Q0 -26 31 -10" stroke="${b}" stroke-width="5" fill="none"/>` +
      '<path d="M-30 -10 Q0 -27 30 -10 L40 -2 Q0 -20 -40 -2 Z" fill="#2e9a5e" opacity=".88"/>' +
      '<path d="M-40 -2 Q0 -20 40 -2" stroke="#1d6b40" stroke-width="2" fill="none"/>'
    );
  },
  fedora(b: string) {
    return (
      '<path d="M-24 -20 L-20 -56 Q0 -66 20 -56 L24 -20 Z" fill="#6b6f78"/>' +
      `<path d="M-9 -60 Q0 -52 9 -60" stroke="#4a4d54" stroke-width="3" fill="none"/><rect x="-24" y="-31" width="48" height="8" fill="${b}"/>` +
      '<path d="M-40 -18 Q0 -28 40 -18 Q0 -12 -40 -18 Z" fill="#55595f"/>'
    );
  },
  none() {
    return '';
  },
  tall(b: string) {
    return (
      `${fmTop(b)}<g transform="rotate(14 16 -48)">` +
      '<rect x="9" y="-58" width="13" height="18" rx="2" fill="#fff" stroke="#bbb" stroke-width=".6"/>' +
      '<path d="M15.5 -46 C12 -49 12 -53 15.5 -52 C19 -53 19 -49 15.5 -46 Z" fill="#d22"/></g>'
    );
  },
  snow(b: string) {
    return (
      `${fmTop(b)}<g transform="translate(17 -36)"><path d="M0 0 Q-9 -10 -15 -3 Q-10 4 0 0 Q9 -10 15 -3 Q10 4 0 0Z" fill="#2f8a4e"/>` +
      '<circle cx="-2.5" cy="0" r="3" fill="#e23b3b"/><circle cx="3" cy="1" r="3" fill="#c62020"/></g>' +
      '<path d="M-19 -58 Q-14 -65 -4 -62 Q6 -67 19 -58 Q12 -55 4 -57 Q-6 -53 -19 -58Z" fill="#fff"/>'
    );
  },
  mini(b: string) {
    return `<g transform="translate(0 -2) scale(.7)">${fmTop(b)}</g>`;
  },
};

function fmChip() {
  let n = '';
  for (let i = 0; i < 8; i++) {
    n += `<rect x="-4" y="-25" width="8" height="9" fill="#fff" transform="rotate(${i * 45} 0 10)"/>`;
  }
  return (
    '<rect x="-7" y="30" width="14" height="13" fill="#9e1a26"/>' +
    `<circle cx="0" cy="10" r="35" fill="#c62835"/>${n}<circle cx="0" cy="10" r="26" fill="#f7efe1"/>` +
    '<circle cx="0" cy="10" r="26" fill="none" stroke="#c62835" stroke-width="1.5" stroke-dasharray="3 3"/>'
  );
}

const FMSHADES =
  '<rect x="-24" y="1" width="20" height="11" rx="4" fill="#111"/><rect x="4" y="1" width="20" height="11" rx="4" fill="#111"/>' +
    '<path d="M-4 5 L4 5" stroke="#111" stroke-width="2.5"/><path d="M-20 3 L-12 3" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>';

/* side whiskers of colour c, down to a, and b on top */
export function fmSide(c: string, a: number, b?: string) {
  return `<path d="M-31 -14 Q-34 4 -29 ${a} L-25 -2 Q-24 -12 -18 -18 Z" fill="${c}"/><path d="M31 -14 Q34 4 29 ${a} L25 -2 Q24 -12 18 -18 Z" fill="${c}"/>${b || ''}`;
}

export type FloorManager = [
  name: string,
  price: number,
  unlock: string,
  unlockAt: string | number,
  hint: string,
  hat: string,
  band: string,
  tie: string,
  jacket: string,
  browColour: string,
  browWidth: number,
  flags: string,
  hair: string,
  underFace: string,
  overFace: string,
  intro: string,
];
export const FMD: Record<string, FloorManager> = {
  a: [
    'Pit boss',
    0,
    '',
    '',
    '',
    'top',
    '#b31b2c',
    '#c8202f',
    '#1b1b20',
    '#3a2414',
    3.5,
    '',
    fmSide('#3b2617', 14),
    '',
    '',
    "Evening. I run this floor. Play it straight and we'll get along.",
  ],
  k: [
    'Emoji boss',
    0,
    'push',
    '',
    'Turn on notifications',
    'tall',
    '#b31b2c',
    '#c8202f',
    '#1b1b20',
    '#5a3210',
    4,
    'emoji dots nonose',
    '',
    '',
    '<circle cx="14" cy="7" r="8.5" fill="#fff" fill-opacity=".18" stroke="#d4ad2c" stroke-width="2.2"/>' +
      '<path d="M22 10 Q30 24 23 41" stroke="#d4ad2c" stroke-width="1.2" fill="none"/>',
    "Notifications on? Splendid. I'll give you a nudge when the table's quiet.",
  ],
  d: [
    'Simple mascot',
    200,
    'badge',
    'First steps',
    'First steps badge',
    'top',
    '#b31b2c',
    '#c8202f',
    '#1b1b20',
    '#2b1a10',
    4,
    'round dots nonose',
    '<path d="M-30 -12 Q-36 -2 -30 4 Q-28 -6 -22 -16 Z" fill="#2b1a10"/><path d="M30 -12 Q36 -2 30 4 Q28 -6 22 -16 Z" fill="#2b1a10"/>',
    '',
    '',
    "Hi! I'm the simple one. Small, round and always watching your table.",
  ],
  c: [
    'Young croupier',
    200,
    'unit',
    0,
    'Pass Stiff hands',
    'top',
    '#1f7a48',
    '#e0b02c',
    '#1f6b43',
    '#a8501d',
    3,
    '',
    '<path d="M-31 -14 Q-36 0 -30 8 Q-33 -2 -26 -4 Q-28 -10 -20 -18 Z" fill="#c4622a"/><path d="M31 -14 Q36 0 30 8 Q33 -2 26 -4 Q28 -10 20 -18 Z" fill="#c4622a"/>',
    '',
    '<g fill="#d08a5c"><circle cx="-19" cy="15" r="1.2"/><circle cx="-23" cy="12" r="1"/><circle cx="-16" cy="12" r="1"/>' +
      '<circle cx="19" cy="15" r="1.2"/><circle cx="23" cy="12" r="1"/><circle cx="16" cy="12" r="1"/></g>',
    'Just started on the floor myself. We learnt the stiff hands together.',
  ],
  h: [
    'Lounge crooner',
    400,
    'streak',
    3,
    '3-day streak',
    'fedora',
    '#222',
    '#111',
    '#efe8d8',
    '#2b1a10',
    3,
    'low',
    fmSide('#2b1a10', 12),
    '',
    '<path d="M-10 21 Q-5 18 0 20 Q5 18 10 21" stroke="#2b1a10" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="-24" cy="50" r="3" fill="#c62835"/>',
    "Three nights in a row? You've got rhythm. I'll keep the lights low.",
  ],
  f: [
    'Croupier visor',
    500,
    'unit',
    2,
    'Pass Low totals & doubles',
    'visor',
    '#1d6b40',
    '#111',
    '#5a3a1e',
    '#1a1a1a',
    3.5,
    '',
    '<path d="M-31 6 Q-34 -26 0 -24 Q34 -26 31 6 Q26 -12 0 -14 Q-26 -12 -31 6 Z" fill="#1a1a1a"/>',
    '',
    '<path d="M-40 58 L-26 46 L-17 58 Z M40 58 L26 46 L17 58 Z" fill="#f1ece0"/>',
    'Doubles and low totals, sorted. I deal it straight, no tricks.',
  ],
  i: [
    'Chip',
    600,
    'badge',
    'Payout pro',
    'Payout pro badge',
    'mini',
    '#c9a227',
    '#c9a227',
    '#1b1b20',
    '#3a2414',
    3.5,
    'chip dots nonose',
    '',
    '',
    '',
    "Ten payouts in a row! Somebody stack me, I'm worth it.",
  ],
  e: [
    'Bowler & specs',
    800,
    'unit',
    4,
    'Pass Pairs',
    'bowler',
    '#7a1f2b',
    '#2a6db0',
    '#3b2b20',
    '#5a3a22',
    3.5,
    '',
    fmSide('#6b4426', 12),
    '<path d="M-29 12 Q-28 46 0 47 Q28 46 29 12 Q22 30 12 30 Q0 26 -12 30 Q-22 30 -29 12 Z" fill="#6b4426"/>',
    '<circle cx="-14" cy="7" r="8.5" fill="none" stroke="#2b2b2b" stroke-width="2"/>' +
      '<circle cx="14" cy="7" r="8.5" fill="none" stroke="#2b2b2b" stroke-width="2"/>' +
      '<path d="M-5.5 6 Q0 3 5.5 6" stroke="#2b2b2b" stroke-width="2" fill="none"/>',
    'Pairs mastered. Let me check my notes... yes, splendid.',
  ],
  g: [
    'Security chief',
    1000,
    'streak',
    7,
    '7-day streak',
    'none',
    '#111',
    '#111',
    '#15151a',
    '#4a3426',
    4.5,
    'shades',
    '<ellipse cx="-11" cy="-12" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-25 -11 -12)"/>',
    '',
    '<circle cx="31" cy="14" r="3" fill="#2b2b2b"/><path d="M32 17 Q37 30 24 42" stroke="#d9d9d9" stroke-width="1.6" fill="none"/>' +
      '<rect x="20" y="49" width="15" height="6" rx="1.5" fill="#e8c96a"/>',
    "A whole week. I keep an eye on everyone, and you've earned a nod.",
  ],
  j: [
    'Showman',
    2000,
    'badge',
    'Chart 50%',
    'Chart 50% badge',
    'tall',
    '#6b1fa0',
    '#6b1fa0',
    '#1e1430',
    '#7a3f17',
    5,
    '',
    '<path d="M-31 -12 Q-38 18 -24 30 Q-18 26 -20 14 Q-24 0 -20 -14 Z" fill="#8a4a1d"/><path d="M31 -12 Q38 18 24 30 Q18 26 20 14 Q24 0 20 -14 Z" fill="#8a4a1d"/>',
    '',
    '<circle cx="14" cy="7" r="8" fill="#fff" fill-opacity=".15" stroke="#d4ad2c" stroke-width="2"/>' +
      '<path d="M21 11 Q28 24 22 40" stroke="#d4ad2c" stroke-width="1.2" fill="none"/>',
    "Half the chart! Roll up, roll up, here's a real player.",
  ],
  b: [
    'Old-school gent',
    3000,
    'streak',
    30,
    '30-day streak',
    'top',
    '#c9a227',
    '#d4ad2c',
    '#3a1420',
    '#8a8a8a',
    4.5,
    'low',
    fmSide('#9b9b9b', 22),
    '',
    '<path d="M0 21 Q-8 16 -16 20 Q-22 23 -24 18 Q-20 27 -10 25 Q-4 24 0 22 Q4 24 10 25 Q20 27 24 18 Q22 23 16 20 Q8 16 0 21 Z" fill="#8f8f8f"/>',
    "Thirty days. In my day we'd call that a regular. Well done.",
  ],
  l: [
    'The Legend',
    5000,
    'badge',
    'Season streak',
    'Season streak badge',
    'top',
    '#e0bf63',
    '#111',
    '#f4efe4',
    '#d9d9d9',
    5,
    'low',
    fmSide('#e6e6e6', 22),
    '',
    fmSpark(),
    "A hundred days. They'll name a table after you.",
  ],
  m: [
    'Snowman',
    0,
    'badge',
    'Merry Christmas',
    'Open the app from 1 Dec to 5 Jan',
    'snow',
    '#b31b2c',
    '#c8202f',
    '#eef4f6',
    '#23262b',
    3.5,
    'snow dots nonose',
    '',
    '',
    '<path d="M-3 11 Q-5 15 -2 18 L20 18.5 Q8 12 -3 11Z" fill="#ef7d1f"/><path d="M-2 18 L20 18.5 L-3 15.5Z" fill="#c95c0c"/>' +
      '<path d="M3 13.4v2M8 14.6v1.8" stroke="#b9540c" stroke-width="1" stroke-linecap="round"/>',
    'I only turn up at Christmas. Keep me somewhere cold.',
  ],
};

/* how the hat sits in each mood. A mood that isn't here is drawn as happy */
const FMHT: Record<string, string> = {
  happy: '',
  sad: 'rotate(-9 0 -22)',
  smug: 'rotate(9 0 -22)',
  wow: 'translate(0 -7)',
  wink: 'rotate(6 0 -22)',
  doubt: 'rotate(-5 0 -22)',
  wince: 'translate(0 3)',
  watch: '',
  proud: 'translate(0 -4)',
};

const FMBROWS: Record<string, [left: string, right: string]> = {
  happy: ['M-22 -4 Q-14 -10 -6 -4', 'M6 -4 Q14 -10 22 -4'],
  sad: ['M-22 -2 Q-14 -4 -7 -9', 'M7 -9 Q14 -4 22 -2'],
  smug: ['M-22 -3 L-7 -3', 'M7 -7 Q14 -14 22 -7'],
  wow: ['M-22 -9 Q-14 -16 -6 -9', 'M6 -9 Q14 -16 22 -9'],
  wink: ['M-22 -2 Q-14 -6 -6 -2', 'M6 -6 Q14 -12 22 -6'],
  doubt: ['M-22 -2 L-7 -1', 'M7 -12 Q14 -18 22 -10'],
  wince: ['M-22 -8 L-7 -2', 'M7 -2 L22 -8'],
  watch: ['M-22 -3 L-7 -3', 'M7 -3 L22 -3'],
  proud: ['M-22 -7 Q-14 -13 -6 -7', 'M6 -7 Q14 -13 22 -7'],
};

function fmBrows(m: string, c: string, w: number) {
  const s = `stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"`;
  const p = FMBROWS[m];
  return `<path d="${p[0]}" ${s}/><path d="${p[1]}" ${s}/>`;
}

function fmEye(x: number, y: number, rx: number, ry: number) {
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${FMIN}"/><circle cx="${x + 1.3}" cy="${y - 1.6}" r="1.2" fill="#fff"/>`;
}

function fmArc(x: number) {
  return `<path d="M${x - 6} 7 Q${x} 1 ${x + 6} 7" stroke="${FMIN}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}

function fmEyes(m: string, dots: boolean) {
  if (m === 'happy' || m === 'proud') return fmArc(-14) + fmArc(14);
  if (m === 'smug') {
    return (
      `<ellipse cx="-14" cy="7" rx="4" ry="3" fill="${FMIN}"/><ellipse cx="14" cy="7" rx="4" ry="3" fill="${FMIN}"/>` +
      `<path d="M-20 5 L-8 5 M8 5 L20 5" stroke="${FMSS}" stroke-width="3"/>`
    );
  }
  if (m === 'wink') return `<path d="M-20 7 L-8 7" stroke="${FMIN}" stroke-width="3" stroke-linecap="round"/>${fmEye(14, 7, 3.5, 4.5)}`;
  if (m === 'wince') {
    return `<path d="M-20 3 L-10 7 L-20 11 M20 3 L10 7 L20 11" stroke="${FMIN}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (m === 'watch') return fmEye(-17, 10, 3.5, 4) + fmEye(11, 10, 3.5, 4);
  if (m === 'wow' && !dots) {
    return (
      `<circle cx="-14" cy="6" r="7" fill="#fff" stroke="${FMSS}"/>` +
      `<circle cx="14" cy="6" r="7" fill="#fff" stroke="${FMSS}"/>${fmEye(-14, 6, 3.5, 3.5)}${fmEye(14, 6, 3.5, 3.5)}`
    );
  }
  if (m === 'wow') return fmEye(-14, 6, 4.5, 5.5) + fmEye(14, 6, 4.5, 5.5);
  return fmEye(-14, 7, 3.5, 4.5) + fmEye(14, 7, 3.5, 4.5);
}

function fmMouth(m: string, low: boolean) {
  const y = low ? 4 : 0;
  const st = ' stroke="#7a2a1c" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  const ck =
    '<ellipse cx="-20" cy="18" rx="6" ry="3.5" fill="#f2a09a" opacity=".7"/><ellipse cx="20" cy="18" rx="6" ry="3.5" fill="#f2a09a" opacity=".7"/>';
  if (m === 'happy') {
    return `<path d="M-13 ${22 + y} Q0 ${36 + y} 13 ${22 + y} Z" fill="#7a2a1c"/><path d="M-10 ${23 + y} L10 ${23 + y} L9 ${26 + y} L-9 ${26 + y} Z" fill="#fff"/>${ck}`;
  }
  if (m === 'sad') {
    return `<path d="M-10 ${30 + y} Q0 ${22 + y} 10 ${30 + y}"${st}<path d="M18 14 Q23 22 21 26 Q15 27 15 21 Q15 18 18 14 Z" fill="#9fd8ff"/>`;
  }
  if (m === 'smug') return `<path d="M-8 ${27 + y} Q5 ${30 + y} 14 ${21 + y}"${st}`;
  if (m === 'wow') {
    return `<ellipse cx="0" cy="${28 + y}" rx="6" ry="8" fill="#7a2a1c"/><ellipse cx="0" cy="${32 + y}" rx="4" ry="3" fill="#ef7b7b"/>`;
  }
  if (m === 'wink') return `<path d="M-11 ${24 + y} Q2 ${33 + y} 13 ${22 + y}"${st}${ck}`;
  if (m === 'doubt') return `<path d="M-9 ${27 + y} L10 ${25 + y}"${st}`;
  if (m === 'wince') {
    return (
      `<rect x="-12" y="${22 + y}" width="24" height="9" rx="3" fill="#fff" stroke="#7a2a1c" stroke-width="2.5"/>` +
      `<path d="M-4 ${22 + y} V${31 + y} M4 ${22 + y} V${31 + y} M-12 ${26.5 + y} H12" stroke="#7a2a1c" stroke-width="1.5"/>`
    );
  }
  if (m === 'watch') return `<path d="M-8 ${27 + y} Q0 ${25 + y} 8 ${27 + y}"${st}`;
  return `<path d="M-14 ${23 + y} Q0 ${33 + y} 14 ${23 + y}"${st}${ck}`;
}

function fmWatch(j: string) {
  return (
    `<path d="M-46 58 L-38 34 Q-36 28 -30 30 L-22 34 L-30 58 Z" fill="${j}"/><circle cx="-31" cy="26" r="7" fill="${FMSK}"/>` +
    '<circle cx="-30" cy="33" r="6" fill="#fff" stroke="#d4ad2c" stroke-width="2"/>' +
    '<path d="M-30 33 V29.5 M-30 33 H-27.5" stroke="#222" stroke-width="1.2" stroke-linecap="round"/>'
  );
}

function fmSpark() {
  return '<path d="M30 -44 L32 -38 L38 -36 L32 -34 L30 -28 L28 -34 L22 -36 L28 -38 Z" fill="#ffd76a"/>';
}

function fmHead(d: FloorManager, f: string) {
  if (f.includes('snow')) {
    return (
      '<circle cx="0" cy="10" r="34" fill="#f7fbfb"/><path d="M31 -4 A34 34 0 0 1 -18 39 Q22 36 31 -4Z" fill="#cfdfe2"/>' +
      '<path d="M-26 -2 Q-22 -14 -12 -18" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>'
    );
  }
  if (f.includes('chip')) return fmChip();
  if (f.includes('emoji')) {
    return (
      '<defs><radialGradient id="fmyel" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#FFEB7A"/><stop offset=".6" stop-color="#FFCB2E"/>' +
      '<stop offset="1" stop-color="#F29A0C"/></radialGradient></defs><rect x="-7" y="30" width="14" height="13" fill="#e8a417"/>' +
      '<circle cx="0" cy="10" r="34" fill="url(#fmyel)"/>'
    );
  }
  const r = f.includes('round') ? 32 : 30;
  const ry = f.includes('round') ? 32 : 33;
  return (
    `<ellipse cx="-${r}" cy="12" rx="6" ry="9" fill="${FMSK}"/><ellipse cx="${r}" cy="12" rx="6" ry="9" fill="${FMSK}"/>` +
    `<ellipse cx="-${r}" cy="12" rx="2.5" ry="5" fill="${FMSS}"/><ellipse cx="${r}" cy="12" rx="2.5" ry="5" fill="${FMSS}"/>` +
    `<rect x="-7" y="30" width="14" height="13" fill="${FMSS}"/><ellipse cx="0" cy="10" rx="${r}" ry="${ry}" fill="${FMSK}"/>${d[12]}`
  );
}

function fmBody(d: FloorManager) {
  if (d[11].includes('snow')) {
    return (
      '<path d="M-46 58 Q-46 36 -18 36 L18 36 Q46 36 46 58Z" fill="#f7fbfb"/><path d="M46 58 Q46 40 28 37 Q38 46 34 58Z" fill="#cfdfe2"/>' +
      '<path d="M-31 34 Q0 52 31 34 L33 43 Q0 61 -33 43Z" fill="#c8202f"/><path d="M-33 43 Q0 61 33 43 L33 40 Q0 57 -33 40Z" fill="#8f1520"/>' +
      '<path d="M14 46 L25 42 L29 58 H16Z" fill="#c8202f"/><path d="M15.5 52 L27 49.5" stroke="#e0bf63" stroke-width="2.2"/>' +
      '<path d="M-20 41.5 L-17 49.5 M-6 45 L-5 53" stroke="#e0bf63" stroke-width="2.2"/>'
    );
  }
  return (
    `<path d="M-42 58 Q-40 44 -17 41 L17 41 Q40 44 42 58 Z" fill="${d[8]}"/><path d="M-12 41 L0 54 L12 41 Z" fill="#fff"/>` +
    `<path d="M0 47 L-10 41 L-10 53 Z M0 47 L10 41 L10 53 Z" fill="${d[7]}"/>` +
    `<circle cx="0" cy="47" r="2.6" fill="${d[7]}" stroke="rgba(0,0,0,.25)"/>`
  );
}

/* in season the equipped manager wears its hat (seasonHat). The Shop shows everyone in their own */
function fmHat(d: FloorManager, own: boolean) {
  return (own && seasonHat(d)) || FMHAT[d[5]](d[6]);
}

/* the face in mood m: what is under it, the brows, eyes, nose and mouth, and what is over it */
function fmFeatures(d: FloorManager, m: string) {
  const f = d[11];
  const nose = `<path d="M1 9 Q5 16 0 18" stroke="${FMSS}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  return [
    fmHead(d, f),
    d[13],
    fmBrows(m, d[9], d[10]),
    fmEyes(m, f.includes('dots')),
    f.includes('nonose') ? '' : nose,
    fmMouth(m, f.includes('low')),
    d[14],
  ].join('');
}

function fmMoodOf(m: string) {
  return FMHT[m] === undefined ? 'happy' : m;
}

function fmSvg(asked: string, who: string, own: boolean) {
  const d = FMD[who] || FMD.a;
  const m = fmMoodOf(asked);
  let extra = '';
  if (m === 'smug' && d[11].includes('shades')) extra = FMSHADES;
  if (m === 'watch') extra = fmWatch(d[8]);
  if (m === 'proud') extra = fmSpark();
  return `${fmBody(d)}${fmFeatures(d, m)}${extra}<g transform="${FMHT[m]}">${fmHat(d, own)}</g>`;
}

function fmFaceOf(m: string, px?: number, who?: string) {
  const d = FMD[who || fmEq()] || FMD.a;
  const circle = '<clipPath id="gfc"><circle cx="0" cy="10" r="39"/></clipPath>';
  const face = `<g clip-path="url(#gfc)">${fmFeatures(d, fmMoodOf(m))}</g>`;
  return `<svg class="fm" viewBox="-45 -42 90 90" style="width:${px}px;height:${px}px" aria-hidden="true">${circle}${face}</svg>`;
}

function fmOf(m: string, px?: number, who?: string) {
  const tall = px || 22;
  const size = `width:${((tall * 100) / 150).toFixed(1)}px;height:${tall}px`;
  return `<svg class="fm" viewBox="-50 -92 100 150" style="${size}" aria-hidden="true">${fmSvg(m, who || fmEq(), !who)}</svg>`;
}

export function fmEq() {
  const e = parts.shop.SHOP.eq.fm || 'a';
  return fmOpen(e) ? e : 'a';
}

export function fmOpen(id: string) {
  const d = FMD[id];
  if (!d || !d[2]) return true;
  if (d[2] === 'push') return parts.shell.PSUB === true;
  if (d[2] === 'unit') return (parts.practice.PATH.done as (string | number)[]).includes(d[3]);
  if (d[2] === 'streak') return (parts.shell.DAY.best || 0) >= Number(d[3]);
  if (!app.BGOT) {
    app.BGOT = ls('ct_bdg') || [];
  }
  return app.BGOT.includes(d[3]);
}

export function fmCheck() {
  if (
    app.FMPOP ||
    parts.shell.WEL ||
    parts.shell.DAY.wu !== parts.practice.today() ||
    parts.shell.WARM ||
    parts.practice.UNIT ||
    parts.practice.PLACE ||
    !$('xmod').hidden
  ) {
    return;
  }
  const seen: string[] = ls('ct_fmu') || [];
  const id = Object.keys(FMD).find(k => k !== 'a' && fmOpen(k) && !seen.includes(k));
  if (!id) {
    parts.shop.shCheck();
    return;
  }
  seen.push(id);
  ls('ct_fmu', seen);
  app.FMPOP = true;
  const d = FMD[id];
  haptic('win');
  sfx('win');
  xmod(parts.shop.newFace, { id, name: d[0], says: d[15] });
}

/* what this area listens for, once the page is there */
export function init() {
  parts.shop.SHOPI.fm = {
    n: 'Floor manager',
    it: Object.keys(FMD).map(k => [k, FMD[k][0], FMD[k][1], '#1f5e3b']),
  };
}

/* career mode's bosses. They are drawn like any floor manager, from their own row (d), some with something behind them (back) and another skin (skin).
   Until one is won and joins, his row is only in FMD while he is drawn, so nothing else can find him */
export interface Boss {
  d: FloorManager;
  back?: string;
  skin?: [string, string];
}
let BOSSES: Record<string, Boss> | null = null;

export function fmBosses(B: Record<string, Boss>) {
  BOSSES = B;
}

type Draw = (m: string, px?: number, who?: string) => string;

/* mark: the words in the drawing that what is behind a boss goes after */
function fmDraw(draw: Draw, mark: string, m: string, px?: number, asked?: string) {
  if (!BOSSES) return draw(m, px, asked);
  const who = asked || fmEq();
  const b = BOSSES[who];
  if (!b) return draw(m, px, who);
  const had = FMD[who];
  FMD[who] = b.d;
  let s = draw(m, px, who);
  if (!had) delete FMD[who];
  if (b.skin) {
    s = s.replaceAll(FMSK, b.skin[0]).replaceAll(FMSS, b.skin[1]);
  }
  const i = s.indexOf(mark) + mark.length;
  return s.slice(0, i) + (b.back || '') + s.slice(i);
}

/* only the face, or the whole of him down to the waist. m: his mood. px: how tall. who: a manager's id, or the equipped one */
export function fmFace(m: string, px?: number, who?: string) {
  return fmDraw(fmFaceOf, 'url(#gfc)">', m, px, who);
}

export function fm(m: string, px?: number, who?: string) {
  return fmDraw(fmOf, 'aria-hidden="true">', m, px, who);
}
