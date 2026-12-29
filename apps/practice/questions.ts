/* The questions of roulette practice: payouts, odds, the croupier's sums and the called bets. */
import { covers, EVEN, meanRet, PAY, retFor, WHEEL, type Bets } from '@casino/rules';
import { parts, rnd, SET, sgn } from '@casino/state';

/* a question. ans: the right answer. opts: the answers to pick from. kp: typed on the keypad instead. exp: why, and mx: the maths.
   cat: its kind. key: what it is saved under */
export interface Question {
  html: string;
  ans: string;
  exp: string;
  opts?: string[];
  kp?: boolean;
  mx?: string;
  cat?: string;
  key?: string;
  done?: boolean;
}

function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

function qMix() {
  const mr = rnd(10);
  if (mr < 4) return 'pay';
  if (mr < 6) return 'odds';
  return mr < 8 ? 'croup' : 'call';
}

function qOdds(): Question {
  const B = [
    ['a single number (straight)', '2.7%'],
    ['a split (2 numbers)', '5.4%'],
    ['a street (3 numbers)', '8.1%'],
    ['a corner (4 numbers)', '10.8%'],
    ['a six line (6 numbers)', '16.2%'],
    ['a dozen', '32.4%'],
    ['a column', '32.4%'],
    ['red', '48.6%'],
    ['odd', '48.6%'],
    ['19-36', '48.6%'],
  ];
  const x = B[rnd(B.length)];
  const P = [
    ['a single number', '35:1'],
    ['a split', '17:1'],
    ['a street', '11:1'],
    ['a corner', '8:1'],
    ['a six line', '5:1'],
    ['a dozen', '2:1'],
    ['black', '1:1'],
  ];
  if (rnd(2)) {
    const y = P[rnd(P.length)];
    const po = shuffle(['35:1', '17:1', '11:1', '8:1', '5:1', '2:1', '1:1'].filter(v => v !== y[1]))
      .slice(0, 3)
      .concat([y[1]]);
    return { html: `<b>What does ${y[0]} pay?</b>`, opts: shuffle(po), ans: y[1], exp: `A bet on ${y[0]} pays ${y[1]}.` };
  }
  const all = ['2.7%', '5.4%', '8.1%', '10.8%', '16.2%', '32.4%', '48.6%'];
  const oo = shuffle(all.filter(v => v !== x[1]))
    .slice(0, 3)
    .concat([x[1]]);
  return {
    html: `<b>Chance that ${x[0]} wins on one spin?</b>`,
    opts: shuffle(oo),
    ans: x[1],
    exp: `There are 37 pockets including zero. ${x[1]} = numbers covered ÷ 37. Zero is why it's just under the fair odds.`,
  };
}

function qBetKey(t: string) {
  if (t === 'n') return `n${rnd(37)}`;
  if (t === 'd' || t === 'c') return t + (1 + rnd(3));
  return t;
}

function qBets(): Bets {
  const types = ['n', 'n', 'n', 'red', 'black', 'odd', 'even', 'low', 'high', 'd', 'c'];
  const nb = 1 + rnd(3);
  const bets: Record<string, number> = {};
  while (Object.keys(bets).length < nb) {
    const t = types[rnd(types.length)];
    const k = qBetKey(t);
    if (bets[k]) continue;
    if ((t === 'red' && bets.black) || (t === 'black' && bets.red)) continue;
    bets[k] = k.startsWith('n') ? [2, 5, 10][rnd(3)] : [10, 20][rnd(2)];
  }
  return bets;
}

function qLand(bets: Bets) {
  if (rnd(10) < 7) {
    const cand: number[] = [];
    for (let i = 0; i <= 36; i++) {
      if (retFor(bets, i, SET.partage) > 0) {
        cand.push(i);
      }
    }
    return cand.length ? cand[rnd(cand.length)] : rnd(37);
  }
  return rnd(37);
}

