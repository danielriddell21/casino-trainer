/* The front of the player card: streak, badges and trophies. */
import { app, gbp, ls, parts, Screen } from '@casino/state';
import { DAY, curStreak } from './daily.ts';
import { evToast, msType, saleGet } from './events.ts';
import { frOn } from './settings.ts';
import { shTitle } from './nav.ts';

type Badge = (typeof parts.practice.BADGES)[number];

/* ---- front of the player card: PCS is the part that is open ('' the card, s streak, p badges, t trophies), PCP what is picked in it. career.ts fills
   PCAR ---- */
const PGIFT: Record<string, [string, string]> = {
  scratch: ['🎟️', 'Scratch card'],
  chip: ['🪙', 'Gold chip'],
  wheel: ['🎡', 'Bonus wheel'],
  env: ['✉️', 'Floor manager envelope'],
};

/* how far a badge is: [now, target, how to write it], or null when it can't be counted */
export function bProg(n: string): [number, number, (v: number) => string] | null {
  const pc = (v: number) => `${Math.floor(v * 100)}%`;
  const all: Record<string, [now: number | undefined, target: number, write?: (v: number) => string]> = {
    'Chart 25%': [parts.practice.mastPct(), 0.25, pc],
    'Chart 50%': [parts.practice.mastPct(), 0.5, pc],
    'Chart master': [parts.practice.mastPct(), 1, pc],
    'Path complete': [parts.practice.PATH.done.length, 7],
    'Storm 20': [app.PB.storm, 20],
    'Storm 40': [app.PB.storm, 40],
    Survivor: [app.PB.sudden, 25],
    'Payout pro': [parts.practice.RQ.pbs, 10],
    'Week streak': [DAY.best, 7],
    'Month streak': [DAY.best, 30],
    'Season streak': [DAY.best, 100],
    Regular: [parts.blackjack.GS.hands, 500],
    'High mileage': [parts.blackjack.GS.hands, 2000],
    'Wheel watcher': [parts.roulette.RS.spins, 500],
    Scholar: [parts.practice.DS.c + parts.practice.RQ.c, 1000],
    'Hot hand': [Math.max(parts.practice.DS.bs || 0, parts.practice.RQ.bs || 0), 50],
    Bankroll: [app.WALLET, 1000, gbp],
    'High roller': [app.WALLET, 5000, gbp],
    Natural: [parts.blackjack.GS.bj, 25],
    'Cool head': [parts.blackjack.GS.coolb, 50],
    'Good tipper': [parts.blackjack.GS.tips, 10],
  };
  const m = all[n] || app.PCAR?.far(n);
  return m ? [m[0] || 0, m[1], m[2] || (v => v.toLocaleString('en-GB'))] : null;
}

function bTxt(q: [number, number, (v: number) => string]) {
  return `${q[2](q[0])}\u00a0of\u00a0${q[2](q[1])}`;
}

function bGot(b: Badge) {
  return app.BGOT.includes(b[1]);
}

/* the badge that is nearest */
function bNext() {
  const part = (b: Badge) => {
    const q = bProg(b[1]);
    return q ? q[0] / q[1] : 0;
  };
  return parts.practice.BADGES.filter(b => !bGot(b) && bProg(b[1])).sort((a, b) => part(b) - part(a))[0];
}

function pcDays(n: number) {
  return n + (n === 1 ? ' day' : ' days');
}

function pcGift(d: number) {
  return [3, 7, 14].includes(d) || d % 30 === 0;
}

function pcNextGift(s: number) {
  let d = s + 1;
  while (!pcGift(d)) {
    d++;
  }
  return d;
}

function pcStamp(d: number, s: number) {
  const on = d <= s;
  const g = pcGift(d);
  let gift = '';
  if (g) gift = DAY.ms[d] ? PGIFT[msType(d)][0] : '🎁';
  return { d, on, look: (on ? 'on' : '') + (g ? ' gf' : ''), gift, open: app.PCP === d };
}

function pcBadge(b: Badge) {
  return { icon: b[0], name: b[1], about: b[2], got: bGot(b) };
}

function pcFar(b: Badge | undefined) {
  const q = b && bProg(b[1]);
  return q ? { name: b[1], text: bTxt(q), part: q[0] / q[1] } : null;
}

function pcCount() {
  return `${app.BGOT.length} of ${parts.practice.BADGES.length}`;
}

/* up to 3 badges and trophies pinned to the front, oldest first. ct_pin: 'b' and a badge's name, or 't' and a trophy's number */
export function pinAll(): string[] {
  return ls('ct_pin') || [];
}

