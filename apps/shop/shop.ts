/* The shop: what there is, its window, buying and what unlocks what. */
import { bestAct, Engine, UPS } from '@casino/rules';
import {
  $, app, faces, FMD, fmEq, fmOpen, gbp, haptic, ls, parts, prizeCount, prizeRule, prizeWon, saveW, Screen, sfx, tune, walFmt, xmod,
} from '@casino/state';
import { artDraw } from './card-designs.ts';
import { unlocked } from './Popups.svelte';

/* ---------- shop ---------- */
/* one thing in the shop. career: the place in career mode it is won at. free: why it costs nothing */
type Item = [id: string, name: string, price: number, colour: string, picture?: string, career?: string, free?: string];
export let SHOPI: Record<string, { n: string; it: Item[] }> = {
  felt: {
    n: 'Table felt',
    it: [
      ['green', 'Casino green', 0, '#1e6d48'],
      ['blue', 'Ocean blue', 60, '#1e4e8c'],
      ['red', 'Burgundy', 90, '#7a1f2b'],
      ['black', 'Midnight', 150, '#25272b'],
      ['purple', 'Royal purple', 250, '#4b2a7a'],
      ['gold', 'Gilded', 1500, '#7a6020'],
      ['navy', 'Midnight blue', 2000, '#13234a'],
      ['ginger', 'Gingerbread', 0, '#8a5426'],
    ],
  },
  cb: {
    n: 'Card backs',
    it: [
      ['red', 'Classic red', 0, '#9b2533'],
      ['blue', 'Classic blue', 50, '#24508f'],
      ['green', 'Racing green', 80, '#1f6a3e'],
      ['gold', 'Gold leaf', 300, '#b8922e'],
      ['deco', 'Art Deco', 600, '#1a1a1a'],
      ['diamond', 'Diamond', 2500, '#8fd3ff'],
      ['royale', 'Royale stripes', 400, '#7a1020'],
      ['wrap', 'Wrapping paper', 0, '#b3202c'],
    ],
  },
  chips: {
    n: 'Chip sets',
    it: [
      ['classic', 'Classic', 0, '#c9302c'],
      ['pastel', 'Pastel', 120, '#f3a6b8'],
      ['neon', 'Neon', 300, '#39ff88'],
      ['noir', 'Black & gold', 900, '#d4af37'],
      ['platinum', 'Platinum', 1500, '#d9dde2'],
    ],
  },
  wheel: {
    n: 'Wheel',
    it: [
      ['wood', 'Walnut', 0, '#5a3a1e'],
      ['noir', 'Black & gold', 400, '#111'],
      ['neon', 'Neon', 1200, '#2affd5'],
      ['mahogany', 'Mahogany', 800, '#6b1f12'],
      ['sapphire', 'Sapphire', 300, ''],
      ['rose', 'Rose gold', 600, ''],
      ['deco', 'Art Deco', 1000, ''],
      ['marble', 'Marble', 1600, ''],
      ['stars', 'Starlight', 2500, ''],
    ],
  },
  ball: {
    n: 'Ball',
    it: [
      ['ivory', 'Ivory', 0, '#f4f1ea'],
      ['gold', 'Gold', 250, '#e7c45a'],
      ['crystal', 'Crystal', 800, '#bfe8ff'],
      ['ruby', 'Ruby', 1200, '#c3172e'],
      ['rose', 'Rose gold', 150, ''],
      ['pearl', 'Pearl', 400, ''],
      ['jade', 'Jade', 600, ''],
      ['eight', 'Eight ball', 900, ''],
      ['glow', 'Glow', 1500, ''],
    ],
  },
  cel: {
    n: 'Celebrations',
    it: [
      ['none', 'Simple', 0, '#888'],
      ['confetti', 'Confetti', 150, '#ff5d8f'],
      ['sparks', 'Gold sparks', 400, '#ffd76a'],
      ['fireworks', 'Fireworks', 1000, '#7af'],
      ['flames', 'Flames', 900, '#ff7a1a'],
      ['goldrain', 'Golden rain', 2000, '#ffd76a'],
      ['snow', 'Snowfall', 0, '#fff'],
    ],
  },
  frame: {
    n: 'Profile frames',
    it: [
      ['none', 'None', 0, '#444'],
      ['silver', 'Silver', 200, '#cfd6dd'],
      ['gold', 'Gold', 1000, '#e0bf63'],
      ['diamond', 'Diamond', 3000, '#9fe7ff'],
      ['platinum', 'Platinum', 4000, '#e5e4e2'],
    ],
  },
  art: {
    n: 'Player card designs',
    it: [
      ['plain', 'Plain', 0, ''],
      ['suits', 'Suits', 150, ''],
      ['deco', 'Deco fans', 400, ''],
      ['banknote', 'Banknote', 600, ''],
      ['wheel', 'Wheel', 800, ''],
      ['royal', 'Royal flush', 1200, ''],
      ['skyline', 'Skyline', 2000, ''],
    ],
  },
  title: {
    n: 'Titles',
    it: [
      ['rookie', 'Rookie', 0, ''],
      ['shark', 'Card Shark', 500, ''],
      ['roller', 'High Roller', 2000, ''],
      ['whale', 'Whale', 5000, ''],
      ['prof', 'The Professor', 1500, ''],
      ['ice', 'Ice cold', 1500, ''],
    ],
  },
  cf: {
    n: 'Card faces',
    it: [
      ['classic', 'Classic', 0, '#fffdf6', '<i class="cfp"><b>A♠</b><b class="r">K♦</b></i>'],
      [
        'four',
        'Four-colour',
        150,
        '#fffdf6',
        '<i class="cfp"><b>A♠</b><b class="r">K♥</b><b style="color:#1f5fd1">Q♦</b><b style="color:#1d8a3e">J♣</b></i>',
      ],
      ['jumbo', 'Jumbo', 250, '#fffdf6', '<i class="cfp" style="font-size:22px"><b>A♠</b></i>'],
      [
        'vintage',
        'Vintage',
        400,
        '#f1e3c2',
        '<i class="cfp" style="font-family:Georgia,serif;color:#3a2a1a"><b>A♠</b><b style="color:#9b2b1f">K♦</b></i>',
      ],
      ['minimal', 'Minimal', 700, '#fff', '<i class="cfp" style="font-weight:400"><b>A</b><b class="r">K</b></i>'],
      [
        'ivory',
        'Ivory classic',
        600,
        '#f7f0dc',
        '<i class="cfp" style="font-family:Georgia,serif;color:#2a2a2a"><b>A♠</b><b style="color:#a3201c">Q♥</b></i>',
      ],
    ],
  },
  look: {
    n: 'Strategy card looks',
    it: [
      ['classic', 'Classic', 0, ''],
      ['clear', 'Clear view', 0, '', '', '', 'Colour-blind friendly'],
      ['vintage', 'Vintage', 250, ''],
      ['midnight', 'Midnight', 500, ''],
      ['blueprint', 'Blueprint', 900, ''],
      ['neon', 'Neon', 1500, ''],
    ],
  },
  fd: {
    n: 'Felt designs',
    it: [
      ['plain', 'Plain', 0, '#1e6d48'],
      [
        'logo',
        'Printed logo',
        200,
        '#1e6d48',
        "<i class=\"fdp\" style=\"background-image:url(&quot;data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 120'>" +
        "<defs><path id='a' d='M20 110 Q150 0 280 110'/></defs>" +
        "<text font-family='Georgia,serif' font-size='22' letter-spacing='3' fill='rgba(255,255,255,.16)' text-anchor='middle'>" +
        "<textPath href='%23a' startOffset='50%'>♠ CASINO TRAINER ♥</textPath></text></svg>&quot;)\"></i>",
      ],
      [
        'goldleaf',
        'Gold leaf 3:2',
        500,
        '#1e6d48',
        "<i class=\"fdp\" style=\"background-image:url(&quot;data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 120'>" +
        "<defs><path id='a' d='M20 110 Q150 0 280 110'/></defs>" +
        "<text font-family='Georgia,serif' font-size='17' letter-spacing='3' fill='%23e0bf63' text-anchor='middle'>" +
        "<textPath href='%23a' startOffset='50%'>BLACKJACK PAYS 3 TO 2</textPath></text></svg>&quot;)\"></i>",
      ],
      ['velvet', 'Velvet', 800, '#1e6d48', '<i class="fdp vel"></i>'],
    ],
  },
  coin: {
    n: 'Coins',
    it: [
      ['gold', 'Gold', 0, 'radial-gradient(circle at 32% 28%,#fff6cf,#f1cf6a 22%,#d2a73c 52%,#a57d1c 78%)'],
      ['silver', 'Silver', 150, 'radial-gradient(circle at 32% 28%,#fff,#e3e7ea 22%,#b4bcc2 52%,#7c858c 78%)'],
      ['rose', 'Rose gold', 300, 'radial-gradient(circle at 32% 28%,#fff0ea,#f2bfae 22%,#d88f7c 52%,#a45f50 78%)'],
      ['ancient', 'Ancient', 600, 'radial-gradient(circle at 32% 28%,#e8d9a8,#b99a55 25%,#8a6a2e 55%,#4f3a14 85%)'],
      ['blackgold', 'Black & gold', 800, 'radial-gradient(circle at 32% 28%,#5a5a5a,#222 30%,#0a0a0a 70%,#d4af37 72%,#8a6a14 90%)'],
      ['snow', 'Snow', 0, '#fff'],
    ],
  },
  ce: {
    n: 'Chip edges',
    it: [
      ['dashed', 'Classic dashes', 0, '#c9302c', '<i class="cep" style="border-style:dashed"></i>'],
      ['dotted', 'Dots', 150, '#c9302c', '<i class="cep" style="border-style:dotted"></i>'],
      ['double', 'Double ring', 300, '#c9302c', '<i class="cep" style="border:4px double #fff"></i>'],
      [
        'goldrim',
        'Gold rim',
        700,
        '#c9302c',
        '<i class="cep" style="border:3px solid #e0bf63;box-shadow:inset 0 0 0 2px #c9302c,inset 0 0 0 3px #fff"></i>',
      ],
      ['brass', 'Brass rim', 900, '#c9302c', '<i class="cep" style="border:3px solid #b5893a"></i>'],
    ],
  },
};