function qSpin(): Question {
  const bets = qBets();
  const ks = Object.keys(bets);
  const n = qLand(bets);
  const net = retFor(bets, n, SET.partage) - parts.roulette.rTotal(bets);
  const opts = [net];
  let wonOnly = 0;
  let withStake = 0;
  let p36 = 0;
  ks.forEach(b => {
    const a = bets[b];
    const win = b.startsWith('n') ? +b.slice(1) === n : covers(b, n);
    if (win) {
      const p = b.startsWith('n') ? 35 : PAY[b];
      wonOnly += a * p;
      withStake += a * (p + 1);
      p36 += a * (b.startsWith('n') ? 36 : p);
    } else {
      withStake -= a;
      p36 -= a;
    }
  });
  [wonOnly, withStake, p36, net + 10, net - 10, -net, net + 2].forEach(v => {
    if (!opts.includes(v) && opts.length < 4) opts.push(v);
  });
  const exp = ks
    .map(b => {
      const a = bets[b];
      const win = b.startsWith('n') ? +b.slice(1) === n : covers(b, n);
      const p = b.startsWith('n') ? 35 : PAY[b];
      const hb = !win && n === 0 && SET.partage && EVEN[b];
      return `${parts.roulette.bName(b)}: ${parts.shell.qRes(a, p, win, hb)}`;
    })
    .join('<br>');
  const mean = meanRet(bets, SET.partage);
  const tot = parts.roulette.rTotal(bets);
  const avg = tot - mean;
  const mx =
    `Maths: over all 37 pockets these bets get back £${mean.toFixed(2)} of your £${tot} on average, ` +
    `a loss of £${avg.toFixed(2)} a spin (${((avg / tot) * 100).toFixed(1)}%).`;
  const down = ks.map(b => `<span>£${bets[b]} on ${parts.roulette.bName(b)}</span>`).join('');
  return {
    html:
      `<div class="note" style="margin:0 0 4px">Your bets</div><div class="qbets">${down}</div>` +
      `Ball lands on <span class="ball ${parts.roulette.ncls(n)}">${n}</span>` +
      `<div style="margin-top:10px"><b>What's your result for this spin?</b></div>`,
    opts: shuffle(opts.map(v => sgn(v).replace('.00', ''))),
    ans: sgn(net).replace('.00', ''),
    exp: `${exp}<br><b>Total: ${sgn(net).replace('.00', '')}</b>${parts.shell.qZero(n)}`,
    mx,
  };
}

function qKeySet(q: Question, m: string) {
  const key = m === 'pay' ? 'Spin results' : qShort(q.html.replace(/<[^<>]+>/g, ''));
  q.cat = m;
  q.key = key.charAt(0).toUpperCase() + key.slice(1);
}

/* a new question of this kind */
export function qMake(m: string) {
  const kinds: Record<string, () => Question> = { croup: croupQ, call: callQ, odds: qOdds };
  if (m === 'mix') m = qMix();
  const q = (kinds[m] || qSpin)();
  if (!q.key) qKeySet(q, m);
  return q;
}

/* the drill a saved question comes from, so a mistake is looked for in the right place */
export function qCat(k: string) {
  if (k === 'Spin results') return 'pay';
  if (k === 'Picture bets' || k === 'Check the croupier') return 'croup';
  return / stake$|^Neighbours$|^Sectors$/.test(k) ? 'call' : 'odds';
}

function qShort(t: string) {
  const a = 'What does ';
  const b = ' pay?';
  const c = 'Chance that ';
  const d = ' wins on one spin?';
  if (t.startsWith(a) && t.endsWith(b) && t.length >= a.length + b.length) return `${t.slice(a.length, -b.length)} payout`;
  if (t.startsWith(c) && t.endsWith(d) && t.length >= c.length + d.length) return `${t.slice(c.length, -d.length)} chance`;
  return t;
}

