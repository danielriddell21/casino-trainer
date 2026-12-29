// Snake Eyes: its rules first, without a browser, then the machine in the arcade.
// Run: npm run build:test, then node --test tests/snake-eyes.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {info, WHEEL} from '../packages/rules/rules.js';
import {ARCADE, play, start as app} from './app.mjs';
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

// ---------- the machine
// what a player sees: where the head is, and what lies where, in squares of the felt as it is drawn
const felt = t => t.ev(() => {
  const at = g => g.getAttribute('transform').match(/[\d.]+/g).map(n => (n - 20) / 40);
  const groups = [...document.querySelectorAll('.argame .snk-felt > g')];
  return {
    head: at(groups.at(-1)),
    chips: groups.slice(0, -1).filter(g => !g.matches('.snk-food')).map(at),
    food: groups.filter(g => g.matches('.snk-food')).map(g => ({at: at(g), is: g.textContent.trim()})),
    on: Number(/on (\d+)/.exec(document.querySelector('.snk-ask').textContent)?.[1]),
    total: Number(document.querySelector('.snk-total')?.textContent),
  };
});
const KEY = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]};

// steers with the arrow keys to whatever `wants` picks, round everything else, until `done`
async function drive(t, wants, done, [wide, tall] = [SNAKE_WIDE, SNAKE_TALL]) {
  let way = null;
  for (let i = 0; i < 1500; i++) {
    if (await done()) return;
    const f = await felt(t), goal = f.food.find(x => wants(x.is, f));
    const [x, y] = f.head.map(Math.round);
    const options = Object.entries(KEY).map(([k, [dx, dy]]) => {
      const to = [x + dx, y + dy], hits = o => Math.hypot(o[0] - to[0], o[1] - to[1]) < 0.9;
      const out = to[0] < 0 || to[1] < 0 || to[0] >= wide || to[1] >= tall;
      const far = goal ? Math.abs(goal.at[0] - to[0]) + Math.abs(goal.at[1] - to[1]) : 0;
      return {k, cost: far + (out || f.chips.some(hits) ? 1000 : 0) + (f.food.some(o => o !== goal && hits(o.at)) ? 100 : 0)};
    }).sort((a, b) => a.cost - b.cost);
    if (options[0].k !== way) { way = options[0].k; await t.p.keyboard.press(way); }
    await t.p.waitForTimeout(40);
  }
  assert.fail('it never got there');
}
const score = t => t.ev(() => Number(document.querySelector('.arttl').textContent.replace(',', '')));

