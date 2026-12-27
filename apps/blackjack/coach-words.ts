/* What the coach says about a move: why it is right, in short or in full, and what each move is worth. */
import { bestAct, dealerDist, Engine, info, isPair, probs, rv, type Moves } from '@casino/rules';
import { app, NAME, SET, sgn, type TableCard, upName, wait } from '@casino/state';

function bustP(u: number): number {
  const k = `${JSON.stringify(app.RULES)}|${u}`;
  if (app.BC[k] === undefined) {
    app.BC[k] = dealerDist(u, app.RULES, app.RULES.peek, probs(app.RULES, [u])).bust;
  }
  return app.BC[k];
}

/* why a move is right: s in short, w in full */
interface Says {
  s: string;
  w: string;
}
/* a decision. up, du: the dealer's card, as a number and in words. bst: the best move. lo: the moves open, with their values. i, t: the hand's total.
   np: the dealer may hold a blackjack nobody has seen. weak: 2 to 6. dn: about the dealer. pv: the card you have a pair of */
interface Spot {
  cards: TableCard[];
  up: number;
  du: string;
  bst: string;
  lo?: Moves;
  i: ReturnType<typeof info>;
  t: number;
  np: boolean;
  weak: boolean;
  dn: string;
  pv: number;
}

function exR(s: string, w: string): Says {
  return { s, w };
}

function exDn(up: number, du: string) {
  if (up >= 2 && up <= 6) return `Dealer ${du} is weak: they must hit to 17 and often bust.`;
  if (up >= 9 || up === 1) return `Dealer ${du} is strong: they often finish on 19 or 20.`;
  return `Dealer ${du} usually finishes on 17 or more.`;
}

function anUp(du: string) {
  return (du === 'Ace' || du === '8' ? 'an ' : 'a ') + du;
}

function exLow(dn: string) {
  return dn.charAt(0).toLowerCase() + dn.slice(1);
}

function exA(X: Spot) {
  if (X.bst === 'P') {
    return exR('Split aces: each one is a great start.', 'Each ace is a great start: any 10, J, Q or K makes 21. Together they’re only a soft 12.');
  }
  if (!X.np) return exR('Hit soft 12.', 'Your soft 12 can’t bust with one card. Take a card.');
  return exR(
    'No-peek: don’t split aces against an Ace.',
    'A dealer blackjack would take both bets, and against an Ace that’s too likely. Hit your soft 12.',
  );
}

function ex8(X: Spot) {
  if (X.bst === 'P') {
    return exR(
      'Split 8s: 16 is the worst hand.',
      '16 is the worst total: too high to hit, too low to win. Two hands starting on 8 can each reach 18.',
    );
  }
  if (X.np) {
    return exR(
      'No-peek: hit 16 instead of splitting.',
      `A dealer blackjack would take both bets. Against ${anUp(X.du)} that’s too risky, so just hit the 16.`,
    );
  }
  if (X.bst === 'S') return exR('Stand on 16 here.', `${X.dn} Let them take the risk.`);
  return exR('Hit 16.', `${X.dn} Standing on 16 usually loses, so take a card.`);
}

function ex10() {
  return exR(
    'Never split 10s: 20 is a winner.',
    '20 is one of the best hands in the game. Splitting throws away a likely win for two uncertain hands.',
  );
}

function ex5(X: Spot) {
  if (X.bst === 'P') return null;
  let end = `Against ${anUp(X.du)}, just hit.`;
  if (X.bst === 'D') {
    end = 'Double it like any 10.';
  }
  if (X.bst !== 'D' && X.lo && X.lo.D === undefined) {
    end = 'You can’t double here, so hit.';
  }
  return exR('Treat 5,5 as 10.', `Two 5s make a strong 10. Splitting leaves two weak hands starting on 5. ${end}`);
}

