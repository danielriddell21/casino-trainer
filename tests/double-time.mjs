// Double Time: the song's own rules with no browser, then the machine itself in both games, upright and sideways, with sound off and with Animations off.
// Run: npm run build:test, then node --test tests/double-time.mjs
import test, {after, before, describe} from 'node:test';
import assert from 'node:assert/strict';
import {ARCADE, play, start as launch, STORE} from './app.mjs';
import {band, doubled, finished, nextUp, place, start, step, tap, times} from '../apps/arcade/double-time/song.ts';
const FRAME = 1 / 60;
const songOf = (still = false) => {
  let made = 0;
  const tune = start(still), ask = () => made++;
  step(tune, 0, ask);
  const until = off => { while ((tune.at - nextUp(tune).beat) * 60 / tune.bpm < off) if (step(tune, FRAME, ask)) return; }; // seconds from the line
  const play = (off, right = true) => { until(off); return tap(tune, () => right); };
  return {tune, ask, until, play};
};

test('a tap is worth more the nearer it is to the beat', () => {
  for (const [off, grade] of [[0, 'perfect'], [-0.18, 'good'], [0.18, 'good'], [-0.5, 'right'], [0.28, 'right']]) assert.equal(songOf().play(off).grade, grade, `${off} s`);
});

test('a tap long before the line, or a double tap, answers nothing', () => {
  const s = songOf();
  assert.equal(s.play(-2), undefined);
  assert.ok(s.play(0));
  assert.equal(tap(s.tune, () => false), undefined);
  assert.deepEqual([s.tune.right, s.tune.wrong, s.tune.lives], [1, 0, 3]);
});

test('a question nobody answers is missed, once, and three mistakes end the song', () => {
  const {tune, ask, play} = songOf(), missed = [];
  while (missed.length < 2) { const m = step(tune, FRAME, ask); if (m) missed.push(m); }
  assert.deepEqual(missed.map(m => [m.ask, m.grade]), [[0, 'missed'], [1, 'missed']]);
  assert.equal(tune.lives, 1);
  assert.equal(play(0, false).grade, 'wrong');
  assert.ok(finished(tune));
  const at = tune.at;
  step(tune, FRAME, ask);
  assert.equal(tune.at, at, 'the song has stopped');
  assert.equal(tap(tune, () => true), undefined);
});

test('it speeds up only while the player is right, up to a limit, and a mistake slows it down', () => {
  const {tune, play} = songOf(), from = tune.bpm;
  for (let i = 0; i < 10; i++) play(0);
  assert.equal(tune.bpm, from + 10);
  play(0, false);
  assert.equal(tune.bpm, from + 2);
  play(0, false);
  assert.equal(tune.bpm, from, 'never slower than it began');
  const long = songOf();
  for (let i = 0; i < 80; i++) long.play(0);
  assert.equal(long.tune.bpm, 140);
  assert.equal(long.tune.right, 80, 'every question can be answered at full speed');
});

test('20 in a row starts double time, and a mistake ends it with a rest to read the answer', () => {
  const {tune, ask, play} = songOf();
  for (let i = 0; i < 30; i++) play(0);
  assert.ok(doubled(tune));
  const gaps = () => tune.notes.filter(n => !n.grade).map((n, i, all) => (i ? n.beat - all[i - 1].beat : 0)).slice(1);
  assert.deepEqual([...new Set(gaps())], [2]);
  const before = tune.notes.map(n => place(tune, n)), bad = play(0, false);
  assert.ok(!doubled(tune));
  assert.deepEqual([...new Set(gaps())], [4]);
  assert.ok(nextUp(tune).beat - tune.at >= 5);
  assert.ok(before.length && tune.notes.every(n => n.grade || n.lag > 0), 'wound back, not jumped');
  for (let i = 0; i < 90; i++) step(tune, FRAME, ask);
  assert.ok(tune.notes.includes(bad), 'the right answer can still be read');
  assert.ok(tune.notes.every(n => n.lag === 0));
});

test('points: more for each ten in a row, up to four times', () => {
  assert.deepEqual([1, 9, 10, 25, 30, 99].map(times), [1, 1, 2, 3, 4, 4]);
  const {tune, play} = songOf();
  for (let i = 0; i < 10; i++) play(0);
  assert.equal(tune.score, 9 * 100 + 200);
  assert.deepEqual([tune.row, tune.bestRow], [10, 10]);
});

test('with Animations off one question waits for its answer, however long that takes', () => {
  const {tune, ask} = songOf(true);
  assert.equal(tune.notes.length, 1);
  for (let i = 0; i < 600; i++) assert.equal(step(tune, FRAME, ask), undefined);
  assert.equal(place(tune, tune.notes[0]) >= 1, true);
  assert.equal(tap(tune, () => true).grade, 'good');
  assert.equal(tap(tune, () => true), undefined, 'the next one comes with the next step');
  step(tune, 0, ask);
  assert.deepEqual(tune.notes.map(n => n.ask), [1]);
});

