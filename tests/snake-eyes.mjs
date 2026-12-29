// Snake Eyes: its rules first, without a browser.
// Run: npm run build:test, then node --test tests/snake-eyes.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {info, WHEEL} from '../packages/rules/rules.js';
import {SNAKE_TALL, SNAKE_WIDE, snakeEat, snakeNext, snakePace, snakeStart, snakeStep, snakeTurn} from '../apps/arcade/snake-eyes/snake.ts';

// the same "luck" every time
const seeded = seed => n => { seed = (seed * 48271) % 2147483647; return seed % n; };
const start = (g, seed = 7) => snakeStart(g, seeded(seed));
const key = at => at.join();
const answer = s => s.food.find(f => (s.g === 'bj' ? info([...s.hand, f.card]).t === 21 : f.n === snakeNext(s.on)));

test('there is always a way to be right, and nothing lies on anything else', () => {
  for (const g of ['bj', 'rl']) {
    for (let seed = 1; seed < 60; seed++) {
      const s = start(g, seed);
      for (let i = 0; i < 40 && !s.over; i++) {
        const need = g === 'rl' || info(s.hand).t >= 10;
        if (need) assert.ok(answer(s), `${g} ${seed}: ${JSON.stringify([s.hand, s.on, s.food])}`);
        assert.equal(s.food.length, 6);
        assert.equal(new Set([...s.food.map(f => key(f.at)), ...s.body.map(key)]).size, 6 + s.body.length);
        assert.equal(new Set(s.food.map(f => f.n ?? f.card.r)).size, 6, 'six different things');
        snakeEat(s, s.food[seed % 3 ? i % 6 : 0]);
        s.over = ''; // carry on: this is about the felt
      }
    }
  }
});

test('blackjack: 21 is right, over is wrong, anything under grows the snake', () => {
  const s = start('bj');
  const give = (hand, r) => { s.hand = hand.map(x => ({r: x, s: '♠'})); return snakeEat(s, Object.assign(s.food[0], {card: {r, s: '♥'}})); };
  assert.equal(give(['8', '4'], '2').what, 'good');
  assert.equal(info(s.hand).t, 14);
  const won = give(['8', '4', '2'], '7');
  assert.deepEqual([won.what, won.hand.length, won.points, s.streak], ['right', 4, 100, 1]);
  assert.equal(s.hand.length, 2, 'a new hand');
  assert.equal(give(['A', '6'], 'K').what, 'good', 'an ace turns back into a 1');
  assert.equal(give(['A', 'A'], '9').what, 'right', 'and one of two still counts 11');
  const long = s.body.length, bust = give(['K', '6'], '9');
  assert.deepEqual([bust.what, s.streak, s.body.length], ['wrong', 0, long - 2]);
  assert.notEqual(info(s.hand).t, 21);
});

test('roulette: once round the wheel in order, and a wrong number leaves you where you were', () => {
  const s = start('rl'), from = s.on, seen = [];
  for (let i = 0; i < 37; i++) { assert.equal(snakeEat(s, answer(s)).what, 'right'); seen.push(s.on); }
  assert.equal(s.on, from);
  assert.deepEqual([...seen].sort((a, b) => a - b), [...WHEEL].sort((a, b) => a - b));
  const bad = snakeEat(s, s.food.find(f => f !== answer(s)));
  assert.deepEqual([bad.what, bad.next, s.on], ['wrong', snakeNext(from), from]);
  assert.equal(snakeNext(17), 34);
  assert.equal(snakeNext(26), 0, 'the wheel is round');
});

test('it only gets quicker while you are right', () => {
  const s = start('rl'), slow = snakePace(s);
  for (let i = 0; i < 5; i++) snakeEat(s, answer(s));
  assert.ok(snakePace(s) < slow);
  snakeEat(s, s.food.find(f => f !== answer(s)));
  assert.equal(snakePace(s), slow);
  s.streak = 500;
  assert.ok(snakePace(s) >= 150);
});

test('two mistakes with a short tail end it', () => {
  const s = start('rl'), wrong = () => snakeEat(s, s.food.find(f => f !== answer(s)));
  wrong(); assert.equal(s.over, '');
  wrong(); assert.equal(s.over, 'short');
});

test('moving: walls, its own tail, and turns that make no sense', () => {
  const s = start('bj'); s.food = [];
  assert.equal(snakeTurn(s, 'down'), false, 'not back on itself');
  assert.equal(snakeTurn(s, 'up'), false, 'already going up');
  assert.ok(snakeTurn(s, 'left') && snakeTurn(s, 'down'));
  assert.equal(snakeTurn(s, 'right'), false, 'two at a time');
  const [x, y] = s.body[0];
  snakeStep(s); snakeStep(s);
  assert.deepEqual(s.body[0], [x - 1, y + 1]);
  snakeTurn(s, 'right');
  assert.equal(snakeStep(s), undefined);
  assert.equal(s.over, 'tail');
  assert.equal(snakeTurn(s, 'up'), false, 'it is over');

  const w = start('bj'); w.food = [];
  for (let i = 0; i < SNAKE_TALL && !w.over; i++) snakeStep(w);
  assert.deepEqual([w.over, w.body[0]], ['wall', [Math.floor(SNAKE_WIDE / 2), 0]]);
});

test('it may follow the end of its own tail, and grows by one for each thing eaten', () => {
  const s = start('bj'); s.food = [];
  s.body = [[1, 1], [1, 2], [2, 2], [2, 1]]; s.way = 'up'; s.turns = ['right'];
  assert.equal(snakeStep(s), undefined);
  assert.equal(s.over, '', 'the tail moved out of the way');
  s.food = [{id: 1, at: [2, 0], card: {r: '2', s: '♠'}}]; s.hand = [{r: '5', s: '♠'}, {r: '4', s: '♥'}]; s.turns = ['up'];
  assert.equal(snakeEat(s, snakeStep(s)).what, 'good');
  snakeStep(s); // off the top
  assert.equal(s.over, 'wall');
  assert.equal(s.grow, 1);
});
