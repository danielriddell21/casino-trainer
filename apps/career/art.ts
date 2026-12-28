/* The drawings: bosses, keepsakes, seals, felts and the seven city views. They are strings of SVG, so a component shows one with {@html} */
import { type Boss, FMHAT, fmSide } from '@casino/state';
import { INI, V, WAX } from './venues.ts';

/* ---- boss faces: own look, never in the shop ---- */
const eyeL = '<circle cx="-14" cy="7" r="9" ';
const eyeR = '<circle cx="14" cy="7" r="9" ';
Object.assign(FMHAT, {
  cb1: () =>
    '<path d="M-25 -20V-42Q0 -48 25 -42V-20Z" fill="#f3dfa6"/><path d="M-25 -34Q0 -40 25 -34V-24Q0 -30 -25 -24Z" fill="#e2447c"/>' +
    '<path d="M-43 -17Q0 -33 43 -17Q0 -7 -43 -17Z" fill="#e6cc85"/>' +
    '<path d="M-43 -17Q0 -33 43 -17" stroke="#c7a95e" stroke-width="1.5" fill="none"/>',
  cb2: () =>
    '<path d="M-33 -12Q-36 -40 -2 -42Q34 -42 34 -14Q0 -24 -33 -12Z" fill="#6d6258"/>' +
    '<path d="M-30 -26Q0 -40 32 -24M-14 -40L-18 -19M14 -41L18 -18" stroke="#51483f" stroke-width="1.6" fill="none"/>' +
    '<path d="M-35 -11Q-4 -26 26 -16Q6 -8 -35 -11Z" fill="#463e37"/><circle cx="0" cy="-41" r="3" fill="#463e37"/>',
  cb3: () =>
    '<ellipse cx="2" cy="-29" rx="35" ry="14" fill="#23406b"/>' +
    '<path d="M-30 -34Q2 -22 34 -34M-20 -40L-16 -17M4 -43V-15M24 -40L22 -17" stroke="#d8b84a" stroke-width="1.6" fill="none" opacity=".8"/>' +
    '<path d="M-29 -20Q0 -30 31 -20" stroke="#a5232f" stroke-width="6" fill="none"/><circle cx="2" cy="-44" r="6" fill="#a5232f"/>',
  cb4: () =>
    '<path d="M-31 -4Q-36 -44 -4 -46Q36 -46 32 -4Q28 -20 16 -24Q-8 -16 -22 -22Q-29 -16 -31 -4Z" fill="#dfe2e6"/>' +
    '<path d="M-22 -30Q4 -44 26 -26M-16 -24Q6 -36 26 -18" stroke="#b9bec5" stroke-width="2" fill="none"/>',
  cb5: () =>
    '<path d="M-31 0Q-36 -36 0 -37Q36 -36 31 0Q27 -14 0 -21Q-27 -14 -31 0Z" fill="#15151b"/>' +
    '<path d="M-16 -31Q4 -36 20 -27" stroke="#5d6172" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  cb6: () =>
    '<path d="M-24 -20Q-28 -58 -12 -58Q0 -48 12 -58Q28 -58 24 -20Z" fill="#fbf6ea"/><path d="M-25 -30Q0 -24 25 -30V-20H-25Z" fill="#b3182b"/>' +
    '<path d="M0 -33l2.500 5 5.500.6-4 3.800 1.200 5.400-5.200-2.800-5.200 2.800 1.200-5.400-4-3.800 5.500-.6Z" fill="#ffd34d"/>' +
    '<path d="M-49 -30Q-34 -14 0 -15Q34 -14 49 -30Q42 -6 0 -7Q-42 -6 -49 -30Z" fill="#efe6d2"/>',
});