/* what you own, by category.item, and what you use, by category */
export const SHOP: { own: Record<string, number>; eq: Record<string, string> } = {
  own: {},
  eq: {
    felt: 'green',
    cb: 'red',
    chips: 'classic',
    wheel: 'wood',
    ball: 'ivory',
    cel: 'none',
    frame: 'none',
    title: 'rookie',
    cf: 'classic',
    fd: 'plain',
    coin: 'gold',
    ce: 'dashed',
    art: 'plain',
    look: 'classic',
    fm: 'a',
  },
};

export function shopApply() {
  const b = document.body;
  Object.keys(SHOP.eq).forEach(k => {
    b.dataset[`s${k}`] = SHOP.eq[k];
  });
  b.classList.toggle('artx', SHOP.eq.art !== 'plain');
  b.classList.toggle('lkx', SHOP.eq.look !== 'classic');
  parts.shell.clubName();
  if (app.Friends) {
    app.Friends.look();
  }
  parts.roulette.buildWheel();
}

/* free for everyone: no price and no rule */
function shFree(c: string, id: string) {
  return c !== 'fm' && !shIt(c, id)[2] && !SHOPU[`${c}.${id}`];
}

export function owned(c: string, id: string) {
  return (
    shFree(c, id) ||
    SHOP.own[`${c}.${id}`] ||
    (SHOPU[`${c}.${id}`]?.[0] === 'season' && uOpen(c, id)) ||
    (c === 'fm' && FMD[id] && FMD[id][1] === 0 && fmOpen(id))
  );
}

