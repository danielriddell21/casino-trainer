/* The card that hangs from the ? in the header: the blackjack chart with your weak spots, or the roulette payouts and the bet plan. */
import { bestAct, Engine, info, isPair, rv, UPS } from '@casino/rules';
import { $, app, csAt, csDraw, gbp, NAME, parts, RBETS, Screen, SET, upName } from '@casino/state';
import { NAV } from './nav.ts';

export const card = new Screen();
/* one square. v: what a tap picks. t: the letters. look: its classes. missed: how often you got it wrong */
export interface Square {
  v: string;
  t: string;
  look: string;
  missed?: number;
}
interface Row {
  name: string;
  cells: Square[];
}
/* what the space above explains. t: the title. tag, look: the play or the odds beside it, and its colour */
interface Tell {
  t: string;
  tag?: string;
  look?: string;
  html?: string;
}
type Dealt = { r: string; s: string };
/* what each play is worth on average, by its letter */
type Worth = Record<string, number>;
/* a hand to explain. c: its cards. u: what the dealer shows. b: the best play. o: every play */
interface Asked {
  c: Dealt[];
  u: number;
  b: string;
  o?: Worth;
}

let CHART: Row[] = [];
let CARD: { bj?: boolean; tell: Tell; detail?: string; me?: string; sel?: string | null } = { tell: { t: '' } };

/* the chart's rows, and what the rest of the card shows. A square is `me` when it is the hand on the table, and `sel` when it is the one explained */
export function chartNow() {
  return CHART;
}

export function cardNow() {
  return CARD;
}

/* the hand on the table, whoever's turn it is */
function csHand(): Asked | null {
  if (NAV.v === 'play') {
    const y = parts.blackjack.G.seats.find((x: { you?: boolean }) => x.you);
    const cur = parts.blackjack.G.cur;
    const h = cur && y?.hands.includes(cur.h) ? cur.h : y?.hands[0];
    if (
      ['bet', 'done', 'broke'].includes(parts.blackjack.G.phase) ||
      !y ||
      !h ||
      y.sit ||
      h.cards.length < 2 ||
      !parts.blackjack.G.dealer.length ||
      info(h.cards).t > 20
    ) {
      return null;
    }
    if (parts.blackjack.G.phase === 'act' && cur) return { c: h.cards, u: cur.up, b: parts.blackjack.G.best, o: parts.blackjack.G.opts };
    const u = rv(parts.blackjack.G.dealer[0].r);
    const two = h.cards.length === 2;
    const o = parts.blackjack.legal(h.cards, u, { dbl: two && (!h.split || app.RULES.das), split: isPair(h.cards) && y.hands.length < 4 && !h.aces });
    return { c: h.cards, u, b: bestAct(o), o };
  }
  if (NAV.v === 'prac' && app.DR && !parts.practice.PTW && (parts.practice.special() || parts.practice.SETS.bj)) {
    if (parts.practice.PQ.amt === null) {
      parts.practice.PQ.lk = true;
    }
    return { c: app.DR.p, u: rv(app.DR.d.r), b: app.DR.best };
  }
  return null;
}

function csMark(h: Asked) {
  const v = h.c.map(c => rv(c.r));
  const t = v.reduce((a, b) => a + b, 0);
  const ace = v.includes(1) && t + 10 <= 21;
  if (v.length === 2 && v[0] === v[1]) {
    app.CHSEC = 'P';
    return v[0] === 1 ? 'A,A' : `${v[0]},${v[0]}`;
  }
  app.CHSEC = ace ? 'S' : 'H';
  if (ace) return `A,${t - 1}`;
  if (t <= 8) return '5-8';
  return t >= 17 ? '17+' : String(t);
}

const CSTXT: Record<string, [string, string]> = {
  H: ['Hard hands', 'No Ace, or an Ace that has to count as 1.'],
  S: ['Soft hands', 'An Ace counting as 11. One more card can’t bust you.'],
  P: ['Pairs', 'Two cards of the same value.'],
};

/* the space above the chart explains one square: the one you tapped, or your hand if there is one */
function csTell(t: string, b: string, c: Dealt[], u: number, o: Worth): Tell {
  const d = SET.detail || 'why';
  const x =
    d !== 'maths'
      ? ''
      : Object.keys(o)
          .filter(a => a !== b)
          .map(a => `${NAME[a]} ${gbp((o[b] - o[a]) * 10)}`)
          .join(', ');
  return { t: `${t} vs ${upName(u)}`, tag: NAME[b], look: b, html: parts.blackjack.why(c, u, b) + (x ? `<br><b>Cost per £10:</b> ${x}.` : '') };
}