export const BD: Record<string, Boss> = {
  kit: {
    d: [
      '',
      0,
      '',
      '',
      '',
      'cb1',
      '',
      '#d5404a',
      '#f7f0e2',
      '#5a3216',
      4.5,
      'low',
      fmSide('#6b3d1c', 10),
      '',
      '<path d="M-34 57L-31 46M-24 58L-22 43M24 58L22 43M34 57L31 46" stroke="#d5404a" stroke-width="4"/>' +
      '<path d="M0 21Q-7 16 -14 20Q-20 24 -26 17Q-25 29 -13 27Q-5 26 0 23Q5 26 13 27Q25 29 26 17Q20 24 14 20Q7 16 0 21Z" fill="#5a3216"/>',
      '',
    ],
  },
  sonny: {
    d: [
      '',
      0,
      '',
      '',
      '',
      'cb2',
      '',
      '#c98a2b',
      '#39445c',
      '#1d1410',
      4.5,
      'low',
      fmSide('#1d1410', 18),
      '<path d="M-29 14Q-27 46 0 46Q27 46 29 14Q22 25 10 21Q0 17 -10 21Q-22 25 -29 14Z" fill="#1d1410" opacity=".34"/>',
      '<path d="M-12 42L0 58L12 42" fill="none" stroke="#e0bf63" stroke-width="2.500"/><circle cx="0" cy="57" r="3" fill="#e0bf63"/>',
      '',
    ],
    skin: ['#A9714B', '#8a5636'],
  },
  munro: {
    d: [
      '',
      0,
      '',
      '',
      '',
      'cb3',
      '',
      '#2c6a4a',
      '#5c5148',
      '#7a3a1a',
      3,
      '',
      '',
      '',
      `${eyeL}fill="#fff" fill-opacity=".22" stroke="#7a2331" stroke-width="2.500"/>${eyeR}fill="#fff" fill-opacity=".22" stroke="#7a2331" stroke-width="2.500"/>` +
      '<path d="M-5 6Q0 3 5 6" stroke="#7a2331" stroke-width="2.500" fill="none"/><circle cx="-31" cy="22" r="2.500" fill="#e0bf63"/>' +
      '<circle cx="31" cy="22" r="2.500" fill="#e0bf63"/>',
      '',
    ],
    back: '<path d="M-30 -18Q-46 12 -36 40Q-22 48 -14 38L14 38Q22 48 36 40Q46 12 30 -18Z" fill="#b4582a"/>',
  },
  ashby: {
    d: [
      '',
      0,
      '',
      '',
      '',
      'cb4',
      '',
      '#4b2a7a',
      '#22262e',
      '#b4b9c0',
      5,
      '',
      '<path d="M-31 -6Q-37 22 -24 34Q-20 22 -24 2ZM31 -6Q37 22 24 34Q20 22 24 2Z" fill="#dfe2e6"/>',
      '',
      '<path d="M-13 41Q0 50 13 41L8 58H-8Z" fill="#5b3694"/><path d="M-5 48L5 56M5 47L-5 57" stroke="#8d68c4" stroke-width="1.500"/>' +
      '<circle cx="0" cy="48" r="2.800" fill="#e0bf63"/><circle cx="-28" cy="51" r="4" fill="#c8202f"/>',
      '',
    ],
  },
  comte: {
    d: [
      '',
      0,
      '',
      '',
      '',
      'cb5',
      '',
      '#0f0f14',
      '#6b1230',
      '#15151b',
      2.5,
      'low',
      '',
      '<path d="M-29 1Q-14 -7 0 1Q14 -7 29 1Q31 15 17 18Q6 18 0 9Q-6 18 -17 18Q-31 15 -29 1Z" fill="#e0bf63"/>' +
      '<path d="M-29 1Q-14 -7 0 1Q14 -7 29 1" stroke="#fff2c0" stroke-width="1.500" fill="none"/>' +
      '<ellipse cx="-14" cy="7" rx="8" ry="6.500" fill="#f6dfcb"/><ellipse cx="14" cy="7" rx="8" ry="6.500" fill="#f6dfcb"/>',
      '<path d="M-1 22Q-10 18 -17 24Q-20 20 -19 16M1 22Q10 18 17 24Q20 20 19 16" stroke="#15151b" stroke-width="2.600" fill="none" stroke-linecap="round"/>' +
      '<path d="M-4 37Q0 34 4 37L0 48Z" fill="#15151b"/>',
      '',
    ],
  },
  ruby: {
    d: [
      '',
      0,
      '',
      '',
      '',
      'cb6',
      '',
      '#b3182b',
      '#1b1b24',
      '#8e2a14',
      3.5,
      '',
      '',
      '',
      '<path d="M-31 25l2 4 4.500.4-3.400 3 1 4.400-4.100-2.300-4 2.300 1-4.400-3.400-3 4.500-.4ZM31 25l2 4 4.500.4-3.400 3 1 4.400-4.100-2.300-4 2.300 1-4.400-3.400-3 4.500-.4Z" fill="#ffd34d"/>' +
      '<circle cx="17" cy="21" r="1.600" fill="#5a2a1a"/>' +
      '<path d="M-40 55L-14 43M40 55L14 43" stroke="#ffd34d" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round"/>',
      '',
    ],
    back: '<path d="M-24 -24Q-54 -8 -46 18Q-54 36 -38 46Q-26 54 -14 40H14Q26 54 38 46Q54 36 46 18Q54 -8 24 -24Z" fill="#c23a1c"/>' +
      '<path d="M-40 4Q-46 22 -38 36M40 4Q46 22 38 36" stroke="#e8683c" stroke-width="3" fill="none" stroke-linecap="round"/>',
    skin: ['#F0C3A2', '#d79a78'],
  },
};

export const LINES2: Record<string, string[]> = {
  kit: ['Sweet! Told you it was a good spot.', 'Never mind, sugar. Next hand.', 'Kit here! Free candyfloss, honest dealing.'],
  sonny: ["Now that's a groove.", 'Easy. Every set has a slow number.', "I'll look after your table. Got a good feeling about you."],
  munro: ['As the numbers predicted.', 'Variance. Perfectly healthy.', "I'll observe, and I will be taking notes."],
  ashby: ['Oh, well played.', "Chin up. One doesn't sulk.", "A pleasure to serve, now that you've cleaned me out."],
  comte: ['Magnifique!', 'Bof. It is only one hand.', 'I never show my face. For you, I show up.'],
  ruby: ['Yee-haw, look at you!', 'Shake it off, partner.', "You beat me fair. I'll ride along with you."],
};