test('the machine', async t => {
  const {open, stop} = await app();
  t.after(stop);
  const go = async ({store, ...o}, how) => { const s = await open({...ARCADE, ...store}, o); await play(s, 'snake-eyes', how); return s; };

  await t.test('roulette: it waits for a swipe, the right number pays, and a pause waits for a swipe too', async () => {
    const s = await go({}, {g: 'rl'});
    const before = await felt(s);
    await s.p.waitForTimeout(600);
    assert.deepEqual((await felt(s)).head, before.head, 'nothing moves yet');
    assert.match(await s.p.locator('.snk-hint').textContent(), /Swipe to start/);
    const next = snakeNext(before.on);
    await drive(s, n => Number(n) === next, async () => (await score(s)) > 0);
    assert.equal((await felt(s)).on, next);
    assert.match(await s.p.locator('.arpot').textContent(), /\+£/);
    await s.p.locator('[data-k=arcx]').click();
    await s.p.locator('#xmod [data-k=xclose]').click();
    assert.match(await s.p.locator('.snk-hint').textContent(), /Swipe to carry on/);
    const held = (await felt(s)).head;
    await s.p.waitForTimeout(700);
    assert.deepEqual((await felt(s)).head, held);
    await s.done();
  });

  await t.test('roulette: a wrong number says what was right and goes to Mistakes', async () => {
    const s = await go({}, {g: 'rl'});
    const {on} = await felt(s), next = snakeNext(on);
    await drive(s, n => Number(n) !== next, async () => (await felt(s)).chips.length < 4);
    assert.equal(await s.p.locator('.snk-hint').textContent(), `After ${on} comes ${next}`);
    assert.deepEqual((await s.saved('ct_rqw')).Neighbours, [1, 1, 0]);
    assert.equal(await score(s), 0);
    await s.done();
  });

  await t.test('blackjack sideways: 21 pays, and the wall ends it', async () => {
    const s = await go({size: [852, 393]});
    const value = is => { const r = is.slice(0, -1); return r === 'A' ? 11 : Number(r) || 10; };
    await drive(s, (is, f) => value(is) === 21 - f.total || (f.total === 20 && is.startsWith('A')) || (f.total < 10 && value(is) < 10), async () => (await score(s)) >= 100, [SNAKE_TALL, SNAKE_WIDE]);
    assert.match(await s.p.locator('.snk-hint').textContent(), /21! New hand/);
    const pot = (await s.saved('ct_w')), owed = (await s.saved('ct_arc')).owed;
    assert.ok(owed > 0);
    const {head: [x, y]} = await felt(s);
    for (const k of [x > 6 ? 'ArrowLeft' : 'ArrowRight', y > 4 ? 'ArrowUp' : 'ArrowDown']) await s.p.keyboard.press(k);
    await s.p.locator('#xmod [data-k=arcagain]').waitFor({timeout: 20000});
    assert.ok((await s.saved('ct_w')) >= pot + owed);
    assert.ok((await s.saved('ct_arc')).best['snake-eyes.bj'] >= 100);
    await s.done();
  });

  await t.test('Animations off: the same things to eat are buttons, and nothing moves', async () => {
    for (const g of ['bj', 'rl']) {
      const s = await go({store: {ct_set: {level: 'score', snd: 'off', anim: 'off'}}}, {g});
      const picks = () => s.ev(() => [...document.querySelectorAll('.snk-picks button')].map(b => b.getAttribute('aria-label')));
      assert.equal(await s.p.locator('.snk-felt').count(), 0);
      assert.equal((await picks()).length, 6);
      const now = () => s.ev(() => ({on: Number(/on (\d+)/.exec(document.querySelector('.snk-ask').textContent)?.[1]), total: Number(document.querySelector('.snk-total')?.textContent)}));
      if (g === 'rl') {
        await s.p.locator(`.snk-picks [aria-label="${snakeNext((await now()).on)}"]`).click();
        assert.equal(await score(s), 10);
      }
      // the wrong one every time, until the tail is gone. At blackjack that is the biggest card
      const worth = l => ({A: 1, J: 10, Q: 10, K: 10})[l.slice(0, -1)] ?? Number(l.slice(0, -1));
      for (let i = 0; i < 60 && !(await s.ev(() => app.Arcade.room.run.ended)); i++) {
        const all = await picks(), {on} = await now();
        const wrong = g === 'rl' ? all.find(l => Number(l) !== snakeNext(on)) : all.sort((a, b) => worth(b) - worth(a))[0];
        await s.p.locator(`.snk-picks [aria-label="${wrong}"]`).first().click();
      }
      await s.p.locator('#xmod [data-k=arcagain]').waitFor();
      if (g === 'rl') assert.match(await s.p.locator('#xmod').textContent(), /After \d+ comes \d+/);
      await s.done();
    }
  });

  await t.test('it fits, upright and sideways', async () => {
    for (const size of [[393, 737], [852, 393], [375, 553], [667, 375]]) {
      for (const [g, anim] of [['bj', 'on'], ['rl', 'on'], ['bj', 'off'], ['rl', 'off']]) {
        const s = await go({size, store: {ct_set: {level: 'score', snd: 'off', anim}}}, {g});
        const over = await s.ev(() => {
          const box = document.querySelector('.argame').getBoundingClientRect();
          return [...document.querySelectorAll('.snk :not(defs, defs *)')].filter(e => {
            const r = e.getBoundingClientRect();
            return r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1;
          }).map(e => `${e.tagName} ${e.textContent}`);
        });
        assert.deepEqual(over, [], `${size} ${g} ${anim}`);
        if (process.env.SHOTS) await s.p.screenshot({path: `${process.env.SHOTS}/${size[0]}-${g}-${anim}.png`});
        await s.done();
      }
    }
  });
});
