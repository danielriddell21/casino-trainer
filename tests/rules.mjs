// The shared rules (rules.js), without a browser.
// Run: node --test tests/rules.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../packages/rules/rules.js';

const HOUSE = {decks: 8, peek: false, h17: false, dbl: 'any', das: true};
const hand = s => s.split(' ').map(x => ({r: x.slice(0, -1), s: x.slice(-1)}));
const move = (vals, up, rules = HOUSE) => R.bestAct(R.Engine(up, rules, rules.peek, vals).options(vals));

test('totals', () => {
  for (const [h, t, soft] of [['A♠ K♠', 21, true], ['A♠ A♥', 12, true], ['A♠ 6♥ 10♦', 17, false], ['T♠ 7♥', 17, false], ['K♠ Q♥ 5♦', 25, false], ['A♠ A♥ 9♦', 21, true]]) {
    const i = R.info(hand(h)); assert.deepEqual([i.t, i.soft], [t, soft], h);
  }
});
test('strategy: the squares everybody knows', () => {
  for (const [v, up, m] of [[[8, 8], 6, 'P'], [[8, 8], 10, 'H'], [[1, 1], 6, 'P'], [[1, 1], 1, 'H'], [[10, 10], 6, 'S'], [[5, 5], 6, 'D'], [[10, 6], 10, 'H'], [[10, 2], 4, 'S'], [[10, 2], 3, 'H'], [[5, 6], 6, 'D'], [[5, 6], 10, 'H'], [[1, 7], 6, 'D'], [[1, 7], 9, 'H'], [[1, 2], 5, 'D']]) assert.equal(move(v, up), m, v + ' against ' + up);
  assert.equal(move([5, 6], 10, {...HOUSE, peek: true}), 'D');
});
test('strategy: the coach says what the chart says, whatever the hand is made of', () => {
  // the square a hand is looked up on, by its hard total or its ace
  const square = c => { const t = c.reduce((m, x) => m + x, 0); if (c.includes(1) && t >= 3 && t <= 11) return [1, t - 1]; if (t <= 8) return [2, 6]; if (t >= 17) return [10, 7]; return {9: [2, 7], 10: [3, 7], 11: [2, 9]}[t] || [10, t - 10]; };
  const hands = [], grow = (c, t) => { if (c.length > 1 && t > 2) hands.push(c); for (let x = c.at(-1) || 1; x <= 10 && t + x <= 20; x++) grow([...c, x], t + x); };
  grow([], 0);
  const wrong = [];
  for (const rules of [HOUSE, {...HOUSE, decks: 6}, {...HOUSE, peek: true}, {...HOUSE, decks: 6, h17: true}]) {
    for (const up of R.UPS) {
      const chart = {};
      for (const c of hands) {
        const sq = square(c), o = R.Engine(up, rules, rules.peek, c).options(c), says = {...(chart[sq] ||= R.Engine(up, rules, rules.peek, sq).options(sq))};
        delete o.P; delete says.P; if (c.length > 2) delete says.D;
        if (R.bestAct(o) !== R.bestAct(says)) wrong.push(`${c} against ${up}, ${JSON.stringify(rules)}`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});
test('without the cards in play, the odds are those of an endless shoe', () => {
  const o = R.Engine(10, HOUSE, false).options([10, 6]), one = R.Engine(10, {...HOUSE, decks: 0}, false, [10, 6]).options([10, 6]);
  assert.equal(R.bestAct(o), 'H'); assert.equal(R.bestAct(one), 'H');
  assert.ok(Math.abs(o.H - one.H) < .01);
});
test('what each result pays', () => {
  for (const [a, d, split, w] of [['A♠ K♠', '9♠ 9♥', false, 1.5], ['A♠ K♠', 'A♥ K♥', false, 0], ['A♠ K♠', '9♠ 9♥', true, 1], ['7♠ 7♥ 7♦', 'A♥ K♥', false, -1], ['K♠ 9♥', 'K♦ 9♦', false, 0], ['K♠ 2♥', 'K♦ 6♦ 9♠', false, 1], ['K♠ 6♥ 9♣', 'K♦ 6♦ 9♠', false, -1], ['K♠ 8♥', 'K♦ 9♦', false, -1]]) assert.equal(R.outcome(hand(a), hand(d), split), w, a + ' against ' + d);
  const stops = [[17, false, true, true], [17, true, true, false], [17, true, false, true], [18, true, true, true], [16, false, false, false]];
  for (const [t, soft, h17, yes] of stops) assert.equal(R.dealerStops(t, soft, h17), yes);
});
test('side bets', () => {
  const s = (k, h) => R.sideRes(k, ...hand(h));
  assert.deepEqual(s('pp', '7♠ 7♠ 2♦'), ['Perfect pair', 25]); assert.deepEqual(s('pp', '7♥ 7♦ 2♦'), ['Coloured pair', 12]); assert.deepEqual(s('pp', '7♥ 7♠ 2♦'), ['Mixed pair', 6]); assert.equal(s('pp', 'K♥ Q♥ 2♦'), null);
  assert.deepEqual(s('t3', 'Q♥ K♥ A♥'), ['Straight flush', 40]); assert.deepEqual(s('t3', '2♥ A♠ 3♥'), ['Straight', 10]); assert.equal(s('t3', 'K♥ A♠ 2♥'), null); assert.deepEqual(s('t3', '4♠ 4♠ 4♠'), ['Suited trips', 100]); assert.deepEqual(s('t3', '4♠ 9♠ J♠'), ['Flush', 5]);
  assert.deepEqual(s('top', '4♠ 4♠ 4♠'), ['Suited trips', 270]); assert.equal(s('top', '4♠ 9♠ J♠'), null);
});
test('roulette: every bet pays the same share over the 37 numbers', () => {
  const over = (k, half) => { let m = 0; for (let n = 0; n <= 36; n++) { m += R.retFor({[k]: 10}, n, half); } return m; };
  for (const k of [...Object.keys(R.PAY), 'n0', 'n36', 'm1-2', 'm1-2-3', 'm0-1-2', 'm1-2-4-5', 'm1-2-3-4-5-6']) assert.equal(over(k, false), 360, k);
  for (const k of Object.keys(R.EVEN)) assert.equal(over(k, true), 365, k);
  assert.equal(over('d1', true), 360);
});
test('the bots play as described', () => {
  const o = {S: -0.5, H: -0.4, D: -0.8}, h = hand('K♠ 6♥');
  assert.equal(R.botPlay('pro', h, o, () => 0), 'H'); assert.equal(R.botPlay('avg', h, o, () => 0.1), 'S'); assert.equal(R.botPlay('avg', h, o, () => 0.9), 'H'); assert.equal(R.botPlay('bad', h, o, () => 0), 'S');
  assert.equal(R.botPlay('bad', hand('K♠ Q♥'), {S: 0.7, H: -0.8, P: 0.1}, () => 0), 'P');
});
test('a shoe holds every card, and the rules know nothing of the screen', () => {
  const s = R.shoeOf(6, n => n - 1); assert.equal(s.length, 312); assert.equal(s.filter(c => c.r === 'A' && c.s === '♠').length, 6);
  assert.doesNotMatch(fs.readFileSync(new URL('../packages/rules/rules.js', import.meta.url), 'utf8').replace(/\/\/.*/g, ''), /document|window|localStorage|Math\.random|WALLET/);
});
test("a table's code: 5 letters or numbers that can't be mixed up", () => {
  for (const code of ['K7PQM', 'BCD23']) assert.ok(R.isCode(code), code);
  for (const code of ['', 'K7PQ', 'K7PQMM', 'k7pqm', 'K7PQA', 'K7PQY', 'K7PQ0', 'K7PQ1', 'K7 QM']) assert.ok(!R.isCode(code), code);
  assert.equal(R.CODE_LETTERS.length, 28);
});
test('the smallest bet: £2 on numbers, £10 outside', () => {
  for (const k of ['n0', 'n36', 'm1-2']) assert.equal(R.leastBet(k), 2, k);
  for (const k of ['red', 'd1', 'low']) assert.equal(R.leastBet(k), 10, k);
});
