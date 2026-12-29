// Loose Chip in the arcade: every jump and roll is the right move or the wrong one, coins scatter and can be caught, and the run ends with none left.
// node --test tests/loose-chip.mjs, after npm run build:test
import assert from 'node:assert/strict';
import {after, before, describe, test} from 'node:test';
import {ARCADE, play, start, touches} from './app.mjs';

let app;
before(async () => { app = await start(); });
after(() => app.stop());

const SIDEWAYS = [852, 393];
async function open(g, {store = {}, ...more} = {}) {
  const t = await app.open({...ARCADE, ...store}, more);
  await play(t, 'loose-chip', {g});
  await t.p.waitForSelector('.lcask');
  t.run = () => t.ev(() => { const {right, score, coins, ended, missed} = globalThis.app.Arcade.room.run; return {right, score, coins, ended, missed}; });
  t.line = () => t.p.locator('.lcsay').innerText();
  /* the hand on screen, and its best move */
  t.best = () => t.ev(() => {
    const [mine, up] = [...document.querySelectorAll('.lcask .arcs')].map(s => [...s.querySelectorAll('b')].map(b => rv(b.textContent)));
    return bestAct(Engine(up[0], app.RULES, app.RULES.peek, mine).options(mine));
  });
  t.pair = () => t.line().then(s => s.includes('fork'));
  t.asking = () => t.until(() => /^(Tap|Jump)/.test(document.querySelector('.lcsay').textContent));
  t.answered = () => t.until(() => document.querySelector('.lcsay').matches('.good,.bad'));
  const {width, height} = t.p.viewportSize(), x = width * 0.6, y = height * 0.55, touch = await touches(t.p);
  t.jump = async () => { await touch('touchStart', x, y); await touch('touchEnd'); };
  t.duck = async () => { await touch('touchStart', x, y); await touch('touchMove', x, y + 40); await touch('touchEnd'); };
  t.move = async m => {
    if (await t.pair()) {
      if (m === 'P') return t.jump();
      await t.duck();
      await t.p.waitForTimeout(450); /* past the fork */
    }
    if (m === 'S') return t.duck();
    await t.jump();
    if (m === 'D') await t.jump();
  };
  /* answers what is asked, right or wrong, and says how it went */
  t.answer = async right => {
    await t.asking();
    const best = await t.best();
    const wrong = best === 'S' ? 'H' : 'S';
    await t.move(right ? best : wrong);
    await t.answered();
    return best;
  };
  return t;
}

