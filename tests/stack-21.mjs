// Stack 21: its rules without a browser (what a drop does, what falls next, how a run ends), then the machine as it is played.
// Run: node --test tests/stack-21.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCADE, play, start} from './app.mjs';
import * as S from '../apps/arcade/stack-21/stack.ts';

/* the same run every time */
const seeded = (n = 7) => k => { n = (n * 16807) % 2147483647; return n % k; };
const game = (kind, seed) => S.stackNew(kind, seeded(seed));
/* these fall next, before anything else */
const cards = (s, ranks) => s.next.unshift(...ranks.split(' ').map((r, i) => ({id: 1000 + i, card: {r, s: '♠'}})));
const chips = (s, ...worth) => s.next.unshift(...worth.map((chip, i) => ({id: 1000 + i, chip})));

test('blackjack: exactly 21 clears the column, an ace is 1 or 11, and over 21 locks it', () => {
  const s = game('bj');
  cards(s, 'K A 5 5 A 9 6 7');
  assert.deepEqual([S.stackDrop(s, 0), S.stackDrop(s, 0)], ['placed', 'cleared']);
  assert.equal(s.columns[0].pieces.length, 0);
  for (const want of ['placed', 'placed', 'cleared']) assert.equal(S.stackDrop(s, 1), want);
  assert.deepEqual([s.cleared, s.row, S.rowPoints(s)], [2, 2, 120]);
  S.stackDrop(s, 2); S.stackDrop(s, 2);
  assert.equal(S.columnTotal(s.columns[2]), 15);
  assert.equal(S.stackDrop(s, 2), 'locked');
  assert.deepEqual([s.row, s.over, S.stackDrop(s, 2)], [0, false, 'refused']);
});
test('a pile that reaches the line locks, unless its last piece finishes it', () => {
  const a = game('bj'), b = game('bj');
  cards(a, '2 2 2 2 2 2'); cards(b, '2 2 2 2 3 10');
  for (let i = 0; i < 5; i++) { assert.equal(S.stackDrop(a, 0), 'placed'); assert.equal(S.stackDrop(b, 0), 'placed'); }
  assert.deepEqual([S.stackDrop(a, 0), S.stackDrop(b, 0)], ['locked', 'cleared']);
});
test('roulette: a win is built to the pound, then the column takes a new bet', () => {
  const s = game('rl');
  s.columns[3].win = {name: 'a six line', stake: 5, pays: 5};
  s.columns[4].win = {name: 'a six line', stake: 5, pays: 5};
  chips(s, 10, 10, 5, 25, 2);
  assert.deepEqual([S.stackDrop(s, 3), S.stackDrop(s, 3), S.stackDrop(s, 3)], ['placed', 'placed', 'cleared']);
  assert.ok(s.columns[3].win && !s.columns[3].pieces.length);
  assert.equal(S.stackDrop(s, 4), 'cleared');
  s.columns[0].win = {name: 'a six line', stake: 5, pays: 5};
  chips(s, 100);
  assert.equal(S.stackDrop(s, 0), 'locked');
});
test('five locked columns end the run', () => {
  const s = game('bj');
  cards(s, Array(15).fill('K').join(' '));
  for (let c = 0; c < 5; c++) {
    assert.equal(S.openColumn(s, c), c);
    for (let i = 0; i < 3; i++) S.stackDrop(s, c);
    assert.equal(s.over, c === 4);
  }
  assert.deepEqual([S.stackDrop(s, 0), S.openColumn(s, 2)], ['refused', -1]);
});
test('a locked column is stepped over, the way the player is going first', () => {
  const s = game('bj');
  s.columns[2].locked = true;
  assert.deepEqual([S.openColumn(s, 2, 1), S.openColumn(s, 2, -1)], [3, 1]);
  s.columns[3].locked = s.columns[4].locked = true;
  assert.equal(S.openColumn(s, 4, 1), 1);
});
test('it speeds up only while the player is right', () => {
  const s = game('bj');
  assert.equal(S.fallTime(s), 7);
  s.row = 5; assert.ok(S.fallTime(s) < 7 && S.fallTime(s) > 5);
  s.row = 99; assert.deepEqual([S.fallTime(s), S.rowPoints(s)], [2, 200]);
});
test('the chip that falls can always finish an open column, or bring it closer', () => {
  const fine = left => left === 0 || left === 2 || left >= 4;
  for (let seed = 1; seed <= 200; seed++) {
    const s = game('rl', seed);
    for (let i = 0; i < 40; i++) {
      const at = S.openColumn(s, i % 5);
      if (at < 0) break;
      S.stackDrop(s, at);
      const left = s.columns.filter(c => !c.locked).map(c => S.winAmount(c.win) - S.columnTotal(c)).filter(fine);
      if (left.length) assert.ok(left.some(l => fine(l - s.next.at(-1).chip)), `seed ${seed}, drop ${i}`);
    }
  }
});