/* The window shows SHSEL, dressed over what you wear; only Use and Buy change SHOP.eq. SHF is the shelf tab, SHU the last purchase (for Undo) */
const SHG: [string, string, string[]][] = [
  ['table', 'Table', ['felt', 'fd']],
  ['cards', 'Cards', ['cb', 'cf', 'look']],
  ['chips', 'Chips', ['chips', 'ce', 'coin']],
  ['wheel', 'Wheel', ['wheel', 'ball']],
  ['you', 'You', ['fm', 'frame', 'art', 'title', 'cel']],
];

const SHN: Record<string, string> = {
  felt: 'Table colour',
  fd: 'Table pattern',
  cb: 'Card back',
  cf: 'Card faces',
  chips: 'Chip set',
  ce: 'Chip edge',
  coin: 'Coins',
  wheel: 'Wheel',
  ball: 'Ball',
  fm: 'Floor manager',
  frame: 'Card colour',
  art: 'Card design',
  look: 'Strategy card',
  title: 'Title',
  cel: 'Win effect',
};

let SHSEL: [c: string, id: string] = ['felt', 'green'];
let SHU: [c: string, id: string, paid: number, wornBefore: string] | null = null;

function shGrp(c: string) {
  return (SHG.find(g => g[2].includes(c)) as (typeof SHG)[0])[0];
}

export function shIt(c: string, id: string) {
  return SHOPI[c].it.find(x => x[0] === id) as Item;
}

/* how an item stands with you. own, use: yours, and the one you use. lk: locked. pz: its price now. car: won in career mode */
function shSt(c: string, id: string) {
  const x = shIt(c, id);
  const own = !!owned(c, id);
  const lk = !uOpen(c, id);
  const pz: number = parts.shell.salePrice(c, id, x[2]);
  return {
    x,
    own,
    use: (c === 'fm' ? fmEq() : SHOP.eq[c]) === id,
    lk,
    pz,
    car: x[5],
    sale: !own && !lk && pz < x[2],
    name: lk && c === 'fm' ? '???' : x[1],
  };
}

/* [rule, what it takes, progress 0 to 1 or null] */
function shNeed(c: string, id: string): [rule: string, takes: string, progress: number | null] {
  const [kind, what]: Unlock = c === 'fm' ? [FMD[id][2], FMD[id][3]] : SHOPU[`${c}.${id}`];
  if (kind === 'season') {
    const done = prizeCount(what as string);
    const times = prizeRule(what as string)[1];
    return [uTxt(c, id), `${done} of ${times} so far`, done / times];
  }
  if (kind === 'push') return [uTxt(c, id), 'Home Screen app only', null];
  if (kind === 'streak') {
    const { best } = parts.shell.DAY;
    return [uTxt(c, id), `Your best is ${best}${best === 1 ? ' day' : ' days'}`, best / Number(what)];
  }
  if (kind === 'unit') return [c === 'fm' ? `Pass ${parts.practice.UNITS[Number(what)].n}` : uTxt(c, id), 'A unit in Practice', null];
  const b = parts.practice.BADGES.find(z => z[1] === what);
  const n = parts.shell.bProg(String(what));
  return [`${what} badge`, b ? b[2] : '', n ? n[0] / n[1] : null];
}