describe('Loose Chip', {concurrency: 4}, () => {
  test('blackjack: every move is made with the body, and pays', async () => {
    const t = await open('bj'), seen = new Set();
    for (let i = 0; i < 12; i++) {
      seen.add(await t.answer(true));
      assert.equal((await t.run()).right, i + 1, await t.line());
    }
    const run = await t.run();
    assert.equal(run.coins, 24);
    assert.ok(run.score > 1200);
    assert.ok(seen.size > 1);
    await t.done();
  });

  test('a double and a split', async () => {
    for (const [m, cards, up] of [['D', ['6', '5'], '6'], ['P', ['8', '8'], '6']]) {
      const t = await open('bj');
      /* the same hand for ever after the first */
      await t.ev(([cards, up]) => {
        const run = globalThis.app.Arcade.room.run, ask = run.ask.bind(run);
        run.ask = () => ask({cards: cards.map(r => ({r, s: '♠'})), up: {r: up, s: '♥'}});
        run.hit = q => ({cards: [...q.cards, {r: '9', s: '♣'}], ask: null});
      }, [cards, up]);
      await t.answer(true);
      await t.asking();
      assert.equal(await t.best(), m);
      await t.answer(true);
      assert.equal((await t.run()).right, 2);
      await t.done();
    }
  });

  test('a mistake scatters the coins, jumping catches some, and a mistake with none ends it', async () => {
    const t = await open('bj');
    for (let i = 0; i < 4; i++) await t.answer(true);
    await t.answer(false);
    assert.match(await t.line(), /Grab your coins!$/);
    assert.equal((await t.run()).coins, 0);
    for (let i = 0; i < 12; i++) {
      await t.jump();
      await t.p.waitForTimeout(260);
    }
    await t.asking();
    const {coins} = await t.run();
    assert.ok(coins > 0 && coins <= 8, `caught ${coins}`);
    /* nothing caught this time */
    await t.answer(false);
    await t.asking();
    assert.equal((await t.run()).coins, 0);
    await t.answer(false);
    assert.match(await t.line(), /No coins left to lose$/);
    await t.p.locator('#xmod .xb', {hasText: 'Loose Chip'}).waitFor();
    assert.equal((await t.saved('ct_arc')).owed, 0);
    await t.done();
  });

  test('the first mistake of all ends nothing, and standing still is a stand', async () => {
    const t = await open('bj', {store: {ct_arc: {...ARCADE.ct_arc}}});
    await t.ev(() => {
      const run = globalThis.app.Arcade.room.run, ask = run.ask.bind(run);
      run.ask = () => ask({cards: [{r: '6', s: '♠'}, {r: '5', s: '♠'}], up: {r: '6', s: '♥'}});
    });
    await t.answer(false);
    await t.asking();
    await t.answered(); /* nobody touched it */
    const run = await t.run();
    assert.equal(run.ended, false);
    assert.ok(run.missed.includes('11 against a 6: double'));
    await t.done();
  });

  test('roulette: jump for yes and roll under for no', async () => {
    const t = await open('rl');
    await t.ev(() => {
      const run = globalThis.app.Arcade.room.run, ask = run.ask.bind(run);
      run.ask = want => { window.q = ask(want); return window.q; };
    });
    await t.answered(); /* the first one, whatever it was */
    const before = (await t.run()).right;
    for (let i = 1; i <= 6; i++) {
      await t.until(n => window.q && !window.q.done && window.q.lead === document.querySelector('.lcask b').textContent && document.querySelector('.lcsay').textContent.startsWith('Tap'), i);
      const yes = await t.ev(() => window.q.answers.find(a => a.v === 'yes').right);
      if (yes) await t.jump(); else await t.duck();
      await t.answered();
      assert.equal((await t.run()).right, before + i);
    }
    await t.done();
  });

  for (const anim of ['on', 'off']) {
    test(`the cabinet plays by itself, and stands still with Animations off: ${anim}`, async () => {
      const t = await app.open({...ARCADE, ct_set: {level: 'score', snd: 'off', anim}});
      await t.ev(() => arcadeOpen('loose-chip'));
      const look = () => t.ev(() => document.querySelector('.arfront canvas').toDataURL());
      await t.p.waitForTimeout(900);
      const first = await look();
      await t.p.waitForTimeout(anim === 'on' ? 9000 : 600);
      assert.equal(await look() === first, anim === 'off');
      await t.done();
    });
  }

  test('sideways it fits, and the arrow keys play it', async () => {
    const t = await open('bj', {size: SIDEWAYS});
    await t.asking();
    const best = await t.best(), split = await t.pair();
    if (split && best !== 'P') { await t.p.keyboard.press('ArrowDown'); await t.p.waitForTimeout(450); }
    await t.p.keyboard.press(best === 'S' ? 'ArrowDown' : 'ArrowUp');
    if (best === 'D') await t.p.keyboard.press('ArrowUp');
    await t.answered();
    assert.equal((await t.run()).right, 1);
    const boxes = await t.ev(() => ['.lcask', '.lcsay'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    assert.deepEqual(boxes, [true, true]);
    await t.done();
  });

  for (const g of ['bj', 'rl']) {
    test(`Animations off, ${g}: one question at a time, with buttons`, async () => {
      const t = await open(g, {store: {ct_set: {level: 'score', snd: 'off', anim: 'off'}}});
      await t.ev(() => {
        const run = globalThis.app.Arcade.room.run, ask = run.ask.bind(run);
        run.ask = want => { window.q = ask(want); return window.q; };
        run.hit = q => ({cards: [...q.cards, {r: '9', s: '♣'}], ask: null}); /* a new hand each time, so q is the one on screen */
      });
      const next = () => t.p.locator('.lcfoot .btn').click();
      await t.p.locator('.lcways button').first().click();
      await next();
      const pick = async right => {
        const v = await t.ev(right => window.q.answers.find(a => a.right === right).v, right);
        await t.p.locator(`.lcways [data-v="${v}"]`).click();
      };
      while ((await t.run()).coins < 8) {
        await pick(true);
        if (await t.ev(() => globalThis.app.Arcade.room.run.coins < 8)) await next();
      }
      const {coins} = await t.run();
      await next();
      await pick(false);
      assert.equal((await t.run()).coins, Math.floor(coins / 2), 'half of them stay');
      for (let i = 0; i < 6 && !(await t.run()).ended; i++) { await next(); await pick(false); }
      assert.equal((await t.run()).ended, true);
      await t.done();
    });
  }
});
