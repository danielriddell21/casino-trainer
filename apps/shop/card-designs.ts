/* The player card designs, drawn in one ink on 370 by 690. Each becomes a mask in --art */
import { WHEEL } from '@casino/rules';

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const f = (n: number) => n.toFixed(1);

const SUITS: Record<string, string> = {
  s: 'M0-10C-3-5-9-2-9 3a4.500 4.500 0 0 0 7.500 3.300C-1.500 8-2.500 9.500-4 11H4C2.500 9.500 1.500 8 1.500 6.300A4.500 4.500 0 0 0 9 3C9-2 3-5 0-10z',
  h: 'M0 10C-4 5-10 1-10-4a5 5 0 0 1 10-2 5 5 0 0 1 10 2C10 1 4 5 0 10z',
  d: 'M0-11L8 0 0 11-8 0z',
  c: 'M0-10a4.600 4.600 0 0 1 4 7 4.600 4.600 0 1 1-2.500 7.500C1.700 7 2.500 9 4 11H-4C-2.500 9-1.700 7-1.500 4.500A4.600 4.600 0 1 1-4-3a4.600 4.600 0 0 1 4-7z',
};
/* z: how big. turn: in degrees. o: how strong */
function suit(k: string, x: number, y: number, z: number, turn = 0, o = 0) {
  const see = o ? ` opacity="${o}"` : '';
  return `<path d="${SUITS[k]}" transform="translate(${f(x)} ${f(y)}) rotate(${turn}) scale(${z})"${see}/>`;
}