/* ---- keepsakes ---- */
export const KEEP = [
  [
    'Stick of rock',
    '<g transform="rotate(38 32 32)"><rect x="25" y="4" width="14" height="50" rx="3" fill="#ff8fb8"/>' +
    '<path d="M25 14l14-7v7l-14 7ZM25 28l14-7v7l-14 7ZM25 42l14-7v7l-14 7Z" fill="#fff"/><ellipse cx="32" cy="54" rx="7" ry="4" fill="#fff"/>' +
    '<ellipse cx="32" cy="54" rx="4" ry="2" fill="#d5404a"/></g>',
  ],
  [
    'Stage microphone',
    '<rect x="22" y="6" width="20" height="30" rx="10" fill="#d9dde6"/>' +
    '<path d="M22 16H42M22 22H42M22 28H42M32 6V36" stroke="#7b8496" stroke-width="2"/>' +
    '<path d="M17 24q0 18 15 18t15-18M32 42V55M20 57H44" fill="none" stroke="#e0bf63" stroke-width="4" stroke-linecap="round"/>',
  ],
  [
    'Thistle brooch',
    '<circle cx="32" cy="32" r="25" fill="none" stroke="#cfd6dd" stroke-width="5"/>' +
    '<path d="M6 46L58 18" stroke="#eef1f4" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M22 27L18 10L27 19L32 7L37 19L46 10L42 27Z" fill="#a77be0"/><path d="M20 34q0-9 12-9t12 9-12 11-12-11Z" fill="#5f9f72"/>' +
    '<path d="M32 45V54" stroke="#5f9f72" stroke-width="4" stroke-linecap="round"/>',
  ],
  [
    'Pocket watch',
    '<path d="M32 12V6M27 5h10" stroke="#e0bf63" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="36" r="23" fill="#c99a35"/>' +
    '<circle cx="32" cy="36" r="18" fill="#fffaf0"/><path d="M32 22v3M32 47v3M18 36h3M43 36h3" stroke="#5d4a20" stroke-width="2.500"/>' +
    '<path d="M32 36V26M32 36L40 40" stroke="#1b1b20" stroke-width="3" stroke-linecap="round"/>',
  ],
  [
    'Golden mask',
    '<path d="M4 20Q18 12 32 22Q46 12 60 20Q63 44 46 48Q37 48 32 38Q27 48 18 48Q1 44 4 20Z" fill="#e0bf63"/>' +
    '<path d="M4 20Q18 12 32 22Q46 12 60 20" fill="none" stroke="#fff2c0" stroke-width="2.500"/>' +
    '<path d="M12 32q8-8 15 1q-7 7-15-1ZM52 32q-8-8-15 1q7 7 15-1Z" fill="#241014"/><path d="M32 6l4 6-4 6-4-6Z" fill="#c8202f"/>',
  ],
  [
    'Star badge',
    '<path d="M32 4L39.500 21L58 22L44 34.500L49 53L32 43L15 53L20 34.500L6 22L24.500 21Z" fill="#e0bf63" stroke="#a87718" stroke-width="2.500" stroke-linejoin="round"/>' +
    '<g fill="#fff2c0"><circle cx="32" cy="5" r="3.500"/><circle cx="58" cy="22" r="3.500"/><circle cx="49" cy="53" r="3.500"/>' +
    '<circle cx="15" cy="53" r="3.500"/><circle cx="6" cy="22" r="3.500"/></g><circle cx="32" cy="30" r="8" fill="#b3182b"/>',
  ],
  [
    'Golden dice',
    '<g stroke="#8a5f14" stroke-width="2"><rect x="6" y="24" width="30" height="30" rx="6" fill="#e0bf63" transform="rotate(-12 21 39)"/>' +
    '<rect x="30" y="10" width="28" height="28" rx="6" fill="#f3dc8f" transform="rotate(14 44 24)"/></g><g fill="#2a1f05">' +
    '<circle cx="14" cy="33" r="3"/><circle cx="21" cy="39" r="3"/><circle cx="28" cy="45" r="3"/><circle cx="39" cy="17" r="2.800"/>' +
    '<circle cx="50" cy="20" r="2.800"/><circle cx="37" cy="28" r="2.800"/><circle cx="48" cy="31" r="2.800"/></g>',
  ],
  [
    'Keys to the floor',
    '<circle cx="32" cy="16" r="11" fill="none" stroke="#cfd6dd" stroke-width="4"/>' +
    '<g stroke="#e0bf63" stroke-width="5" fill="none" stroke-linecap="round"><path d="M27 27L15 55M15 55l6 2M19 46l6 2"/></g>' +
    '<g stroke="#b98a2c" stroke-width="5" fill="none" stroke-linecap="round"><path d="M37 27L47 56M47 56l-6 2M44 47l-6 2"/></g>',
  ],
  [
    'Not a scratch',
    '<path d="M23 18v-5q0-4 4-4h10q4 0 4 4v5" fill="none" stroke="#cfd6dd" stroke-width="4"/>' +
    '<rect x="5" y="17" width="54" height="38" rx="7" fill="#f4f6f8" stroke="#aeb8c2" stroke-width="2"/>' +
    '<path d="M5 30H59" stroke="#cfd6dd" stroke-width="2"/><path d="M27.500 24h9v8h8v9h-8v8h-9v-8h-8v-9h8Z" fill="#2f8f60"/>' +
    '<path d="M46 45l4 4 7-9" fill="none" stroke="#e0bf63" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  ],
  [
    'Same crew',
    '<rect x="4" y="8" width="56" height="48" rx="4" fill="#c99a35"/><rect x="10" y="14" width="44" height="36" fill="#f3e6c4"/><g fill="#5b4a2c">' +
    '<circle cx="19" cy="34" r="5.500"/><circle cx="45" cy="34" r="5.500"/><path d="M10 50q0-9 9-9t9 9ZM36 50q0-9 9-9t9 9Z"/>' +
    '<path d="M13 30h12v-2h-2.500v-4h-7v4H13ZM39 30h12v-2h-2.500v-4h-7v4H39Z"/></g><g fill="#1b1b20"><circle cx="32" cy="31" r="7"/>' +
    '<path d="M20 50q0-12 12-12t12 12Z"/><path d="M23 26h18v-2.500h-4V16h-10v7.500h-4Z"/></g>' +
    '<path d="M27 22.500h10" stroke="#c8202f" stroke-width="2.500"/>',
  ],
  [
    'Gambler Mastermind',
    '<path d="M16 60h32v-6H16Z" fill="#5a3418"/><path d="M20 54h24l-3-6H23Z" fill="#8a5a2c"/>' +
    '<g stroke="#8a5f14" stroke-width="1.500" stroke-linejoin="round"><path d="M20 25h24v11q0 12-12 12T20 36Z" fill="#e0bf63"/>' +
    '<path d="M20 4h24l-2 17H22Z" fill="#f3dc8f"/><path d="M10 21h44v5H10Z" fill="#e0bf63"/></g>' +
    '<path d="M21.500 16.500h21l-.6 4.500H22Z" fill="#c8202f"/><path d="M18 29h28v3q0 6-6 6t-7-6h-2q-1 6-7 6t-6-6Z" fill="#16161c"/>' +
    '<path d="M22 31l3 4M36 31l3 4" stroke="#fff" stroke-opacity=".7" stroke-width="1.500" stroke-linecap="round"/>' +
    '<path d="M28 43q5 2.500 9-1.500" fill="none" stroke="#6b4a10" stroke-width="2" stroke-linecap="round"/>',
  ],
];
export const kp = (i: number, s: number) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true">${KEEP[i][1]}</svg>`;

const sv = (w: number, h: number, s: string) => {
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${s}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(drawing)}")`;
};
/* felts: woven or printed in one or two quiet inks, over whatever felt colour is on */
const PLAID = '#0000 9.500px 22px,#08183030 22px 46px,#0000 46px 58px,#ffffff30 58px 59px,#0000 59px 68px';
const RINGS =
  '#0000 0 52px,#ffd34d26 56.4px,#ffd34db0 57.2px 58.8px,#ffd34d26 59.6px,#0000 64px 68px,#4fdcff26 72.4px,#4fdcffb0 73.2px 74.8px,' +
  '#4fdcff26 75.6px,#0000 80px 84px,#ff5fb026 88.4px,#ff5fb0b0 89.2px 90.8px,#ff5fb026 91.6px,#0000 96px';