/* the chart itself: worked out again only when the rules, your answers or what is picked in it changed */
export function drawChart() {
  if (!app.chartDirty) return;
  app.chartDirty = false;
  function row(name: string, c: number[], key: string): Row {
    return {
      name,
      cells: UPS.map(u => {
        const E = Engine(u, app.RULES, app.RULES.peek, c);
        const o = E.options(c);
        const b = bestAct(o);
        let t = b;
        if (b === 'D') {
          const vs = c[0] + c[1];
          const a = c[0] === 1 || c[1] === 1;
          const best = a && vs + 10 <= 21 ? vs + 10 : vs;
          t = E.stand(best) > E.hit(vs, a) ? 'Ds' : 'D';
        }
        const sr = parts.practice.SR[`${key}|${u}`];
        const miss = sr && sr.m > 0 && sr.b < 2;
        const picked = app.CHCOL === u ? ' hc' : ' dim';
        const known = parts.practice.mastered(`${key}|${u}`) ? ' ms' : ' um';
        return {
          v: `${name}|${u}|${c.join(',')}`,
          t: t === 'P' ? 'Sp' : t,
          missed: miss ? sr.m : undefined,
          look: `a${t}${miss ? ' miss' : ''}${known}${app.CHCOL ? picked : ''}`,
        };
      }),
    };
  }
  const R: Row[] = [];
  if (app.CHSEC === 'H') {
    R.push(row('5-8', [2, 6], 'H8'));
    [
      [2, 7],
      [3, 7],
      [2, 9],
      [10, 2],
      [10, 3],
      [10, 4],
      [10, 5],
      [10, 6],
    ].forEach(c => {
      R.push(row(String(c[0] + c[1]), c, `H${c[0] + c[1]}`));
    });
    R.push(row('17+', [10, 7], 'H17'));
  } else if (app.CHSEC === 'S') {
    for (let x = 2; x <= 9; x++) R.push(row(`A,${x}`, [1, x], `S${11 + x}`));
  } else {
    for (let x = 2; x <= 10; x++) R.push(row(`${x},${x}`, [x, x], `P${x}`));
    R.push(row('A,A', [1, 1], 'P1'));
  }
  /* one line round each patch of weak spots */
  function weak(r: number, c: number) {
    return R[r]?.cells[c]?.missed;
  }
  R.forEach((q, r) => {
    q.cells.forEach((d, c) => {
      if (weak(r, c)) {
        d.look += ` gm${weak(r - 1, c) ? '' : ' et'}${weak(r + 1, c) ? '' : ' eb'}${weak(r, c - 1) ? '' : ' el'}${weak(r, c + 1) ? '' : ' er'}`;
      }
    });
  });
  CHART = R;
  card.redraw();
}

export function csRender(open?: boolean) {
  const bj = NAV.g === 'bj';
  let tell: Tell | null = null;
  let me = '';
  if (open) {
    app.CSEL = null;
  }
  if (bj) {
    const H = csHand();
    if (open) {
      app.CHCOL = 0;
      if (H) {
        csMark(H);
      }
    }
    app.chartDirty = true;
    if (H) {
      const hu = H.u === 11 ? 1 : H.u;
      const hv = H.c.map(c => rv(c.r));
      me = `${csMark2(H)}|${hu}|`;
      tell = csTell(
        `Your ${parts.blackjack.tl(H.c).toLowerCase().replace('aces', 'Aces')}`,
        H.b,
        H.c,
        hu,
        H.o || Engine(hu, app.RULES, app.RULES.peek, hv).options(hv),
      );
    }
    if (app.CSEL) {
      const p = app.CSEL.split('|');
      const u = +p[1];
      const c = p[2].split(',').map(Number);
      const o = Engine(u, app.RULES, app.RULES.peek, c).options(c);
      tell = csTell(
        (app.CHSEC === 'H' ? 'Hard ' : '') + p[0],
        bestAct(o),
        c.map((x: number, i: number) => ({ r: x === 1 ? 'A' : String(x), s: '♠♥'[i] })),
        u,
        o,
      );
    }
    tell = tell || { t: CSTXT[app.CHSEC][0], html: `${CSTXT[app.CHSEC][1]} Tap a square to see why.` };
  } else {
    if (NAV.v === 'prac' && parts.practice.Q && parts.practice.PQ.amt === null && (parts.practice.special() || parts.practice.SETS.rl)) {
      parts.practice.PQ.lk = true;
    }
    if (open) {
      app.RCSEC = 'pay';
    }
    tell = csBet(RBETS.find(x => x[0] === app.CSEL)) || {
      t: 'Roulette card',
      html:
        (app.RCSEC === 'pay' ? 'Tap a bet to see what £10 wins. ' : '') +
        (SET.partage ? 'Zero gives half back on 1 to 1 bets.' : 'Zero loses every 1 to 1 bet.'),
    };
    if (app.RCSEC === 'plan' && $('rplan').hidden) {
      parts.roulette.renderPlan();
    }
  }
  CARD = { bj, tell, detail: SET.detail || 'why', me, sel: app.CSEL };
  if (bj) {
    drawChart();
  } else {
    card.redraw();
  }
  csModes();
}

function csBet(b?: (typeof RBETS)[number]): Tell | null {
  if (!b || app.RCSEC !== 'pay') return null;
  const em = b[3] === 1;
  const d = SET.detail || 'why';
  const half = em && SET.partage;
  let zero = b[2] < 5 ? 'You can include zero in it.' : 'Zero loses it.';
  if (half) zero = 'If zero lands, you get £5 back.';
  let html = `£10 wins £${b[3] * 10}, and your £10 comes back too.`;
  if (d !== 'short') html += ` It covers ${b[2]} of the 37 numbers. ${zero}`;
  if (d === 'maths') {
    html += `<br>It wins ${((b[2] / 37) * 100).toFixed(1)}% of the time and costs about ${half ? '14p' : '27p'} per £10 on average.`;
  }
  return {
    t: b[1],
    tag: `${b[3]} to 1`,
    look: 'P',
    html,
  };
}

function csMark2(h: Asked) {
  const k = app.CHSEC;
  const l = csMark(h);
  const s = app.CHSEC;
  app.CHSEC = k;
  return s === k ? l : 'none';
}

function csModes() {
  document.querySelectorAll<HTMLElement>('#csmode .cs').forEach(c => {
    csDraw(c, csAt(c));
  });
}
