/* The strategy card, offered after three failed tries at one table and kept until that table is won. It hangs over the table and shows the whole chart: finding
   the square is left to the player, so nothing lights up */
import * as Rules from '@casino/rules';
import { addSwipe, haptic, motionOff, Screen, sfx } from '@casino/state';
import { act, inPage, ph, play } from './stage.ts';

export const strategy = new Screen();

let OPEN = false;
let TAB = 'H';
export const TABS = [
  ['H', 'Hard'],
  ['S', 'Soft'],
  ['P', 'Pairs'],
];

type Row = [name: string, hand: string];
const HANDS: Record<string, Row[]> = {
  H: [['5-8', '26'], ['9', '27'], ['10', '37'], ['11', '29'], ['12', 'T2'], ['13', 'T3'], ['14', 'T4'], ['15', 'T5'], ['16', 'T6'], ['17+', 'T7']],
  S: [...'23456789'].map(r => [`A,${r}`, `A${r}`]),
  P: [...[...'23456789'].map((r): Row => [`${r},${r}`, r + r]), ['10,10', 'TT'], ['A,A', 'AA']],
};

/* what one square says. Ds: double, or stand where doubling isn't open */
function square(hand: string, up: number) {
  const cards = [...hand].map(r => ({ r, s: '' }));
  const o = Rules.legalMoves(cards, up, Rules.HOUSE_RULES, { dbl: true, split: hand[0] === hand[1] });
  const m = Rules.bestAct(o);
  if (m === 'P') return 'Sp';
  return m === 'D' && o.S > o.H ? 'Ds' : m;
}

const CHARTS: Record<string, { name: string; cells: string[] }[]> = {};

/* each side of the chart is worked out once, on the rules career mode plays by */
export function strategyChart(tab: string) {
  CHARTS[tab] ??= HANDS[tab].map(([name, hand]) => ({ name, cells: Rules.UPS.map(u => square(hand, u)) }));
  return CHARTS[tab];
}

/* what the chart says to do with this hand, in table.ts's letters. Two aces that can't be split aren't on it */
export function strategyMove(cards: { r: string }[], up: number, can: { d?: boolean; p?: boolean }) {
  const { t, soft } = Rules.info(cards);
  let tab = 'H';
  let name = String(t);
  if (t <= 8) name = '5-8';
  if (t >= 17) name = '17+';
  if (soft) {
    tab = 'S';
    name = `A,${t - 11}`;
  }
  if (can.p) {
    const v = Rules.rv(cards[0].r);
    tab = 'P';
    name = v === 1 ? 'A,A' : `${v},${v}`;
  }
  const says = strategyChart(tab).find(r => r.name === name)?.cells[Rules.UPS.indexOf(up)];
  if (says === 'Sp') return 'p';
  if (says === 'Ds') return can.d ? 'd' : 's';
  if (says === 'D') return can.d ? 'd' : 'h';
  return says?.toLowerCase();
}

/* the card as it hangs: null while it is tucked away */
export function strategyNow() {
  const g = play.table;
  if (!OPEN || !g?.card) return null;
  const h = g.hs[g.at] || g.hs[0];
  const you = h && Rules.info(h.c);
  const hand = g.ph === 'play' && you ? { you: (you.soft ? 'soft ' : '') + you.t, dealer: 'TJQK'.includes(g.de[0].r) ? '10' : g.de[0].r } : null;
  return { tab: TAB, rows: strategyChart(TAB), hand };
}

export function strategyShut() {
  if (!OPEN) return;
  OPEN = false;
  strategy.redraw();
}

act.strategy = () => {
  OPEN = !OPEN;
  sfx('deal');
  strategy.redraw();
};

act.side = v => {
  TAB = v;
  strategy.redraw();
};

/* a tap on the table behind puts it away */
ph.addEventListener('click', e => {
  if (OPEN && !(e.target as Element).closest('#strategy,[data-a]')) strategyShut();
});

/* the small card pulls down, or to the left on wide screens as in the app, and the big one swipes away */
(['y', 'x'] as const).forEach(axis => {
  const wide = () => innerWidth > innerHeight;
  addSwipe(ph, {
    axis,
    ok: e => {
      const t = e.target as Element;
      if (play.scene !== 'table' || inPage('#pop')) return false;
      return OPEN ? !!t.closest('#strategy') : !!t.closest('.scd') && (axis === 'y' || wide());
    },
    move: d => {
      const card = inPage('#strategy') as HTMLElement | null;
      if (axis === 'y' && card && !motionOff()) card.style.translate = `0 ${Math.min(0, d)}px`;
    },
    end: d => {
      const card = inPage('#strategy') as HTMLElement | null;
      if (card) card.style.translate = '';
      if (OPEN && axis === 'x') {
        if (Math.abs(d) < 40) return;
        const at = TABS.findIndex(t => t[0] === TAB) + (d < 0 ? 1 : -1);
        if (TABS[at]) act.side(TABS[at][0]);
        return;
      }
      const go = OPEN || axis === 'x' ? d < -40 : d > 24;
      if (!go) return;
      haptic('tap');
      act.strategy();
    },
  });
});