export const FDB = [
  'repeating-linear-gradient(118deg,#ff9cc030 0 20px,#0000 20px 34px,#ffffff38 34px 36px,#0000 36px 41px,#ffffff38 41px 43px,#0000 43px 57px)',
  'conic-gradient(from 143deg at 12% -6%,#0000 0 6deg,#ffffff24 10deg 21deg,#0000 25deg) no-repeat,' +
    'conic-gradient(from 192deg at 88% -6%,#0000 0 0deg,#ffffff24 4deg 15deg,#0000 19deg) no-repeat,' +
    'conic-gradient(from 166deg at 50% -8%,#0000 0 4deg,#ffe9a81c 8deg 20deg,#0000 24deg) no-repeat,' +
    'radial-gradient(60% 24% at 50% 88%,#ffe9a826,#0000) no-repeat,' +
    'linear-gradient(#0000,#0004)',
  `repeating-linear-gradient(90deg,#0000 0 8px,#e0bf6350 8px 9.500px,${PLAID}),` +
    `repeating-linear-gradient(0deg,#0000 0 8px,#e0bf6350 8px 9.500px,${PLAID}),` +
    'repeating-linear-gradient(45deg,#ffffff08 0 1px,#0000 1px 3px)',
  `${sv(
    44,
    44,
    '<path d="M0 0L22 22L0 44M44 0L22 22L44 44" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="2.500"/>' +
      '<path d="M1.500 0L23.500 22L1.500 44M45.500 0L23.500 22L45.500 44" fill="none" stroke="#fff" stroke-opacity=".1"/>' +
      '<circle cx="22" cy="22" r="2.200" fill="#e0bf63" fill-opacity=".75"/><g fill="#e0bf63" fill-opacity=".75"><circle r="2.200"/>' +
      '<circle cx="44" r="2.200"/><circle cy="44" r="2.200"/><circle cx="44" cy="44" r="2.200"/></g>',
  )} 50% 50%`,
  `${sv(
    56,
    28,
    '<defs><clipPath id="c"><rect width="56" height="28"/></clipPath></defs>' +
      '<g clip-path="url(#c)" fill="none" stroke="#e0bf63" stroke-opacity=".34" stroke-width="1.200">' +
      '<path d="M0 28A28 28 0 0 1 56 28M7 28A21 21 0 0 1 49 28M14 28A14 14 0 0 1 42 28M21 28A7 7 0 0 1 35 28"/></g>',
  )} 50% 0`,
  'repeating-conic-gradient(from -90deg at 50% 104%,#ffffff14 0 6deg,#0000 6deg 12deg) no-repeat,' +
    'radial-gradient(80% 50% at 50% 104%,#ff9a3d66,#ff9a3d00) no-repeat,' +
    'radial-gradient(circle at 50% 104%,#ffd98a40 0 17%,#0000 17.300%) no-repeat',
  `${sv(
    120,
    120,
    '<g fill="#fff"><circle cx="14" cy="20" r="1" opacity=".5"/><circle cx="62" cy="9" r=".8" opacity=".4"/>' +
      '<circle cx="98" cy="40" r="1.200" opacity=".55"/><circle cx="36" cy="66" r=".8" opacity=".4"/><circle cx="80" cy="92" r="1" opacity=".5"/>' +
      '<circle cx="12" cy="104" r=".9" opacity=".4"/></g>',
  )},` +
    `radial-gradient(circle at 0 0,${RINGS}) no-repeat,` +
    `radial-gradient(circle at 100% 0,${RINGS}) no-repeat,` +
    `radial-gradient(circle at 0 100%,${RINGS}) no-repeat,` +
    `radial-gradient(circle at 100% 100%,${RINGS}) no-repeat,linear-gradient(#0a062e55,#0a062e10)`,
  'repeating-linear-gradient(90deg,#0000 0 13px,#e0bf634d 13px 14px) 50% 0,linear-gradient(90deg,#0004,#0000 22%,#0000 78%,#0004)',
];