function croupQ(): Question {
  const n = 1 + rnd(36);
  const p = parts.roulette.rcR(n);
  const bets: [bet: string, stake: number, pays: number][] = [];
  const opts: [bet: string, pays: number][] = [[`n${n}`, 35]];
  const nb: number[] = [];
  for (let q = 1; q <= 36; q++) if (parts.roulette.adj(n, q)) nb.push(q);
  if (nb.length) {
    const o = nb[rnd(nb.length)];
    opts.push([`m${Math.min(n, o)}-${Math.max(n, o)}`, 17]);
  }
  const cl = p.c === 2 ? 1 : p.c;
  const rr = p.r < 12 ? p.r : p.r - 1;
  const b0 = 3 * rr - 2 + cl;
  opts.push([`m${[b0, b0 + 1, b0 + 3, b0 + 4].join('-')}`, 8], [`m${[3 * p.r - 2, 3 * p.r - 1, 3 * p.r].join('-')}`, 11]);
  const k = 1 + rnd(3);
  shuffle(opts)
    .slice(0, k)
    .forEach(x => {
      bets.push([x[0], [2, 2, 5, 5, 10][rnd(5)] * (1 + rnd(2)), x[1]]);
    });
  const win = bets.reduce((s, x) => s + x[1] * x[2], 0);
  const check = rnd(10) < 3;
  let paid = 0;
  if (check) paid = rnd(2) ? win : win - [2, 5, 10][rnd(3)];
  const html = `<div class="qbets">${bets
    .map(x => `<span>£${x[1]} ${parts.roulette.bName(x[0])}</span>`)
    .join('')}</div>Ball lands on <span class="ball ${parts.roulette.ncls(n)}">${n}</span>`;
  const sums = bets.map(x => `${parts.roulette.bName(x[0])}: £${x[1]} × ${x[2]} = £${x[1] * x[2]}<br>`);
  const exp =
    `${sums.join('')}` +
    `<b>Winnings: £${win}</b> (your stakes stay on the table).`;
  if (check) {
    return {
      html: `${html}<div style="margin-top:8px"><b>Croupier pays you £${paid}. Right?</b></div>`,
      opts: ['✓ Correct', '✗ Short'],
      ans: paid === win ? '✓ Correct' : '✗ Short',
      exp,
      cat: 'pay',
      key: 'Check the croupier',
    };
  }
  return {
    html: `${html}<div style="margin-top:8px"><b>Winnings you should get?</b></div>`,
    kp: true,
    ans: String(win),
    exp,
    cat: 'pay',
    key: 'Picture bets',
  };
}

function callQ(): Question {
  const t = rnd(4);
  if (t === 0) {
    const C: [string, number][] = [
      ['Voisins du zéro', 9],
      ['Tiers du cylindre', 6],
      ['Orphelins', 5],
      ['Jeu zéro', 4],
      ['Neighbours of a number', 5],
    ];
    const x = C[rnd(C.length)];
    const u = [2, 5][rnd(2)];
    const a = x[1] * u;
    const o = shuffle([a, a + u, a - u, a + 2 * u].filter((v, i, s) => v > 0 && s.indexOf(v) === i)).slice(0, 4);
    if (!o.includes(a)) o[0] = a;
    return {
      html: `<b>${x[0]} at £${u} a chip. Total stake?</b>`,
      opts: shuffle(o).map(v => `£${v}`),
      ans: `£${a}`,
      exp: `${x[0]} uses ${x[1]} chips, so £${u} × ${x[1]} = £${a}.`,
      cat: 'call',
      key: `${x[0]} stake`,
    };
  }
  if (t === 1) {
    const i = rnd(37);
    const n = WHEEL[i];
    const nb = [-2, -1, 0, 1, 2].map(d => WHEEL[(i + d + 37) % 37]);
    const wr = () => {
      const j = rnd(37);
      return [-2, -1, 0, 1, 2].map(d => WHEEL[(j + d + 37) % 37]).join('-');
    };
    const right = nb.join('-');
    const o2 = [right];
    while (o2.length < 4) {
      const w = wr();
      if (!o2.includes(w) && !w.includes(`-${n}-`)) o2.push(w);
    }
    return {
      html: `<b>Neighbours of ${n} (2 each side on the wheel)?</b>`,
      opts: shuffle(o2),
      ans: right,
      exp: `On the wheel ${n} sits between ${nb[1]} and ${nb[3]}. The 5-number bet is ${nb.join(', ')}.`,
      cat: 'call',
      key: 'Neighbours',
    };
  }
  const n2 = rnd(37);
  const sec = secOf(n2);
  return {
    html: `<b>Which sector is ${n2} in?</b>`,
    opts: ['Voisins', 'Tiers', 'Orphelins'],
    ans: sec,
    exp: `${n2} is in ${sec}. Voisins: 22 to 25 round zero. Tiers: 27 to 33 opposite. Orphelins: the two gaps between.`,
    cat: 'call',
    key: 'Sectors',
  };
}

/* the wheel in three: Voisins is 9 pockets one side of zero and 7 the other, Tiers the 12 opposite */
export function secOf(n: number) {
  const at = WHEEL.indexOf(n);
  if (at <= 7 || at >= 28) return 'Voisins';
  return at >= 11 && at <= 22 ? 'Tiers' : 'Orphelins';
}