function ex9(X: Spot) {
  if (X.bst === 'P') {
    return exR(
      'Split 9s: two 9s beat one 18 here.',
      X.weak
        ? `${X.dn} Get twice the money out: 9 is a decent start.`
        : '18 is good but not great against this card. Two hands starting on 9 each have a good chance of 19 or better.',
    );
  }
  if (X.up === 7) {
    return exR('Keep 18: dealer 7 usually makes 17.', 'Dealer 7 most often ends on 17, so your 18 is already a winner. Don’t break it up.');
  }
  return exR('Keep 18 against a strong card.', 'The dealer is strong. Splitting puts more money out when you’re behind; 18 is your best shot.');
}

function ex4(X: Spot) {
  if (X.bst === 'P') {
    return exR(
      'Split 4s only vs 5 or 6.',
      `Only against 5 and 6, the dealer’s weakest cards${app.RULES.das ? ': you can then double if you catch a 6 or 7.' : '.'}`,
    );
  }
  if (X.up === 5 || X.up === 6 || !app.RULES.das) {
    return exR(
      'Hit 8: you can’t bust.',
      `8 can’t bust, and two hands starting on 4 are weak${app.RULES.das ? '' : ' when you can’t double after splitting'}. Just take a card.`,
    );
  }
  return exR('Hit 8: you can’t bust.', '8 can’t bust and splitting 4s only pays against a 5 or 6. Just take a card.');
}

const EXP: Record<number, (X: Spot) => Says | null> = { 1: exA, 8: ex8, 10: ex10, 5: ex5, 9: ex9, 4: ex4 };

function exPair(X: Spot) {
  const f = EXP[X.pv];
  const r = f ? f(X) : null;
  if (r || X.bst !== 'P') return r;
  if (!X.weak) {
    return exR('Split: two hands beat one weak total.', `${X.dn} Your ${X.t} is a poor hand, and each ${X.pv} can grow into 17 or better.`);
  }
  return exR('Split: the dealer is weak.', `${X.dn} Splitting gets more money out on better starts.`);
}

function exD(X: Spot) {
  const t = X.t;
  if (X.i.soft) {
    const stands = t === 18 || (t === 19 && app.RULES.h17 && X.up === 6);
    return exR(
      'Double: soft hand vs weak dealer.',
      `One card can’t bust you, and ${exLow(X.dn)}${stands ? ' Can’t double? Stand.' : ' Get more money in.'}`,
    );
  }
  if (t === 11) {
    return exR(
      'Double 11: one card can make 21.',
      '11 is the best doubling hand: a 10-value card gives you 21 and you can’t bust. Get double money in.',
    );
  }
  if (t === 10) {
    return exR('Double 10: a high card gives 20.', 'Any 10-value card gives you 20, which usually wins. You can’t bust, so get double money in.');
  }
  return exR('Double 9 vs a weak dealer.', `9 can grow strong, and ${exLow(X.dn)} Get more money in.`);
}

function exSoftS(t: number) {
  if (t >= 19) return exR(`Stand: soft ${t} is strong.`, `Soft ${t} already beats most dealer totals. Don’t mess with a good hand.`);
  return exR(
    'Stand on soft 18 here.',
    'Soft 18 beats or ties the dealer’s likely 17 or 18 against this card. Hitting is more likely to make it worse.',
  );
}

function exS(X: Spot) {
  const t = X.t;
  if (X.i.soft) return exSoftS(t);
  if (t >= 19) return exR(`Stand: ${t} is a strong hand.`, `${t} beats most dealer totals, and almost any card would bust you.`);
  if (t >= 17) {
    return exR(
      `Stand: hitting ${t} busts too often.`,
      `Most cards would bust you. ${t} isn’t a great total, but hitting makes it worse far more often than better.`,
    );
  }
  if (!X.weak) {
    return exR('Stand: a close call here.', 'Both choices usually lose here. With these exact cards, standing loses slightly less often.');
  }
  return exR('Stand: let the dealer bust.', `${X.dn} Don’t bust first: let them take the risk.`);
}

function exNp(X: Spot) {
  const two = X.np && X.cards.length === 2;
  if (two && X.t === 11) {
    return exR(
      'No-peek: hit 11, don’t double.',
      `A dealer blackjack would take your double too, and against ${anUp(X.du)} that’s too likely. Just hit.`,
    );
  }
  if (two && X.t === 10 && !X.i.soft) {
    return exR(
      'Hit 10: dealer too strong to double.',
      `Against ${anUp(X.du)}, and with no peek, doubling puts too much at risk. You still can’t bust, so hit.`,
    );
  }
  return null;
}

