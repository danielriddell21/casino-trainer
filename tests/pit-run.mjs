// Pit Run: the lanes, what a right and a wrong one do, being caught, and the same game with Animations off. Run: node --test tests/pit-run.mjs
import test, {describe} from 'node:test';
import assert from 'node:assert/strict';
import {ARCADE, play, start, touches} from './app.mjs';

const {open, stop} = await start();
test.after(stop);
const enter = async (more = {}, how = {}, opts = {}) => { const t = await open({...ARCADE, ct_pb: {storm: 15}, ...more}, opts); await play(t, 'pit-run', how); return t; };
const lane = t => t.ev(() => [...document.querySelectorAll('.pitways button')].findIndex(b => b.classList.contains('on')));
/* goes to a right or a wrong lane, waits for the gate, and says what came of it */
const gate = async (t, ok) => {
  const n = await t.ev(ok => {
    const {run} = app.Arcade.room, q = run.last;
    document.querySelectorAll('.pitways button')[q.answers.findIndex(a => a.right === ok)].click();
    window.__q = q;
    return run.right;
  }, ok);
  await t.until(() => window.__q.done);
  const r = await t.ev(() => ({right: app.Arcade.room.run.right, ended: app.Arcade.room.run.ended}));
  assert.equal(r.right, n + (ok ? 1 : 0));
  return r;
};

describe('Pit Run', {concurrency: 4}, () => {
  test('swipes, keys, taps and the buttons all change lane', async () => {
    const t = await enter();
    const finger = await touches(t.p);
    const swipe = async (...xs) => {
      await finger('touchStart', 200, 500);
      for (const x of xs) await finger('touchMove', x, 505);
      await finger('touchEnd');
    };
    assert.equal(await lane(t), 1);
    await swipe(170); assert.equal(await lane(t), 0);
    await swipe(160, 120, 80); assert.equal(await lane(t), 0, 'there is no lane further left');
    await swipe(230, 260, 300); assert.equal(await lane(t), 1, 'one long swipe is one lane');
    await swipe(230, 200); assert.equal(await lane(t), 1, 'there and back without lifting');
    await finger('touchStart', 200, 500);
    await finger('touchMove', 190, 505);
    await finger('touchCancel');
    assert.equal(await lane(t), 1, 'the phone took the finger away');
    await swipe(170); await swipe(230); assert.equal(await lane(t), 1, 'and the next swipe is heard');
    await t.p.keyboard.press('ArrowRight'); assert.equal(await lane(t), 2);
    await t.p.keyboard.press('ArrowUp'); assert.equal(await lane(t), 2);
    await t.p.touchscreen.tap(60, 600); assert.equal(await lane(t), 0);
    await t.p.locator('.pitways button').nth(1).click(); assert.equal(await lane(t), 1);
    await t.done();
  });

  for (const g of ['bj', 'rl']) {
    test(`right lanes pay and go faster, two wrong ones are the end (${g})`, async () => {
      const t = await enter({}, {g, fast: true});
      for (let i = 0; i < 3; i++) await gate(t, true);
      assert.equal(await t.ev(() => app.Arcade.room.run.coins), 6);
      assert.ok(await t.ev(() => app.Arcade.room.run.score) >= 300);
      assert.equal((await gate(t, false)).ended, false);
      assert.match(await t.text('.pitboss'), /Mind the carpet!/);
      for (let i = 0; i < 3; i++) await gate(t, true);
      await t.p.locator('.pitboss', {hasText: 'lost me'}).waitFor();
      assert.equal((await gate(t, false)).ended, false, '3 right in a row and he starts again');
      await gate(t, true);
      assert.equal((await gate(t, false)).ended, true);
      await t.p.locator('.pitboss', {hasText: 'Got you!'}).waitFor();
      await t.p.waitForSelector('[data-k=arcagain]:visible');
      assert.match(await t.popup(), /7 right · \+£14/);
      assert.equal(await t.ev(() => WALLET), 514);
      await t.done();
    });
  }

  test('a pause stops the gates, and coins on the way are points', async () => {
    const t = await enter({}, {fast: true, dice: [1, 5, 2, 7, 3, 0, 4, 9]});
    await t.p.keyboard.press('Escape');
    const before = await t.ev(() => app.Arcade.room.run.score);
    await t.p.waitForTimeout(900);
    assert.deepEqual(await t.ev(() => [app.Arcade.room.run.score, app.Arcade.room.run.last.done]), [before, false]);
    await t.p.locator('#xmod [data-k=xclose]').click();
    for (const at of [0, 1, 2, 0, 1, 2]) {
      await t.ev(at => document.querySelectorAll('.pitways button')[at].click(), at);
      await t.p.waitForTimeout(150);
    }
    await t.until(() => app.Arcade.room.run.score % 100 > 0);
    await t.done();
  });

  test('with Animations off nothing runs: one question at a time, by the same rule', async () => {
    const t = await enter({ct_set: {level: 'score', snd: 'off', anim: 'off'}});
    assert.equal(await t.p.locator('.pit canvas').count(), 0);
    const say = async ok => {
      await t.ev(ok => document.querySelectorAll('.pitways button')[app.Arcade.room.run.last.answers.findIndex(a => a.right === ok)].click(), ok);
      return t.text('.pitboss');
    };
    const next = () => t.p.locator('.pitnext button').click();
    assert.match(await say(true), /That’s right/);
    await say(false);
    assert.equal(await t.ev(() => app.Arcade.room.run.right), 1, 'a question is answered once');
    await next();
    assert.match(await say(false), /Mind the carpet!/);
    for (let i = 0; i < 3; i++) { await next(); await say(true); }
    await next();
    assert.match(await say(false), /Mind the carpet!/);
    await next();
    assert.match(await say(false), /Got you!/);
    await t.p.waitForSelector('[data-k=arcagain]:visible');
    assert.match(await t.popup(), /Pit Run: 400/);
    await t.done();
  });

  for (const [size, set] of [[[320, 568], {}], [[852, 393], {}], [[393, 737], {anim: 'off', text: 'large'}], [[852, 393], {anim: 'off'}], [[1180, 820], {}]]) {
    test(`the question and its lanes fit at ${size.join(' by ')}${set.anim ? ', Animations off' : ''}`, async () => {
      const t = await enter({ct_set: {level: 'score', snd: 'off', ...set}}, {g: 'rl'}, {size});
      const out = await t.ev(([w, h]) => {
        const bad = [];
        for (const e of document.querySelectorAll('.pitask, .pitask p, .pitways button')) {
          const r = e.getBoundingClientRect();
          if (r.left < 0 || r.top < 0 || r.right > w || r.bottom > h || e.scrollWidth > e.clientWidth) bad.push(`${e.className} ${e.textContent}`);
        }
        return bad;
      }, size);
      assert.deepEqual(out, []);
      await t.done();
    });
  }
});