/* ---- on the machine */
const app = await start();
test.after(app.stop);
const SMALL = [393, 737], WIDE = [852, 393];
const open = async (g, {size, dice, ...set} = {}) => {
  const t = await app.open({...ARCADE, ct_set: {level: 'score', snd: 'off', ...set}}, {size});
  await play(t, 'stack-21', {g, dice});
  const {p} = t;
  const well = await p.locator('.s21-well').boundingBox();
  const x = c => well.x + well.width * (c + .5) / 5, y = well.y + well.height * .4;
  return {
    ...t,
    drag: async c => { const on = await t.ev(() => [...document.querySelectorAll('.s21-col')].findIndex(e => e.classList.contains('on'))); await p.mouse.move(x(on), y); await p.mouse.down(); await p.mouse.move(x(c) + 1, y, {steps: 3}); await p.mouse.up(); },
    tap: () => p.mouse.click(x(2), y),
    on: () => t.ev(() => [...document.querySelectorAll('.s21-col')].findIndex(e => e.classList.contains('on'))),
    feet: () => p.locator('.s21-foot b').allInnerTexts(),
    run: () => t.ev(() => { const r = app.Arcade.room.run; return r && {score: r.score, right: r.right, coins: r.coins, ended: r.ended, missed: r.missed}; }),
    fits: () => t.ev(() => { const box = document.querySelector('.argame').getBoundingClientRect(); return [...document.querySelectorAll('.s21-ask, .s21-ask *, .s21-well, .s21-foot *')].every(e => { const r = e.getBoundingClientRect(); return r.left >= box.left && r.right <= box.right + .5 && r.top >= box.top && r.bottom <= box.bottom + .5; }); }),
  };
};
/* what falls, from what is on the page */
const falling = t => t.p.locator('.s21-at.falls').innerText();

for (const [g, size] of [['bj', SMALL], ['rl', SMALL], ['bj', WIDE], ['rl', WIDE]]) {
  test(`${g}, ${size[0]} wide: drag to a column, tap to drop, and lock all five to end the run`, {timeout: 60000}, async () => {
    const t = await open(g, {size, anim: 'fast'});
    assert.ok(await t.fits());
    await t.drag(4); assert.equal(await t.on(), 4);
    await t.drag(0); assert.equal(await t.on(), 0);
    const first = await falling(t);
    assert.deepEqual(await t.feet(), g === 'bj' ? ['0', '0', '0', '0', '0'] : ['£0', '£0', '£0', '£0', '£0']);
    await t.tap();
    assert.ok(first && !/^£?0$/.test((await t.feet())[0]));
    for (let i = 0; i < 150 && !(await t.run()).ended; i++) await t.tap();
    assert.ok(await t.fits(), 'the words still fit when columns are locked');
    assert.equal(await t.p.locator('.s21-lock').count(), 5);
    await t.p.locator('#xmod [data-k=arcagain]').waitFor();
    if (g === 'rl') assert.ok((await t.run()).missed.every(m => /^£\d+ on a .+ is £\d+$/.test(m)));
    await t.p.locator('#xmod [data-k=arcagain]').click();
    await t.until(() => !app.Arcade.room.run.ended);
    await t.done();
  });
}
test('the arrow keys move it, Down and Space drop it, and a pause holds it still', {timeout: 60000}, async () => {
  const t = await open('bj');
  const y = () => t.ev(() => document.querySelector('.s21-at.falls').getBoundingClientRect().top);
  await t.p.keyboard.press('ArrowLeft'); await t.p.keyboard.press('ArrowLeft'); await t.p.keyboard.press('ArrowLeft');
  assert.equal(await t.on(), 0);
  await t.p.keyboard.press('ArrowDown'); assert.notEqual((await t.feet())[0], '0');
  await t.p.keyboard.press('ArrowRight'); assert.equal(await t.on(), 1);
  await t.p.keyboard.press('Space'); assert.notEqual((await t.feet())[1], '0');
  const from = await y(); await t.until(from => document.querySelector('.s21-at.falls').getBoundingClientRect().top > from + 5, from);
  await t.p.locator('.arx').click();
  const held = await y(); await t.p.waitForTimeout(400);
  assert.equal(await y(), held);
  await t.p.keyboard.press('ArrowLeft'); assert.equal(await t.on(), 1);
  await t.done();
});
test('a card left alone falls into its column by itself', {timeout: 60000}, async () => {
  const t = await open('bj');
  await t.until(() => document.querySelectorAll('.s21-foot b')[2].textContent !== '0');
  await t.done();
});
test('Animations off: nothing falls, and the card waits for the player', {timeout: 60000}, async () => {
  const t = await open('bj', {anim: 'off'});
  await t.p.waitForTimeout(1500);
  assert.deepEqual(await t.feet(), ['0', '0', '0', '0', '0']);
  await t.drag(3); await t.tap();
  assert.notEqual((await t.feet())[3], '0');
  await t.done();
});
test('a finished column pays, and a win built too high goes to Mistakes', {timeout: 60000}, async () => {
  const t = await open('rl', {anim: 'off'});
  for (let i = 0; i < 400 && !(await t.run()).ended; i++) {
    const chip = Number((await falling(t)).slice(1));
    const left = await t.ev(() => [...document.querySelectorAll('.s21-col')].map(c => c.classList.contains('locked') ? -1 : c.querySelector('small').textContent.match(/\d+/) - c.querySelector('b').textContent.slice(1)));
    /* finish three, then go over on purpose */
    const good = (await t.run()).right < 3 && left.findIndex(l => l === chip || l - chip === 2 || l - chip >= 4);
    const at = good !== false && good >= 0 ? good : left.findIndex(l => l >= 0);
    if (await t.on() !== at) await t.drag(at);
    await t.tap();
  }
  const run = await t.run();
  assert.ok(run.ended && run.right >= 3 && run.score >= 300 && run.coins > 0 && run.missed.length > 0);
  const wrong = await t.saved('ct_rqw');
  assert.ok(Object.keys(wrong).some(k => /^A .+ payout$/.test(k) && wrong[k][1] > 0));
  await t.done();
});