/* a selector list cut at its commas, but not inside brackets */
function selParts(s: string) {
  const o: string[] = [];
  let p = 0;
  for (let i = 0; i < s.length; i++) {
    if (s.charAt(i) !== ',') continue;
    const a = s.indexOf('(', i);
    const b = s.indexOf(')', i);
    if (b < 0 || (a >= 0 && a < b)) {
      o.push(s.slice(p, i));
      p = i + 1;
    }
  }
  o.push(s.slice(p));
  return o;
}

/* lets every body[data-s…] rule dress a .pv too, and keeps the body's own out of it. Safe to run again: career mode adds rules later */
export function shRules() {
  const k = /^(html\[data-c2\] )?body\[data-s(felt|fd|cb|cf|chips|ce|coin|frame|art|look)\b/;
  [...document.styleSheets].forEach(ss => {
    [...(ss.cssRules as unknown as CSSStyleRule[])].forEach(r => {
      if (!r.selectorText || !r.selectorText.includes('body[data-s') || r.selectorText.includes('.pv')) return;
      const out: string[] = [];
      selParts(r.selectorText).forEach(s => {
        s = s.trim();
        if (!k.test(s)) {
          out.push(s);
          return;
        }
        const no = ':not(:where(.pv *))';
        let own = s + no;
        if (/^body(\[[^\]]*\])+$/.test(s)) own = s;
        else if (s.includes('::')) own = s.replace('::', `${no}::`);
        out.push(own, s.replace('body', '.pv'));
      });
      r.selectorText = out.join(',');
    });
  });
}

/* the clothes of a .pv, as attributes: {felt:'blue'} is data-sfelt="blue" */
export function dressed(eq: Record<string, string>) {
  return Object.fromEntries(Object.keys(eq).map(k => [`data-s${k}`, eq[k]]));
}

export function showCard(r: string, s: string) {
  return faces([{ r, s, shown: true }])[0];
}

/* wheels: rim, band, cone, metal. The pockets and their numbers never change, and rims stay dark so every ball shows. balls: light, body, shade, and a ring
   that keeps them clear of any pocket */
export const WHL: Record<string, string[]> = {
  wood: ['#3b2414', '#5a3a1e', '#0f4129', '#d9b75f'],
  noir: ['#000', '#141414', '#0a0a0a', '#d4af37'],
  neon: ['#03161d', '#0b2633', '#05121a', '#2affd5'],
  mahogany: ['#2a0e08', '#6b1f12', '#0f3a26', '#e0bf63'],
  sapphire: ['#081530', '#1a3a7c', '#0d2250', '#d5dde8'],
  rose: ['#2a1217', '#6e3b40', '#3f1c23', '#f2bba9'],
  deco: ['#0b0b0b', '#23201a', '#14120e', '#e6cb7d'],
  marble: ['#1a1a1e', '#3c3b41', '#ece7dc', '#a87f33'],
  stars: ['#090620', '#251a52', '#110b30', '#c3b4ff'],
};

export const BLS: Record<string, string[]> = {
  ivory: ['#fff', '#ececec', '#8f8f8f', '#0006'],
  gold: ['#fff6cf', '#e7c45a', '#8a6a14', '#fff3c4'],
  crystal: ['#ffffff', '#cdeeff', '#6fa9c9', '#0006'],
  ruby: ['#ffd0d6', '#d21f3c', '#6b0a18', '#fff'],
  rose: ['#fff0ea', '#eda893', '#a45f50', '#fff'],
  pearl: ['#fff', '#f6d3e4', '#b48fb0', '#fff'],
  jade: ['#d9fff0', '#3fc79a', '#11694c', '#fff'],
  eight: ['#fff', '#17171a', '#000', '#fff'],
  glow: ['#fdffe6', '#d2ff3a', '#8fce00', '#f4ffc0'],
};

export function blStop(b: string): [colour: string, at: number][] {
  const c = BLS[b] || BLS.ivory;
  return b === 'eight'
    ? [
        [c[0], 0],
        [c[0], 30],
        [c[1], 34],
        [c[2], 100],
      ]
    : [
        [c[0], 0],
        [c[1], 55],
        [c[2], 100],
      ];
}

export function blCss(b: string) {
  return `background:radial-gradient(circle at 35% 35%,${blStop(b)
    .map(x => `${x[0]} ${x[1] * 0.7}%`)
    .join()}) border-box;border:2px solid ${(BLS[b] || BLS.ivory)[3]}`;
}