/* a lit window above another, and a doorway with a round top */
const litPair = (x: number) =>
  `<rect x="${x}" y="44" width="14" height="18" fill="#ffd97a"/><rect x="${x}" y="78" width="14" height="28" fill="#ffd97a"/>`;
const archway = (x: number) => `<path d="M${x} 106V86Q${x + 7} 76 ${x + 14} 86V106Z" fill="#7a4a3a"/>`;

/* what a celebration looks like in the list of prizes: fireworks, gold sparks or golden rain */
const SPARKS = [
  () =>
    Array.from(
      { length: 12 },
      (_, i) =>
        `<path d="M32 28V6" transform="rotate(${i * 30} 32 28)" stroke="#7ab0ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="9 4"/>`,
    ),
  () => Array.from({ length: 16 }, (_, i) => `<circle cx="${6 + ((i * 23) % 54)}" cy="${5 + ((i * 17) % 46)}" r="${2 + (i % 3)}" fill="#ffd76a"/>`),
  () =>
    ['8 6', '22 2', '36 8', '52 4', '14 20', '30 20', '46 20', '8 34', '24 36', '40 34', '56 36'].map(
      at => `<path d="M${at}v9" stroke="#ffd76a" stroke-width="3.500" stroke-linecap="round"/>`,
    ),
];
export const spk = (k: number) => `<svg width="56" height="46" viewBox="0 0 64 56">${SPARKS[k]().join('')}</svg>`;

export const seal = (i: number, s?: number, c = '') => {
  const w = WAX[i];
  const d = `color-mix(in srgb,${w} 62%,#000)`;
  const l = `color-mix(in srgb,${w} 62%,#fff)`;
  const edge = `color-mix(in srgb,${w} 84%,#000)`;
  const size = s ? `width="${s}" height="${s}"` : '';
  return (
    `<svg class="${c || 'wx'}" ${size} viewBox="0 0 100 100" aria-hidden="true">` +
    `<path d="M50 3C60 1 66 8 75 10C86 13 88 22 92 31C98 41 95 48 96 57C96 69 88 74 82 82C74 92 64 91 54 96` +
    `C43 99 36 92 27 90C16 87 13 78 8 69C2 60 5 51 4 42C4 30 12 26 18 18C26 8 38 8 50 3Z" fill="${edge}"/>` +
    `<path d="M50 9C60 7 66 14 73 16C82 19 83 27 87 34C91 42 89 49 90 56C89 66 82 70 77 77C70 85 62 84 54 89" fill="none" stroke="${l}" stroke-width="3" stroke-linecap="round" opacity=".75"/>` +
    `<circle cx="50" cy="50" r="31" fill="${w}" stroke="${d}" stroke-width="3"/>` +
    `<text x="49" y="66" text-anchor="middle" font-family="Pinyon Script,cursive" font-size="50" fill="${d}" stroke="${d}" stroke-width="1.500">${INI[i]}</text>` +
    `<text x="48" y="64.500" text-anchor="middle" font-family="Pinyon Script,cursive" font-size="50" fill="${l}">${INI[i]}</text></svg>`
  );
};