function exH(X: Spot) {
  const t = X.t;
  const n = exNp(X);
  if (n) return n;
  if (X.i.soft) {
    const now = t === 18 ? `Soft 18 often loses to what ${anUp(X.du)} goes on to make.` : `Soft ${t} isn’t enough to win.`;
    return exR('Hit: soft hands can’t bust.', `${now} You can’t bust with one card, so hit to improve.`);
  }
  if (t <= 11) return exR('Hit: you can’t bust.', 'No card can bust you, so taking one can only help.');
  if (t === 12 && (X.up === 2 || X.up === 3)) {
    return exR('Hit 12 vs 2 or 3.', 'Only 10-value cards bust you, and a 2 or 3 isn’t weak enough to wait on. Take a card.');
  }
  if (X.weak) return exR('Hit: a close call here.', 'The dealer is weak, but with these exact cards hitting wins slightly more often.');
  return exR(`Hit: ${t} won’t win standing.`, `${X.dn} Standing on ${t} usually loses. Hitting loses less often.`);
}

function explain(cards: TableCard[], up: number, bst: string, lo?: Moves) {
  const i = info(cards);
  const du = upName(up);
  const X: Spot = {
    cards,
    up,
    bst,
    lo,
    i,
    t: i.t,
    du,
    np: !app.RULES.peek && (up === 10 || up === 1),
    weak: up >= 2 && up <= 6,
    dn: exDn(up, du),
    pv: rv(cards[0].r),
  };
  if (isPair(cards) && !(lo && lo.P === undefined)) {
    const p = exPair(X);
    if (p) return p;
  }
  if (bst === 'D') return exD(X);
  return bst === 'S' ? exS(X) : exH(X);
}

/* two cards with this hard total, to look it up on the chart */
function twoCards(t: number) {
  const small: Record<number, number[]> = { 9: [2, 7], 10: [3, 7], 11: [2, 9] };
  if (t <= 8) return [2, 6];
  return small[t] || (t >= 17 ? [10, 7] : [10, t - 10]);
}

/* what the chart says, which can differ from the best move for these exact cards */
export function chartBest(cards: TableCard[], up: number) {
  try {
    const i = info(cards);
    let c = twoCards(i.t);
    if (isPair(cards)) c = [rv(cards[0].r), rv(cards[0].r)];
    else if (i.soft && i.t < 21 && i.t >= 13) c = [1, i.t - 11];
    const co = Engine(up, app.RULES, app.RULES.peek, c).options(c);
    let b = bestAct(co);
    if (b === 'D' && cards.length > 2) {
      delete co.D;
      b = bestAct(co);
    }
    return b;
  } catch {
    /* odd hand the chart doesn't cover */
    return null;
  }
}

export function why(cards: TableCard[], up: number, bst: string, lo?: Moves) {
  const e = explain(cards, up, bst, lo);
  const d = SET.detail || 'why';
  if (d === 'short') return e.s;
  if (d === 'maths') {
    return `${e.w} <span style="color:var(--mut)">(Dealer ${upName(up)} busts about ${Math.round(bustP(up) * 100)}%.)</span>`;
  }
  return e.w;
}

export function evMaybe(o: Moves, bst: string, bet: number, mine?: string) {
  return SET.detail === 'maths' ? evList(o, bst, bet, mine) : '';
}

function evList(o: Moves, bst: string, bet: number, mine?: string) {
  let h = '<div class="evs">';
  ['S', 'H', 'D', 'P'].forEach(x => {
    if (o[x] !== undefined) {
      const bold = x === bst ? ' style="font-weight:800"' : '';
      h += `<span${bold}>${NAME[x]}${x === mine ? ' (you)' : ''}</span><span${bold}>${sgn(o[x] * bet)}</span>`;
    }
  });
  return `${h}</div>`;
}