/* what is drawn on the cone, on a radius of 93 */
export function whDeco(w: string) {
  let o = '';
  const P = (r: number, d: number) => {
    const a = (d * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  };
  if (w === 'deco') {
    for (let i = 0; i < 24; i++) {
      o += `<path d="M${P(36, i * 15)}L${P(90, i * 15 - 4)}A90 90 0 0 1 ${P(90, i * 15 + 4)}Z" fill="#e6cb7d" opacity="${i % 2 ? 0.28 : 0.6}"/>`;
    }
  }
  if (w === 'marble') {
    o =
      '<g fill="none" stroke="#a9a196" stroke-linecap="round"><path d="M-74 -46Q-40 -52 -30 -24T10 6T44 62" stroke-width="2"/>' +
      '<path d="M-30 -24Q-52 6 -40 40T-18 84M10 6Q40 -8 52 -40T80 -34" stroke-width="1.2"/>' +
      '<path d="M-86 14Q-62 10 -47 16M20 -86Q14 -60 30 -44T48 -26M44 62Q60 50 76 46" stroke-width=".8"/></g>';
  }
  if (w === 'stars') {
    for (let i = 0; i < 46; i++) {
      const at = P(40 + ((i * 29) % 50), i * 137.5);
      const colour = i % 5 ? '#fff' : '#ffe9a8';
      o += `<circle transform="translate(${at})" r="${0.8 + (i % 4) * 0.45}" fill="${colour}" opacity="${0.55 + (i % 3) * 0.2}"/>`;
    }
    [
      [66, -58],
      [74, 70],
      [62, 195],
    ].forEach(p => {
      o += `<path transform="translate(${P(p[0], p[1])})" d="M0-9Q1-1 9 0Q1 1 0 9Q-1 1-9 0Q-1-1 0-9Z" fill="#fff"/>`;
    });
  }
  return o;
}

/* the strategy card in the window: real plays from the chart, under the player's rules */
interface MiniChart {
  k: string;
  up: (string | number)[];
  rows: { pair: string; plays: string[] }[];
}
let LKC: MiniChart | null = null;

export function shChart(): MiniChart {
  const u = UPS;
  const k = JSON.stringify(app.RULES);
  if (LKC && LKC.k === k) return LKC;
  LKC = {
    k,
    up: u.map(x => (x === 1 ? 'A' : x)),
    rows: [
      [4, 4],
      [5, 5],
      [8, 8],
      [9, 9],
      [10, 10],
    ].map(c => ({
      pair: c.join(),
      plays: u.map(x => bestAct(Engine(x, app.RULES, app.RULES.peek, c).options(c))),
    })),
  };
  return LKC;
}

/* the win effects, drawn on 56 by 50 */
export const SHC: Record<string, string> = {
  none: '<path d="M20 26l5 5 10-11" stroke="#b5c2b3" stroke-width="4" fill="none" stroke-linecap="round"/>',
  confetti: [
    [8, 10, 20],
    [24, 6, 0],
    [42, 12, -30],
    [14, 26, 50],
    [34, 24, 0],
    [24, 38, 20],
    [44, 36, 40],
  ]
    .map(
      (p, i) =>
        `<rect x="${p[0]}" y="${p[1]}" width="7" height="4" fill="${['#ff5d8f', '#ffd76a', '#6bd3ff', '#86e0ac'][i % 4]}" transform="rotate(${p[2]} ${p[0]} ${p[1]})"/>`,
    )
    .join(''),
  sparks:
    '<path d="M12 12h0M45 14h0M37 26h0M28 41h0M8 42h0" stroke="#ffd76a" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M28 7h0M19 28h0M48 38h0" stroke="#ffd76a" stroke-width="8" stroke-linecap="round"/>',
  fireworks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
    .map(
      i => `<path d="M28 25V4" transform="rotate(${i * 36} 28 25)" stroke="#7ab0ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="8 4"/>`,
    )
    .join(''),
  flames:
    '<path d="M28 4c3 10 14 14 14 27a14 14 0 0 1-28 1c0-7 4-9 5-15 4 2 5 5 5 8 4-6 5-13 4-21z" fill="#ff7a1a"/>' +
    '<path d="M28 24c2 5 6 7 6 13a6 6 0 0 1-12 0c0-5 5-7 6-13z" fill="#ffd76a"/>',
  snow: [
    [17, 17, 12],
    [40, 31, 10],
    [40, 9, 5],
    [14, 40, 5],
  ]
    .map(
      q =>
        `<g transform="translate(${q[0]} ${q[1]}) scale(${q[2] / 12})" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none">${[
          0, 60, 120,
        ]
          .map(a => `<path d="M0 -11V11M-3.5 -9L0 -5.5L3.5 -9M-3.5 9L0 5.5L3.5 9" transform="rotate(${a})"/>`)
          .join('')}</g>`,
    )
    .join(''),
  goldrain:
    '<path d="M10 5v10M24 2v10M38 7v10M50 3v10M16 21v10M31 18v10M45 23v10M9 36v9M24 36v9M39 38v9" stroke="#ffd76a" stroke-width="4" stroke-linecap="round"/>',
};

/* what a tile says under its name */
function tileText(s: ReturnType<typeof shSt>, n: ReturnType<typeof shNeed> | null) {
  if (n) return n[0].replace(/ badge$/, '').replace('Turn on n', 'N');
  if (s.use) return 'In use';
  if (s.car) return `From ${s.car}`;
  if (s.x[6]) return 'Colour blind';
  return s.own ? 'Yours' : `£${s.pz.toLocaleString()}`;
}

/* the small sign on its corner */
function tileMark(locked: boolean, s: ReturnType<typeof shSt>) {
  if (locked) return { t: '🔒' };
  if (s.use) return { t: '✓', look: 'use' };
  return s.sale ? { t: `-${parts.shell.saleGet()?.pct}%`, look: 'sale' } : null;
}

function tile(c: string, id: string, bar?: boolean) {
  const s = shSt(c, id);
  const n = s.lk ? shNeed(c, id) : null;
  const sale = !n && s.sale;
  return {
    k: `${c}.${id}`,
    c,
    id,
    name: s.name,
    locked: !!n,
    near: bar ? Math.max(4, Math.min(100, Number(n?.[2]) * 100)) : 0,
    was: sale && !s.use && !s.car && !s.x[6] ? `£${s.x[2].toLocaleString()}` : '',
    t: tileText(s, n),
    mark: tileMark(!!n, s),
  };
}

/* the one button: k is what it does, and without it there is nothing to do */
function shBtn(c: string, id: string, s: ReturnType<typeof shSt>): { k?: string; t: string; go?: boolean; locked?: boolean; v?: number } {
  if (SHU && SHU[0] === c && SHU[1] === id) return { k: 'shundo', t: 'Undo' };
  if (s.lk) return { locked: true, t: `🔒 ${shNeed(c, id)[0]}` };
  if (s.use) return { t: '✓ In use' };
  if (s.own) return { k: 'shuse', go: true, t: 'Use it' };
  if (app.WALLET < s.pz) return { k: 'shearn', t: `${gbp(Math.ceil(s.pz - app.WALLET))} short · Practise` };
  return { k: 'shbuy', go: true, v: s.pz, t: `Buy · £${s.pz.toLocaleString()}` };
}

/* `stock` draws the shelves and `picked` the window. Both are empty while the shop is shut */
export const stock = new Screen();
export const picked = new Screen();

let OPEN = false;
let WINH = 220;

/* what the window says under the name */
function winText(c: string, id: string, s: ReturnType<typeof shSt>) {
  if (SHU) return 'Bought and in use';
  if (s.lk) return shNeed(c, id)[1];
  if (s.car) return `Won in ${s.car}`;
  if (s.x[6]) return `${s.x[6]} · free`;
  if (c === 'cb') return "On the dealer's hidden card";
  return SHN[c] + (s.sale ? ` · ends in ${parts.shell.saleLeft()}` : '');
}

export function inWindow() {
  if (!OPEN) return null;
  const [c, id] = SHSEL;
  const s = shSt(c, id);
  const e: Record<string, string> = Object.assign({}, SHOP.eq, { fm: fmEq() });
  e[c] = id;
  return {
    k: `${c}.${id}`,
    show: c === 'art' || c === 'look' || c === 'fm' || c === 'ball' ? c : shGrp(c),
    eq: e,
    h: WINH,
    pot: walFmt(app.WALLET),
    off: s.sale ? `−${parts.shell.saleGet()?.pct}%` : '',
    name: s.name,
    button: shBtn(c, id, s),
    about: winText(c, id, s),
  };
}

function shWin() {
  WINH = $('shstg').clientHeight || 220;
  picked.redraw();
}

export function shelves() {
  return OPEN
    ? shShelves().map(l => ({
        name: l[0],
        items: l[1].map(t => tile(t[0], t[1], l[2])),
      }))
    : null;
}

/* a shelf: its name, its items as category and id, and whether each shows how near it is */
type Shelf = [name: string, items: [c: string, id: string, ...unknown[]][], bars?: boolean];

function shShelves(): Shelf[] {
  if (app.SHF !== 'all') {
    const [, , cats] = SHG.find(g => g[0] === app.SHF) as (typeof SHG)[0];
    return cats.map(k => [SHN[k], SHOPI[k].it.map(x => [k, x[0]])]);
  }
  const a: [string, string, ReturnType<typeof shSt>][] = [];
  Object.keys(SHOPI).forEach(c => {
    SHOPI[c].it.forEach((x, i) => {
      if (i) {
        a.push([c, x[0], shSt(c, x[0])]);
      }
    });
  });
  const nx = a
    .filter(t => t[2].lk && shNeed(t[0], t[1])[2] !== null)
    .map((t): [string, string, number] => [t[0], t[1], Number(shNeed(t[0], t[1])[2])])
    .sort((p, q) => q[2] - p[2]);
  const all: Shelf[] = [
    ['Ready to buy', a.filter(t => !t[2].own && !t[2].lk).sort((p, q) => p[2].pz - q[2].pz)],
    ['Nearly unlocked', nx.slice(0, 8), true],
    ['Won in career mode', a.filter(t => t[2].car && t[2].own)],
    ['Yours', a.filter(t => t[2].own && !t[2].car)],
  ];
  return all.filter(l => l[1].length);
}

export const tabs: [id: string, name: string][] = [['all', 'For you'], ...SHG.map(([id, name]): [string, string] => [id, name])];

export function shAll() {
  stock.redraw();
  const on = $('shtab').querySelector('.on') as HTMLElement;
  $('shtab').scrollLeft = on.offsetLeft - $('shtab').offsetLeft - 120;
  shWin();
}
/* the shop's own music, fetched the first time you come in */
const SHOPTUNE = { file: 'background', load: () => import('./background.ts') };

/* the page underneath rests while the shop is open */
function shOver(on: boolean) {
  ['.wrap', '.nav', '#hang'].forEach(q => {
    (document.querySelector(q) as HTMLElement).inert = on;
  });
}
/* k is "category.item"; without it the window shows the flash sale, or your table */
function shFirst(k?: string): [string, string] {
  if (k) return k.split('.') as [string, string];
  const sale = parts.shell.saleGet();
  return sale && !owned(sale.c, sale.id) ? [sale.c, sale.id] : ['felt', SHOP.eq.felt];
}

export function shOpen(k?: string) {
  SHU = null;
  app.SHF = k ? shGrp(k.split('.')[0]) : 'all';
  SHSEL = shFirst(k);
  parts.shell.cardsShut();
  shRules();
  $('shop').hidden = false;
  shOver(true);
  $('shx').focus({ preventScroll: true });
  OPEN = true;
  tune('shop', SHOPTUNE);
  shAll();
  const t = $('shbody').querySelector('.on');
  if (k && t) {
    t.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}

export function shShut() {
  if ($('shop').hidden) return;
  $('shop').hidden = true;
  shOver(false);
  OPEN = false;
  tune('');
  stock.redraw();
  picked.redraw();
}

export function shPick(k: string) {
  SHSEL = k.split('.') as [string, string];
  SHU = null;
  haptic('tap');
  shWin();
  if (SHSEL[0] === 'cel' && uOpen('cel', SHSEL[1])) {
    const o = SHOP.eq.cel;
    SHOP.eq.cel = SHSEL[1];
    parts.shell.celebrate(true);
    SHOP.eq.cel = o;
  }
}

function shWear(c: string, id: string) {
  SHOP.eq[c] = id;
  ls('ct_shop', SHOP);
  shopApply();
  parts.shell.pcDraw();
  shAll();
}

export function shUse() {
  if (!owned(SHSEL[0], SHSEL[1])) return;
  haptic('tap');
  shWear(SHSEL[0], SHSEL[1]);
}

export function shBuy() {
  const [c, id] = SHSEL;
  const s = shSt(c, id);
  const b = $('shinf').querySelector<HTMLElement>('[data-k=shbuy]');
  const pz = Math.min(s.pz, b ? Number(b.dataset.v) : s.pz); /* the price shown stands, even if the sale just ended */
  if (s.own || s.lk || app.WALLET < pz) {
    shAll();
    return;
  }
  SHU = [c, id, pz, c === 'fm' ? fmEq() : SHOP.eq[c]];
  app.WALLET -= pz;
  saveW();
  SHOP.own[`${c}.${id}`] = 1;
  parts.shell.pushSoon();
  haptic('big');
  shWear(c, id);
  parts.shell.celebrate(true);
}

export function shUndo() {
  const u = SHU;
  if (!u) return;
  SHU = null;
  app.WALLET += u[2];
  saveW();
  delete SHOP.own[`${u[0]}.${u[1]}`];
  parts.shell.pushSoon();
  shWear(u[0], u[3]);
}

/* what unlocks each item, by category.item: a badge, streak, unit or season's prize */
type Unlock = [kind: string, what: string | number];
export const SHOPU: Record<string, Unlock> = {
  'felt.blue': ['badge', 'First steps'],
  'felt.red': ['streak', 3],
  'felt.black': ['unit', 0],
  'felt.purple': ['unit', 3],
  'felt.gold': ['badge', 'Chart 50%'],
  'cb.wrap': ['season', 'crack'],
  'felt.ginger': ['season', 'day'],
  'cb.blue': ['badge', 'First steps'],
  'cb.green': ['unit', 1],
  'cb.gold': ['streak', 7],
  'cb.deco': ['badge', 'Keep the 20'],
  'cb.diamond': ['badge', 'Chart master'],
  'chips.pastel': ['streak', 3],
  'chips.neon': ['unit', 2],
  'chips.noir': ['badge', 'Soft touch'],
  'wheel.noir': ['badge', 'Payout pro'],
  'wheel.neon': ['streak', 14],
  'ball.gold': ['streak', 3],
  'ball.crystal': ['badge', 'Storm 20'],
  'wheel.sapphire': ['unit', 3],
  'wheel.rose': ['streak', 7],
  'wheel.deco': ['badge', 'Keep the 20'],
  'wheel.marble': ['badge', 'Sharp'],
  'wheel.stars': ['badge', 'Month streak'],
  'ball.rose': ['badge', 'First steps'],
  'ball.pearl': ['unit', 4],
  'ball.jade': ['streak', 7],
  'ball.eight': ['badge', 'Survivor'],
  'ball.glow': ['badge', 'Storm 40'],
  'coin.snow': ['badge', 'Merry Christmas'],
  'cel.snow': ['badge', 'Merry Christmas'],
  'cel.confetti': ['badge', 'First steps'],
  'cel.sparks': ['unit', 2],
  'cel.fireworks': ['badge', 'Storm 40'],
  'art.suits': ['badge', 'First steps'],
  'art.deco': ['unit', 1],
  'art.banknote': ['streak', 7],
  'art.wheel': ['badge', 'Payout pro'],
  'art.royal': ['badge', 'Pair master'],
  'art.skyline': ['badge', 'Month streak'],
  'look.vintage': ['streak', 3],
  'look.midnight': ['unit', 4],
  'look.blueprint': ['badge', 'Chart 50%'],
  'look.neon': ['badge', 'Chart master'],
  'frame.silver': ['streak', 3],
  'frame.gold': ['streak', 7],
  'frame.diamond': ['badge', 'Month streak'],
  'title.shark': ['badge', 'Pair master'],
  'title.roller': ['badge', 'Survivor'],
  'title.whale': ['badge', 'Path complete'],
  'cf.four': ['badge', 'First steps'],
  'cf.jumbo': ['unit', 0],
  'cf.vintage': ['unit', 2],
  'cf.minimal': ['badge', 'Chart 25%'],
  'fd.logo': ['streak', 3],
  'fd.goldleaf': ['unit', 4],
  'fd.velvet': ['badge', 'Week streak'],
  'coin.silver': ['streak', 3],
  'coin.rose': ['unit', 3],
  'coin.ancient': ['badge', 'Stiff upper lip'],
  'cb.royale': ['badge', 'Regular'],
  'felt.navy': ['badge', 'High mileage'],
  'wheel.mahogany': ['badge', 'Wheel watcher'],
  'title.prof': ['badge', 'Sharp'],
  'cf.ivory': ['badge', 'Scholar'],
  'cel.flames': ['badge', 'Hot hand'],
  'chips.platinum': ['badge', 'Bankroll'],
  'frame.platinum': ['badge', 'High roller'],
  'coin.blackgold': ['badge', 'Natural'],
  'ball.ruby': ['badge', 'Bullseye'],
  'title.ice': ['badge', 'Cool head'],
  'ce.brass': ['badge', 'Good tipper'],
  'cel.goldrain': ['badge', 'Lucky dip'],
  'ce.dotted': ['unit', 0],
  'ce.double': ['unit', 1],
  'ce.goldrim': ['badge', 'Pair master'],
};

function uRule(t: string, a: string | number) {
  if (t === 'season') return prizeWon(a as string);
  if (t === 'unit') return (parts.practice.PATH.done as (string | number)[]).includes(a);
  if (t === 'streak') return (parts.shell.DAY.best || 0) >= Number(a);
  if (!app.BGOT) {
    app.BGOT = ls('ct_bdg') || [];
  }
  return app.BGOT.includes(a);
}

export function uOpen(c: string, id: string) {
  if (c === 'fm') return fmOpen(id);
  if (SHOPI[c].it[0][0] === id || SHOP.own[`${c}.${id}`]) return true;
  const q = SHOPU[`${c}.${id}`];
  return !q || uRule(q[0], q[1]);
}

function uTxt(c: string, id: string) {
  if (c === 'fm') return FMD[id][4];
  const q = SHOPU[`${c}.${id}`];
  if (q[0] === 'season') return prizeRule(q[1] as string)[0];
  if (q[0] === 'unit') return `Pass ${parts.practice.UNITS[Number(q[1])].n}`;
  return q[0] === 'streak' ? `${q[1]}-day streak` : `${q[1]} badge`;
}

export function shSeed() {
  if (ls('ct_shmig')) return;
  const seen: string[] = ls('ct_shu') || [];
  Object.keys(SHOPU).forEach(k => {
    const a = k.split('.');
    if (uOpen(a[0], a[1]) && !seen.includes(k)) {
      seen.push(k);
    }
  });
  ls('ct_shu', seen);
  ls('ct_shmig', 1);
}

export function shCheck() {
  shRules();
  const seen: string[] = ls('ct_shu') || [];
  const k = Object.keys(SHOPU).find(k => {
    const a = k.split('.');
    return !seen.includes(k) && uOpen(a[0], a[1]);
  });
  if (!k) return;
  const a = k.split('.');
  const x = shIt(a[0], a[1]);
  seen.push(k);
  ls('ct_shu', seen);
  if (SHOP.own[k] || !x[2]) return;
  app.FMPOP = true;
  haptic('win');
  sfx('win');
  xmod(unlocked, { c: a[0], id: a[1], name: x[1], kind: SHOPI[a[0]].n, price: x[2] });
}

/* what this area listens for, once the page is there */
export function init() {
  artDraw();
}