export const CB = [
  'background:repeating-linear-gradient(115deg,#fff4f8 0 6px,#ee6c9d 6px 12px)',
  'background:linear-gradient(#0000 0 80%,#e8d9c4 80%) 0 0/100% 8px,linear-gradient(90deg,#a24a32 0 88%,#e8d9c4 88%) 0 0/14px 100%',
  'background:repeating-linear-gradient(0deg,#d8b84a99 0 1.500px,#0000 1.500px 9px,#0b1c3899 9px 15px),' +
    'repeating-linear-gradient(90deg,#d8b84a99 0 1.500px,#0000 1.500px 9px,#0b1c3899 9px 15px),#2c6a4a',
  'background:radial-gradient(circle,#e0bf63 0 1.800px,#0000 2.300px) 0 0/9px 9px,#4a1530',
  'background:repeating-conic-gradient(from 45deg,#f5efe2 0 25%,#2a55b0 0 50%) 0 0/14px 14px',
  'background:repeating-conic-gradient(#1b1b24 0 15deg,#e0bf63 15deg 30deg)',
  'background:radial-gradient(circle at 50% 50%,#ffd34d 0 3px,#0000 4px),' +
    'repeating-radial-gradient(circle at 50% 50%,#2b1b5e 0 5px,#ff4fa3 5px 6.500px,#2b1b5e 6.500px 11px,#35d6ff 11px 12.500px)',
  'background:repeating-linear-gradient(45deg,#0e0e12 0 5px,#c8202f 5px 7px)',
].map(x => `${x}!important`);

export const CHP = (i: number) => {
  const [c, e, t] = [
    ['#e2447c', '#fff4f8', '#fff'],
    ['#27407e', '#e8c078', '#fff'],
    ['#2c6a4a', '#d8b84a', '#fff'],
    ['#4b2a7a', '#e0bf63', '#fff'],
    ['#f5efe2', '#2a55b0', '#1a2a5a'],
    ['#16161c', '#ffd34d', '#ffd34d'],
    ['#2b1b5e', '#35d6ff', '#fff'],
    ['#a81b29', '#f3d77a', '#fff'],
  ][i];
  return `background:${c}!important;border-color:${e}!important;color:${t}!important`;
};
export const PLANE =
  '<svg viewBox="-24 -24 48 48" width="100%" height="100%" aria-hidden="true">' +
  '<path d="M22 0C22-3 17-4 12-4H5L-6-20H-11L-5-4H-14L-19-10H-22L-19 0L-22 10H-19L-14 4H-5L-11 20H-6L5 4H12C17 4 22 3 22 0Z" fill="#fffdf6" stroke="#2a1f05" stroke-width="1.5"/>' +
  '</svg>';
export const LOCK =
  '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">' +
  '<rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
export const TICK =
  '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M5 13l5 5 9-12"/></svg>';
export const RULE =
  '<svg class="rule" viewBox="0 0 120 11" aria-hidden="true"><path d="M0 5.500H48M72 5.500H120" stroke="#b88f35"/>' +
  '<path d="M60 0l5 5.500-5 5.500-5-5.500Z" fill="#8c2230"/></svg>';

/* the pattern woven into a casino's felt */
export function pat(i: number) {
  const p = [
    ['<path d="M0 12q10-10 20 0t20 0" fill="none" stroke="#fff" stroke-width="2"/>', 40, 24],
    ['<path d="M0 0H40M0 12H40M0 24H40M10 0V12M30 12V24" stroke="#fff" stroke-width="1.5"/>', 40, 24],
    ['<path d="M0 0H12V60H0ZM0 0H60V12H0Z" fill="#fff" opacity=".5"/><path d="M36 0V60M0 36H60" stroke="#ffd36b" stroke-width="2"/>', 60, 60],
    ['<path d="M0 0L10 10L0 20M10 0L20 10L10 20" fill="none" stroke="#fff" stroke-width="1.6"/>', 20, 20],
    ['<path d="M20 0L40 20L20 40L0 20Z" fill="none" stroke="#ffd36b" stroke-width="1.6"/><circle cx="20" cy="20" r="3" fill="#ffd36b"/>', 40, 40],
    ['<path d="M30 8l5 15 16 0-13 10 5 15-13-9-13 9 5-15-13-10 16 0Z" fill="none" stroke="#ffd36b" stroke-width="2"/>', 60, 60],
    ['<path d="M25 6L29 20L44 25L29 30L25 44L21 30L6 25L21 20Z" fill="#ffd36b"/>', 70, 70],
  ][i];
  return (
    `<svg class="pat" aria-hidden="true"><defs><pattern id="pt" width="${p[1]}" height="${p[2]}" patternUnits="userSpaceOnUse">${p[0]}</pattern>` +
    '</defs><rect width="100%" height="100%" fill="url(#pt)" opacity=".1"/></svg>'
  );
}