/* what a pin shows: [name, picture, the side it opens, its place there], or null while it can't be shown */
export function pinGet(id: string): [string, string, string, number] | null {
  const v = id.slice(1);
  const k = parts.practice.BADGES.findIndex(b => b[1] === v);
  if (id.startsWith('b')) return k >= 0 && bGot(parts.practice.BADGES[k]) ? [v, `<span>${parts.practice.BADGES[k][0]}</span>`, 'p', k] : null;
  const t = app.PCAR?.trophy(+v);
  return t ? [t[0], t[1], 't', +v] : null;
}

export function pinSet(id: string) {
  let l = pinAll();
  if (l.includes(id)) {
    l = l.filter(y => y !== id);
  } else {
    l.push(id);
    if (l.length > 3) {
      const x = pinGet(l.shift() as string);
      if (x) {
        evToast(`Pinned in place of ${x[0]}`);
      }
    }
  }
  ls('ct_pin', l);
  pcDraw();
  if (frOn()) {
    app.Friends.pins();
  }
}

/* each side works out what it shows. Which one is open is app.PCS, and what is picked on it app.PCP */
const FACES: Record<string, () => object> = {
  ''() {
    const f = parts.shop.SHOPI.frame.it.find(x => x[0] === parts.shop.SHOP.eq.frame);
    const s = curStreak();
    const a = Math.max(1, s - 4);
    const days = [];
    for (let d = a; d < a + 7; d++) {
      days.push(pcStamp(d, s));
    }
    const got = app.BGOT.map((x: string) => parts.practice.BADGES.find(b => b[1] === x))
      .filter(Boolean)
      .reverse();
    return {
      frame: `${f && f[0] !== 'none' ? f[1] : 'House'} card`,
      sale: saleGet(),
      pot: gbp(app.WALLET),
      title: shTitle(),
      streak: s ? `${pcDays(s)} in a row` : 'Start a streak',
      gift: pcDays(pcNextGift(s) - s),
      days,
      count: pcCount(),
      next: pcFar(bNext()),
      badges: got
        .concat(parts.practice.BADGES.filter(b => !bGot(b)))
        .slice(0, 6)
        .map(pcBadge),
      pins: pinAll()
        .map(id => {
          const x = pinGet(id);
          return x && { id, name: x[0], picture: x[1], trophy: x[2] === 't' };
        })
        .filter(Boolean),
    };
  },
  s() {
    const s = curStreak();
    const b = Math.floor(Math.max(0, s - 1) / 30) * 30;
    const days = [];
    let name: string;
    let about: string;
    if (app.PCP === null) {
      app.PCP = Math.min(b + 30, pcNextGift(s));
    }
    const d = app.PCP;
    for (let i = b + 1; i <= b + 30; i++) {
      days.push(pcStamp(i, s));
    }
    if (pcGift(d)) {
      name = `Day ${d}: ${DAY.ms[d] ? PGIFT[msType(d)][1] : 'a surprise'}`;
      about = `${pcDays(d - s)} to go. Miss a day and the stamps start again.`;
      if (d <= s) about = DAY.ms[d] ? 'You’ve had this one.' : 'Yours. It opens soon.';
    } else {
      name = `Day ${d}`;
      about = d <= s ? `Stamped. Your best streak is ${pcDays(DAY.best)}.` : 'Hit your daily goal or do the warm-up to get a stamp.';
    }
    return { streak: pcDays(s), days, name, about };
  },
  p() {
    if (app.PCP === null) {
      app.PCP = Math.max(0, parts.practice.BADGES.indexOf(bNext()));
    }
    const all = parts.practice.BADGES.map(pcBadge);
    const b = parts.practice.BADGES[app.PCP];
    return { count: pcCount(), all, open: all[app.PCP], far: bGot(b) ? null : pcFar(b), pinned: pinAll().includes(`b${b[1]}`) };
  },
  t() {
    const t = app.PCAR.trophies(app.PCP);
    return { count: t.n + (t.n === 1 ? ' trophy' : ' trophies'), open: t.i, got: t.got, what: t.what, props: t.props, pinned: pinAll().includes(`t${t.i}`) };
  },
};

export const front = new Screen();
let FRONT: any = null;

export function frontNow() {
  return FRONT;
}

export function pcDraw(enters?: boolean) {
  if (!app.BGOT) {
    app.BGOT = ls('ct_bdg') || [];
  }
  FRONT = { side: app.PCS, career: app.PCAR?.box(), enters, ...FACES[app.PCS]() };
  front.redraw();
}