const ARTS: Record<string, () => string> = {
  suits() {
    let s = '';
    const k = 'shcd';
    let n = 0;
    for (let y = 0; y < 13; y++) {
      for (let x = 0; x < 7; x++) {
        s += suit(k[(x + y * 3) % 4], (x + (y % 2) / 2) * 62 + 4, y * 56 + 16, 1.25, (((n++ * 37) % 5) - 2) * 8);
      }
    }
    return s;
  },
  banknote() {
    let s = '<g fill="none" stroke="#000" stroke-width="1">';
    /* a rosette: m rings of n waves, a high, round a circle of radius R */
    const ros = (cx: number, cy: number, R: number, a: number, n: number, m: number) => {
      for (let j = 0; j < m; j++) {
        let d = '';
        for (let i = 0; i <= 360; i += 2) {
          const t = rad(i);
          const r = R + a * Math.sin(n * t + (j * 2 * Math.PI) / m);
          d += `${(i ? 'L' : 'M') + f(cx + r * Math.cos(t))} ${f(cy + r * Math.sin(t))}`;
        }
        s += `<path d="${d}z"/>`;
      }
    };
    for (let q = 0; q < 11; q++) {
      let d = '';
      for (let x = -10; x <= 380; x += 6) {
        d += `${(x < 0 ? 'M' : 'L') + x} ${f(170 + 34 * Math.sin(x / 46 + q * 0.29) + 18 * Math.sin(x / 19 - q * 0.29) + q * 3)}`;
      }
      s += `<path d="${d}"/>`;
    }
    ros(262, 190, 112, 16, 12, 7);
    ros(262, 190, 74, 18, 9, 7);
    ros(262, 190, 32, 17, 6, 6);
    ros(-6, 20, 84, 16, 10, 6);
    return `${s}</g>`;
  },
  deco() {
    let s = '<g fill="none" stroke="#000">';
    for (let y = 0; y < 14; y++) {
      for (let x = -1; x < 6; x++) {
        const cx = x * 74 + (y % 2) * 37 + 37;
        const cy = y * 37 + 74;
        [36, 28, 20, 12].forEach((r, i) => {
          s += `<path d="M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}" stroke-width="${i ? 1.4 : 3}"/>`;
        });
        for (let a = 30; a < 180; a += 30) {
          const x1 = f(cx + 12 * Math.cos(rad(a)));
          const y1 = f(cy - 12 * Math.sin(rad(a)));
          const x2 = f(cx + 36 * Math.cos(rad(a)));
          const y2 = f(cy - 36 * Math.sin(rad(a)));
          s += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke-width="1"/>`;
        }
      }
    }
    return `${s}</g>`;
  },
  wheel() {
    let s = '';
    const cx = 270;
    const cy = 215;
    const a = (2 * Math.PI) / 37;
    const pt = (r: number, t: number) => `${f(cx + r * Math.sin(t))} ${f(cy - r * Math.cos(t))}`;
    s +=
      '<g fill="none" stroke="#000"><circle cx="270" cy="215" r="206" stroke-width="7"/><circle cx="270" cy="215" r="194"/>' +
      '<circle cx="270" cy="215" r="106" stroke-width="2"/><circle cx="270" cy="215" r="70" stroke-width="3"/>' +
      '<path d="M270 159v112M214 215h112" stroke-width="10" stroke-linecap="round"/></g><circle cx="270" cy="215" r="19"/>';
    WHEEL.forEach((n, i) => {
      const t = (i - 0.5) * a;
      const u = t + a;
      const at = `transform="translate(${pt(168, i * a).replace(' ', ',')}) rotate(${f((i * 360) / 37)})"`;
      s += `<path d="M${pt(156, t)}A156 156 0 0 1 ${pt(156, u)}L${pt(108, u)}A108 108 0 0 0 ${pt(108, t)}z" opacity="${i % 2 ? 0.95 : 0.35}"/>` +
        `<text ${at} text-anchor="middle" font-family="system-ui,sans-serif" font-size="17" font-weight="800">${n}</text>`;
    });
    return s;
  },
  royal() {
    let s = '';
    ['10', 'J', 'Q', 'K', 'A'].forEach((c, i) => {
      const r = -28 + i * 14;
      const middle = i === 4 ? suit('s', 62, 96, 3.6) : suit('s', 62, 96, 2.2, 0, 0.7);
      s += `<g transform="translate(185 500) rotate(${r}) translate(-52 -385) scale(.84)">` +
        '<rect width="124" height="174" rx="11" fill="#fff" fill-opacity="0" stroke="#000" stroke-width="3"/>' +
        '<rect x="8" y="8" width="108" height="158" rx="6" fill="none" stroke="#000" stroke-width="1"/>' +
        `<text x="25" y="38" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="28">${c}</text>${suit('s', 25, 54, 0.85)}${middle}</g>`;
    });
    return s;
  },
  skyline() {
    let s =
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#fff"/>' +
      '<stop offset=".68" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m"><rect width="370" height="690" fill="url(#g)"/>' +
      '</mask></defs><g mask="url(#m)">';
    let x = 0;
    const h = [120, 190, 150, 250, 170, 120, 225, 290, 180, 140, 210, 160, 240, 130];
    const w = [30, 24, 34, 26, 30, 22, 30, 24, 34, 26, 22, 30, 28, 30];
    h.forEach((b, i) => {
      const y = 400 - b;
      let roof = `h${w[i]}`;
      if (i % 4 === 3) roof = `l${w[i] / 2}-26 ${w[i] / 2} 26`;
      if (i % 4 === 1) roof = `h${w[i] / 2}v-24h2v24H${x + w[i]}`;
      s += `<path fill-rule="evenodd" d="M${x} 690V${y}${roof}V690z`;
      for (let r = 0; r < Math.floor(b / 16) - 1; r++) {
        for (let c = 0; c < Math.floor((w[i] - 6) / 8); c++) {
          if ((r * 7 + c * 3 + i * 5) % 4) {
            s += `M${x + 5 + c * 8} ${y + 10 + r * 16}h4v7h-4z`;
          }
        }
      }
      s += `" opacity="${i % 2 ? 1 : 0.7}"/>`;
      x += w[i] - 2;
    });
    s += '<circle cx="306" cy="84" r="25"/>';
    for (let i = 0; i < 34; i++) {
      s += `<circle cx="${(i * 97) % 370}" cy="${12 + ((i * 53) % 150)}" r="${1 + (i % 3) * 0.5}"/>`;
    }
    return `${s}</g>`;
  },
};
/* they go in a style sheet of their own, so shRules can dress a .pv in them */
export function artDraw() {
  const e = document.createElement('style');
  e.id = 'arts';
  e.textContent = Object.keys(ARTS)
    .map(
      k =>
        `body[data-sart=${k}]{--art:url("data:image/svg+xml,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="370" height="690" viewBox="0 0 370 690">${ARTS[k]()}</svg>`,
        ).replaceAll("'", '%27')}")}`,
    )
    .join('\n');
  document.head.appendChild(e);
}