/* the view of each city */
export function art(i: number) {
  /* c by r lit windows, a few of them dark */
  const win = (x: number, y: number, c: number, r: number, dx: number, dy: number) => {
    let s = '';
    for (let a = 0; a < c; a++) {
      for (let b = 0; b < r; b++) if ((a * 3 + b * 5 + i) % 4) s += `<rect x="${x + a * dx}" y="${y + b * dy}" width="4" height="6" fill="#ffd97a"/>`;
    }
    return s;
  };
  const a = [
    [
      '#f29b6b',
      '#ffd9a0',
      '<circle cx="292" cy="62" r="22" fill="#fff3cf"/><path d="M0 98H360V140H0Z" fill="#1f7f8c"/>' +
      '<path d="M0 108q15-7 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0" fill="none" stroke="#7fd0d0" stroke-width="2"/>' +
      '<path d="M62 98L75 24L79 8L83 24L96 98H88L79 60L70 98Z" fill="#7a2331"/>' +
      '<path d="M71 40H87M68 58H90M65 78H93" stroke="#7a2331" stroke-width="3"/><path d="M44 86H114V100H44Z" fill="#a83a44"/>' +
      '<path d="M120 90H350V98H120Z" fill="#5d3326"/>' +
      '<path d="M135 98V130M175 98V130M215 98V130M255 98V130M295 98V130M335 98V130" stroke="#5d3326" stroke-width="5"/>' +
      '<g fill="none" stroke="#fff6e0" stroke-width="2.5"><circle cx="196" cy="54" r="34"/>' +
      '<path d="M162 54H230M196 20V88M172 30L220 78M220 30L172 78"/></g><path d="M196 54L182 91H210Z" fill="#fff6e0"/>' +
      '<path d="M250 90V68Q274 44 298 68V90Z" fill="#f6efe0"/><path d="M250 68Q274 44 298 68Z" fill="#d5404a"/>',
    ],
    [
      '#56707e',
      '#d49a78',
      '<path d="M0 78H46V50H70V78H120V60H150V140H0Z" fill="#6d5a5c"/>' +
      `<path d="M212 16H238V140H212ZM242 34H262V140H242Z" fill="#3f4a57"/>${win(216, 24, 3, 13, 8, 8)}<path d="M20 140V76H190V140Z" fill="#8d3f2e"/>` +
      '<path d="M20 76L48 62V76L76 62V76L104 62V76L132 62V76L160 62V76L190 62V76Z" fill="#6f2d22"/>' +
      '<path d="M150 76L154 12H168L172 76Z" fill="#a34a35"/>' +
      `<path d="M153 20H169" stroke="#f0d9b5" stroke-width="3"/>${win(32, 88, 18, 2, 8.6, 16)}<path d="M262 140V84H346V140Z" fill="#7a3528"/>` +
      `${win(272, 94, 8, 2, 9, 14)}<path d="M0 126H360V140H0Z" fill="#26333b"/>` +
      '<path d="M186 126Q226 88 266 126" fill="none" stroke="#1d2529" stroke-width="7"/>',
    ],
    [
      '#3a5c92',
      '#e9b9a8',
      '<path d="M0 104Q60 70 120 92T260 84T360 98V140H0Z" fill="#7a7fa0"/><path d="M96 140L124 78L150 70H262L290 92L312 140Z" fill="#3e4650"/>' +
      '<path d="M96 140L124 78L150 70L146 100L128 140Z" fill="#555f6b"/>' +
      '<path d="M146 72V48H152V44H158V48H164V44H170V48H176V36H182V32H188V36H194V32H200V48H222V40H228V36H234V40H240V52H262V72Z" fill="#8d8478"/>' +
      `<path d="M200 72V48H222V40H240V52H262V72Z" fill="#756c62"/>${win(154, 54, 5, 1, 9, 8)}` +
      '<path d="M191 32V12M191 13L208 18L191 23Z" stroke="#2a3340" stroke-width="2" fill="#2f6fc0"/>' +
      '<path d="M0 140V118H90L110 140ZM300 140L316 114H360V140Z" fill="#26313a"/>',
    ],
    [
      '#142238',
      '#40507a',
      '<circle cx="66" cy="34" r="13" fill="#f4ecd0"/><path d="M0 140V62H92V140Z" fill="#26324a"/>' +
      '<path d="M286 140V24L296 6L306 24V140Z" fill="#8a7347"/><circle cx="296" cy="40" r="8" fill="#fff3cf"/>' +
      '<path d="M296 40V34M296 40H300" stroke="#222" stroke-width="1.6"/>' +
      `<path d="M306 140V72H360V140Z" fill="#6d5a3a"/>${win(312, 82, 6, 3, 8, 16)}<path d="M92 140V34H270V140Z" fill="#e9e0cd"/>` +
      '<path d="M86 28H276V38H86Z" fill="#cdbf9f"/>' +
      '<path d="M92 66H270" stroke="#cdbf9f" stroke-width="3"/>' +
      [104, 134, 216, 244].map(litPair).join('') +
      '<path d="M160 140V88H202V140Z" fill="#cdbf9f"/>' +
      '<path d="M168 140V96H194V140Z" fill="#111820"/><circle cx="189" cy="120" r="2" fill="#e0bf63"/>' +
      '<path d="M152 88L181 70L210 88Z" fill="#fff8e6"/><path d="M0 132H360V140H0Z" fill="#0c1524"/>',
    ],
    [
      '#2f86b8',
      '#ffd9b8',
      '<path d="M0 86L60 44L110 78L170 36L240 80L300 50L360 82V140H0Z" fill="#7f9c8c"/><path d="M70 116V66H290V116Z" fill="#f3e6cc"/>' +
      '<path d="M96 66V40H124V66ZM236 66V40H264V66Z" fill="#ead9b8"/><path d="M92 40Q110 10 128 40ZM232 40Q250 10 268 40Z" fill="#4f8f86"/>' +
      '<path d="M146 66Q180 34 214 66Z" fill="#4f8f86"/><circle cx="180" cy="62" r="7" fill="#fff"/>' +
      '<path d="M64 64H296V70H64Z" fill="#c9b184"/>' +
      [84, 112, 140, 206, 234, 262].map(archway).join('') +
      '<path d="M168 116V84Q180 70 192 84V116Z" fill="#8c2447"/>' +
      '<path d="M0 114H360V140H0Z" fill="#1c6f9c"/><path d="M20 126H78L68 136H30ZM282 122H346L334 134H294Z" fill="#fffdf6"/>' +
      '<path d="M48 126V98L66 122ZM312 122V92L332 118Z" fill="#fff" opacity=".92"/>',
    ],
    [
      '#e8743b',
      '#ffd89a',
      '<circle cx="180" cy="74" r="34" fill="#fff0c0"/><path d="M0 96H40L52 58H98L110 96H250L264 44H318L330 96H360V140H0Z" fill="#a8452a"/>' +
      '<path d="M52 58H98L102 70H48ZM264 44H318L322 58H260Z" fill="#c9603a"/><path d="M0 108H360V140H0Z" fill="#c98a4b"/>' +
      '<path d="M118 124V70H242V124Z" fill="#7a4426"/><path d="M112 70V44H128V36H232V44H248V70Z" fill="#935632"/>' +
      '<path d="M106 88H254V94H106Z" fill="#4d2814"/><path d="M116 94V124M150 94V124M210 94V124M244 94V124" stroke="#4d2814" stroke-width="4"/>' +
      '<path d="M164 124V98H196V124Z" fill="#2a140a"/><path d="M166 102H179V116H166ZM181 102H194V116H181Z" fill="#c98a4b"/>' +
      '<path d="M180 40l4 9 10 1-7.500 6.500 2.200 9.500-8.700-5-8.700 5 2.200-9.500-7.500-6.500 10-1Z" fill="#ffd34d"/>' +
      '<rect x="128" y="100" width="14" height="14" fill="#ffd97a"/><rect x="218" y="100" width="14" height="14" fill="#ffd97a"/>' +
      '<path d="M36 128V80M36 108H22V92M36 100H50V86M316 128V88M316 112H304V98M316 106H328V94" stroke="#2f6b46" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M0 130H360V140H0Z" fill="#8a5428"/>',
    ],
    [
      '#2a0f4c',
      '#d8487a',
      '<path d="M0 118L50 88L110 112L180 84L250 110L320 86L360 104V140H0Z" fill="#4d1a55"/><path d="M14 140L62 60L110 140Z" fill="#191226"/>' +
      '<path d="M62 60L110 140H74Z" fill="#33234c"/><path d="M62 60V8" stroke="#fff6c8" stroke-width="3" opacity=".7"/>' +
      `<path d="M118 140V52H166V140Z" fill="#c62f55"/>${win(124, 60, 5, 8, 8, 9)}<path d="M272 140V38H300V140ZM304 140V58H346V140Z" fill="#3a5fc0"/>` +
      `${win(276, 46, 3, 10, 8, 9)}${win(309, 66, 4, 8, 9, 9)}<path d="M208 140V70M236 140V70" stroke="#e8e0ff" stroke-width="5"/>` +
      '<path d="M182 48L222 18L262 48L222 80Z" fill="#fffdf6" stroke="#ffcf4a" stroke-width="5"/>' +
      '<path d="M222 30L227 43L241 48L227 53L222 67L217 53L203 48L217 43Z" fill="#d5304a"/><path d="M0 132H360V140H0Z" fill="#140a22"/>',
    ],
  ][i];
  return (
    `<svg class="art" viewBox="0 0 360 140" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${V[i].c}"><defs>` +
    `<linearGradient id="sky" x2="0" y2="1"><stop stop-color="${a[0]}"/><stop offset="1" stop-color="${a[1]}"/></linearGradient></defs>` +
    `<rect width="360" height="140" fill="url(#sky)"/>${a[2]}</svg>`
  );
}