test('questions come down the road and grow, and are full size at the line', () => {
  const {tune, until} = songOf(), n = nextUp(tune), seen = [];
  for (const off of [-4, -2, -1, 0]) { until(off); seen.push(place(tune, n)); }
  assert.deepEqual([...seen].sort((a, b) => a - b), seen);
  assert.ok(Math.abs(seen[3] - 1) < 0.02);
});

test('the band never skips or repeats a beat, and doubles up in double time', () => {
  const whole = band(0, 8, false), parts = [];
  for (let at = 0; at < 8; at += 0.03) parts.push(...band(at, Math.min(8, at + 0.03), false));
  assert.deepEqual(parts, whole);
  const count = (heard, kind) => heard.filter(s => s === kind).length;
  assert.deepEqual([count(whole, 'kick'), count(whole, 'clap'), count(whole, 'hat')], [4, 4, 8]);
  assert.equal(count(band(0, 8, true), 'hat'), 16);
});

/* ---------- the machine */
describe('in the app', {concurrency: 3}, () => {
  let app;
  before(async () => { app = await launch(); });
  after(() => app.stop());
  const enter = async (g, set = {}, more = {}) => {
    const t = await app.open({...ARCADE, ct_set: {level: 'score', snd: 'off', ...set}, ...more.store}, more);
    await play(t, 'double-time', {g});
    return {
      ...t,
      run: k => t.ev(k => app.Arcade.room.run[k], k),
      /* presses the button once the question on it is this near the line, in pixels. Right, or wrong */
      hit: (right, near = 14) => t.ev(async ([right, near, g]) => {
        const mid = e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
        const now = () => [...document.querySelectorAll('.dtq:not(.yes,.bad)')].at(-1);
        for (;;) {
          await new Promise(requestAnimationFrame);
          if (now() && document.querySelector('.dtline').getBoundingClientRect().top - mid(now()) < near) break;
        }
        const says = now().textContent;
        const PAYS = {'Six line': '5:1', Corner: '8:1', Split: '17:1', Straight: '35:1'};
        const hand = () => {
          const v = [...now().querySelectorAll('.arcs b')].map(b => (b.textContent === 'A' ? 1 : Number(b.textContent) || 10));
          const worth = Rules.Engine(v[2], app.RULES, app.RULES.peek, v.slice(0, 2)).options(v.slice(0, 2));
          return Object.keys(worth).sort((a, b) => worth[b] - worth[a]);
        };
        let best = PAYS[says];
        const moves = g === 'bj' ? hand().map(m => ({H: 'Hit', S: 'Stand', D: 'Double', P: 'Split'})[m]) : [];
        if (g === 'bj') best = moves[0];
        else if (!best) best = says.includes('to') ? '5:1' : says.includes('and') ? '17:1' : says.includes('Just') ? '35:1' : '8:1';
        const keys = [...document.querySelectorAll('[data-k=dthit]:not(:disabled)')];
        const wrong = g === 'bj' ? keys.find(b => b.textContent === moves.at(-1)) : keys.find(b => b.textContent !== best);
        (right ? keys.find(b => b.textContent === best) : wrong).dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
        return says;
      }, [right, near, g]),
    };
  };

  for (const g of ['bj', 'rl']) test(`${g}: right answers on the beat pay, a wrong one is kept as a mistake, and three end the run`, async () => {
    const t = await enter(g), pot = await t.ev(() => WALLET);
    const known = () => t.ev(g => mistakes(g).length, g);
    assert.equal(await known(), 0);
    for (let i = 0; i < 3; i++) await t.hit(true);
    assert.equal(await t.run('right'), 3);
    assert.ok(await t.run('score') >= 3 * 70, 'on the beat');
    assert.ok(await t.run('coins') > 0);
    assert.equal(await t.text('.dtrow b'), '3');
    await t.hit(false);
    assert.equal(await known(), 1);
    assert.equal(await t.text('.dtrow b'), '0');
    assert.equal(await t.p.locator('.dtlives .gone').count(), 1);
    assert.match(await t.text('.dtwhy'), g === 'bj' ? /against/ : /pays \d+:1/);
    const coins = await t.run('coins');
    await t.hit(false); await t.hit(false);
    await t.p.locator('#xmod [data-k=arcagain]').waitFor();
    assert.match(await t.popup(), /Double Time: \d+/);
    assert.match(await t.popup(), /3 right/);
    assert.equal(await t.ev(() => WALLET), pot + coins);
    await t.p.locator('#xmod [data-k=arcagain]').click();
    await t.p.waitForFunction(() => app.Arcade.room.run?.score === 0 && document.querySelectorAll('.dtlives .gone').length === 0);
    await t.done();
  });

  test('ten quick right answers in a row in Practice open the machine, and the floor manager says so', async () => {
    const t = await app.open({ct_nav: ARCADE.ct_nav, ct_day: {...STORE.ct_day, cnt: 0}});
    const locked = () => t.ev(() => machinesNow().find(m => m.id === 'double-time'));
    assert.equal((await locked()).open, false);
    await t.ev(() => { for (let i = 0; i < 9; i++) arcadeCount(true, true, false); arcadeCount(true, false, false); arcadeCount(true, true, false); arcadeCount(false, true, false); });
    assert.equal((await locked()).open, false, 'a slow or a wrong one starts the row again');
    for (let i = 0; i < 10; i++) await t.ev(() => arcadeCount(true, true, false));
    assert.equal((await locked()).open, true);
    await t.ev(() => arcadeNews());
    assert.match(await t.popup(), /Double Time/);
    await t.done();
  });

  test('a question let past the line is a mistake, and a pause stops the song', async () => {
    const t = await enter('bj');
    await t.p.locator('.dtsays.missed').waitFor({timeout: 15000});
    assert.equal(await t.p.locator('.dtlives .gone').count(), 1);
    assert.equal(await t.ev(() => mistakes('bj').length), 0, 'too slow is not a wrong answer');
    await t.p.locator('.arx').click();
    const still = () => t.p.locator('.dtbar').getAttribute('d');
    const was = await still();
    await t.p.waitForTimeout(400);
    assert.equal(await still(), was);
    await t.p.locator('#xmod [data-k=xclose]').click();
    await t.p.waitForFunction(d => document.querySelector('.dtbar').getAttribute('d') !== d, was);
    await t.done();
  });

  test('the number keys answer too, and the band plays its beat, with the bass only when Music is on', async () => {
    for (const mus of ['on', 'off']) {
      const t = await enter('rl', {snd: 'on', mus}, {before: () => { window.heard = new Set(); const plain = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { const o = plain.call(this), set = o.frequency.setValueAtTime.bind(o.frequency); o.frequency.setValueAtTime = (f, at) => { window.heard.add(f); return set(f, at); }; return o; }; }});
      await t.p.waitForFunction(() => heard.has(130));
      await t.p.waitForTimeout(700);
      assert.equal(await t.ev(() => heard.has(220)), mus === 'on', `Music ${mus}`);
      await t.p.waitForFunction(() => { const q = [...document.querySelectorAll('.dtq')].at(-1).getBoundingClientRect(); return document.querySelector('.dtline').getBoundingClientRect().top - q.top - q.height / 2 < 14; });
      await t.p.keyboard.press('1');
      assert.equal(await t.p.locator('.dtq:is(.yes, .bad)').count(), 1);
      await t.done();
    }
  });

  test('with Animations off one question waits, says why, and Next brings another', async () => {
    for (const g of ['bj', 'rl']) {
      const t = await enter(g, {anim: 'off'});
      assert.equal(await t.p.locator('.dtq').count(), 1);
      const at = await t.p.locator('.dtq').getAttribute('style');
      await t.p.waitForTimeout(600);
      assert.equal(await t.p.locator('.dtq').getAttribute('style'), at, 'nothing moves');
      await t.hit(true, 1e4);
      assert.match(await t.text('.dtwhy'), /✓/);
      assert.equal(await t.run('right'), 1);
      await t.p.locator('[data-k=dthit]:not(:disabled)').first().click();
      assert.equal(await t.run('right'), 1, 'one answer a question');
      for (let i = 0; i < 3; i++) {
        await t.p.locator('[data-k=dtnext]').click();
        await t.hit(false, 1e4);
        assert.match(await t.text('.dtwhy'), /✗/);
      }
      await t.p.locator('[data-k=dtnext]').click();
      await t.p.locator('#xmod [data-k=arcagain]').waitFor();
      await t.done();
    }
  });

  for (const size of [[393, 737], [320, 568], [852, 393], [568, 320], [1024, 768]]) test(`everything fits at ${size.join(' by ')}`, async () => {
    for (const g of ['bj', 'rl']) {
      const t = await enter(g, {}, {size});
      await t.hit(true);
      await t.hit(false);
      const out = await t.ev(() => {
        const box = document.querySelector('.argame').getBoundingClientRect(), bad = [];
        const inside = (r, by) => r.left >= by.left - 1 && r.right <= by.right + 1 && r.top >= by.top - 1 && r.bottom <= by.bottom + 1;
        for (const e of document.querySelectorAll('.dtkeys button, .dttop > *, .dtwhy')) if (!inside(e.getBoundingClientRect(), box)) bad.push(e.className || e.textContent);
        for (const e of document.querySelectorAll('.dtkeys button')) if (e.scrollWidth > e.clientWidth || e.getBoundingClientRect().height < 44) bad.push(`button ${e.textContent}`);
        const stage = document.querySelector('.dtstage').getBoundingClientRect(), line = document.querySelector('.dtline').getBoundingClientRect();
        if (line.left < stage.left || line.right > stage.right || line.bottom > stage.bottom) bad.push('line');
        return bad;
      });
      assert.deepEqual(out, [], `${size} ${g}`);
      await t.done();
    }
  });
});
