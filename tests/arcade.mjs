// After hours: what opens a machine, going in and out, a run from how to play to the card at the end, what it pays and saves, and the questions machines ask.
// The machines have files of their own. Run: node --test tests/arcade.mjs
import test, {describe} from 'node:test';
import assert from 'node:assert/strict';
import {ARCADE, day, play, start} from './app.mjs';

const {open, stop} = await start();
test.after(stop);
const HUB = {ct_nav: {g: 'bj', v: 'prac'}};
const row = '.phub:visible [data-k=after]';
const arc = (t, f, a) => t.ev(new Function('a', `const run = app.Arcade.room.run; return (${f})(run, a)`), a);

describe('After hours', {concurrency: 4}, () => {
  test('a closed machine gives its clue, and its button starts what opens it', async () => {
    const t = await open({...HUB, ct_pb: {storm: 4, rstorm: 6}});
    assert.match(await t.text(row), /After hours\s*“Ride out a Storm”\s*Closed/);
    await t.p.locator(row).click();
    await t.p.waitForSelector('.arfront');
    assert.match(await t.text('.arfoot'), /“Ride out a Storm”\s*Get 15 right in one Storm\s*6 of 15/, 'the better of the two games');
    assert.equal(await t.p.locator('.arfront .arscr').count(), 0, 'nothing shows through the sheet');
    assert.equal(await t.ev(() => document.querySelector('.wrap').inert), true);
    await t.p.locator('[data-k=arcg][data-v=rl]').click();
    await t.p.locator('[data-k=arcpractise]').click();
    assert.match(await t.popup(), /Storm/);
    assert.deepEqual(await t.ev(() => [NAV.g, NAV.v, $('arcade').hidden, document.querySelector('.wrap').inert]), ['rl', 'prac', true, false]);
    await t.done();
  });

  test('the machines opened by practice start the right set', async () => {
    const t = await open({...HUB, ct_sr: {'H16|10': {b: 0, d: 0, n: 1, m: 1}}, ct_wk: {'H16|10': [1, 1, 0]}});
    const goes = async (go, g) => {
      await t.ev(async ([go, g]) => { NAV.g = g; NAV.v = 'prac'; runClear(); SETS.bj = SETS.rl = null; show(); arcadeOpen(); }, [go, g]);
      await t.p.waitForSelector('[data-k=arcpractise]');
      await t.ev(go => { document.querySelector('[data-k=arcpractise]').dataset.v = go; }, go);
      await t.p.locator('[data-k=arcpractise]').click();
      return t.ev(g => SETS[g]?.m, g);
    };
    assert.equal(await goes('mix', 'bj'), 'smart');
    assert.equal(await goes('mix', 'rl'), 'mix');
    assert.equal(await goes('weak', 'bj'), 'weak');
    assert.equal(await goes('weak', 'rl'), 'mix', 'with no mistakes there is nothing to fix');
    await goes('sudden', 'bj');
    assert.match(await t.popup(), /Sudden death/);
    await t.done();
  });

  test('the floor manager says it once when a machine opens, after the storm is over', async () => {
    const t = await open(HUB);
    await t.ev(() => { stormStart('bj'); STORM.c = 15; runStop(); });
    assert.match(await t.popup(), /Storm over/);
    await t.p.locator('#xmod [data-k=xclose]').click();
    await t.p.locator('#xmod', {hasText: 'Pit Run is on'}).waitFor();
    assert.doesNotMatch(await t.popup(), /career/i);
    await t.p.locator('#xmod [data-k=after]').click();
    await t.p.waitForSelector('.arfront .arscr canvas');
    await t.p.keyboard.press('Escape');
    assert.equal(await t.ev(() => $('arcade').hidden), true);
    assert.match(await t.text(row), /(Pit Run|1 of \d open)\s*Go in/);
    await t.p.reload();
    await t.p.waitForTimeout(1500);
    assert.equal(await t.ev(() => $('xmod').hidden), true, 'not again');
    await t.done();
  });

  test('news waits when another run has started, and several machines are told at once', async () => {
    const t = await open(HUB);
    await t.ev(() => { stormStart('bj'); STORM.c = 15; runStop(); xclose(); stormStart('bj'); });
    await t.p.waitForTimeout(700);
    assert.equal(await t.ev(() => $('xmod').hidden), true);
    await t.ev(() => { MACHINES.find(m => m.id === 'cut-the-deck').ready = true; PB.sudden = 15; runClear(); SETS.bj = null; pracUI(); });
    await t.p.locator('#xmod', {hasText: '2 machines are on'}).waitFor();
    assert.match(await t.popup(), /Pit Run, Cut the Deck/);
    const built = await t.ev(() => MACHINES.filter(m => m.ready).length);
    assert.ok((await t.text(row)).includes(`2 of ${built} open`));
    await t.done();
  });

  test('answers in Practice count towards the machines', async () => {
    const t = await open({...HUB, ct_day: {wu: day(), last: day(1), streak: 1, goal: 20, dw: day(), ask: day(), hist: [day(3), day(1)]},
      ct_sr: {'H16|10': {b: 0, d: 0, n: 1, m: 1}, 'H12|2': {b: 2, d: 99999, n: 4, m: 1}}, ct_wk: {'H16|10': [1, 1, 0]}, ct_rqw: {Neighbours: [5, 1, 2], Sectors: [4, 1, 3]}});
    const now = () => t.ev(() => ({fast: ARC.fast, days: ARC.days, fixed: ARC.fixed}));
    assert.deepEqual(await now(), {fast: 0, days: 2, fixed: 2}, 'what was saved before counts');
    await t.ev(() => { begin('bj', 'weak'); drAnswer(DR.best); });
    assert.deepEqual(await now(), {fast: 1, days: 3, fixed: 3});
    await t.ev(() => { newDrill(); drShow(); drAnswer(DR.best); });
    assert.equal((await now()).fast, 2);
    await t.ev(() => { newDrill(); drShow(); PQ.t -= 3100; drAnswer(DR.best); newDrill(); drShow(); drAnswer(DR.best); });
    assert.equal((await now()).fast, 2, 'a slow one starts it again');
    await t.ev(() => { begin('rl', 'call'); Q.key = 'Neighbours'; qAnswer(Q.ans); });
    assert.deepEqual(await now(), {fast: 2, days: 3, fixed: 4}, 'the third right in a row puts a question right');
    assert.deepEqual(await t.ev(() => MACHINES.map(m => m.done())), [0, 4, 2, 3, 4, 0]);
    assert.equal((await t.saved('ct_arc')).fixed, 4);
    await t.done();
  });

  test('a run: how to play once, pause, stop, the coins and the best score', async () => {
    const t = await open({...ARCADE, ct_pb: {storm: 15}});
    await play(t, 'pit-run');
    await arc(t, 'r => { for (let i = 0; i < 3; i++) { const q = r.ask(); r.answer(q, q.right); } r.points(250); }');
    assert.deepEqual(await arc(t, 'r => [r.right, r.coins, r.score]'), [3, 6, 250]);
    assert.equal(await t.text('.arpot'), '+£6');
    assert.equal(await t.ev(() => WALLET), 500, 'paid when it ends');
    assert.equal((await t.saved('ct_arc')).owed, 6);
    await t.p.keyboard.press('Escape');
    assert.match(await t.popup(), /Pit Run is paused/);
    assert.equal(await arc(t, 'r => r.paused'), true);
    await t.p.locator('#xmod [data-k=xclose]').click();
    assert.equal(await arc(t, 'r => r.paused'), false);
    await t.ev(() => { Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; });
    assert.match(await t.popup(), /paused/, 'leaving the app pauses it');
    await t.p.locator('#xmod [data-k=xclose]').click();
    await t.p.locator('[data-k=arcx]').click();
    await t.p.locator('#xmod [data-k=arcstop]').click();
    await t.p.waitForSelector('[data-k=arcagain]:visible');
    assert.match(await t.popup(), /Pit Run: 250[\s\S]*New best! · 3 right · \+£6/);
    assert.equal(await t.ev(() => WALLET), 506);
    const saved = await t.saved('ct_arc');
    assert.deepEqual([saved.owed, saved.best, saved.seen], [0, {'pit-run.bj': 250}, ['pit-run.bj']]);
    assert.equal(await t.saved('ct_w'), 506);
    await t.p.locator('[data-k=arcagain]').click();
    await arc(t, 'r => { const q = r.ask(); r.answer(q, "none"); r.points(100); r.over(); r.over(); r.points(9); r.credit(true); }');
    await t.p.waitForSelector('[data-k=arcagain]:visible');
    assert.match(await t.popup(), /Pit Run: 100[\s\S]*Best 250 · 0 right · \+£0[\s\S]*Worth another look:/);
    await t.p.locator('[data-k=arcback]').click();
    assert.match(await t.text('.arfoot'), /Best 250/);
    assert.equal(await t.text('.arpot'), '£506');
    await t.p.locator('[data-k=arcgo]').click();
    await t.p.waitForSelector('.argame');
    assert.equal(await t.ev(() => $('xmod').hidden), true, 'how to play came only once');
    await t.done();
  });

  test('a message waits for the end of the run', async () => {
    const t = await open({...ARCADE, ct_pb: {storm: 15}});
    await play(t, 'pit-run');
    await t.ev(() => toast('Badge: First steps'));
    await t.p.waitForTimeout(200);
    assert.equal(await t.p.locator('.dtoast').count(), 0);
    await arc(t, 'r => r.over()');
    await t.toast(/First steps/);
    await t.ev(() => toast('And now at once'));
    await t.toast(/at once/);
    await t.done();
  });

  test('closing the app in the middle of a run pays what it had earned, once', async () => {
    const t = await open({...ARCADE, ct_pb: {storm: 15}});
    await play(t, 'pit-run');
    await arc(t, 'r => { const q = r.ask(); r.answer(q, q.right); }');
    await t.p.reload();
    await t.p.waitForTimeout(700);
    assert.equal(await t.ev(() => WALLET), 502);
    await t.p.reload();
    await t.p.waitForTimeout(700);
    assert.equal(await t.saved('ct_w'), 502);
    await t.done();
  });

  test('coins can be dropped and caught again, never more than were dropped', async () => {
    const t = await open({...ARCADE, ct_pb: {storm: 15}});
    await play(t, 'pit-run');
    await arc(t, 'r => { r.credit(true); r.credit(true); }');
    assert.deepEqual(await arc(t, 'r => [r.spill(), r.coins, r.regain(3), r.regain(3), r.regain(3), r.coins]'), [4, 0, 3, 1, 0, 4]);
    assert.equal((await t.saved('ct_arc')).owed, 4);
    await arc(t, 'r => { r.credit(false, "Neighbours", "32 sits beside 0"); r.credit(false, "", "32 sits beside 0"); }');
    assert.deepEqual((await t.saved('ct_rqw')).Neighbours, [1, 1, 0], 'and a wrong one reaches Mistakes');
    assert.deepEqual(await arc(t, 'r => r.missed'), ['32 sits beside 0']);
    await t.done();
  });

  test('every hand asked has the answer Practice gives', async () => {
    const t = await open({...ARCADE, ct_pb: {storm: 15}, ct_sr: {'P8|10': {b: 0, d: 0, n: 1, m: 1}}});
    await play(t, 'pit-run');
    const bad = await arc(t, `r => {
      const bad = [], kinds = new Set();
      for (let i = 0; i < 400; i++) {
        const q = r.ask(i % 2 ? {n: 3} : {}), v = q.cards.map(c => Rules.rv(c.r)), up = Rules.rv(q.up.r);
        const o = Rules.Engine(up, app.RULES, app.RULES.peek, v).options(v), best = Rules.bestAct(o);
        if (q.right !== best || !q.answers.some(a => a.v === best && a.right)) bad.push(q.short);
        if (q.answers.some(a => a.right !== (o[best] - o[a.v] < 0.005))) bad.push('close: ' + q.short);
        if (i % 2 && q.answers.length !== 3) bad.push('answers: ' + q.answers.length);
        if (!q.short.endsWith(NAME[best].toLowerCase()) || !q.why) bad.push(q.short);
        kinds.add(q.right);
      }
      return [bad, [...kinds].sort().join('')];
    }`);
    assert.deepEqual(bad, [[], 'DHPS']);
    assert.deepEqual(await arc(t, `r => {
      const only = Array.from({length: 40}, () => r.ask({moves: ['H', 'S'], up: {r: '6', s: '♠'}}));
      const mine = r.ask({cards: [{r: 'A', s: '♠'}, {r: 'A', s: '♥'}], up: {r: 'A', s: '♦'}});
      const yes = Array.from({length: 60}, () => r.ask({yesno: true}));
      return [only.every(q => 'HS'.includes(q.right) && q.up.r === '6'), mine.lead + ' ' + mine.text,
        yes.every(q => q.answers.length === 2 && q.answers.find(a => a.right).v === (q.offer === NAME[q.right] ? 'yes' : 'no')), new Set(yes.map(q => q.answers[0].right)).size];
    }`), [true, 'A pair of aces against an ace', true, 2]);
    /* a wrong yes counts against the chart, and a question is answered once */
    assert.deepEqual(await arc(t, `r => {
      const q = r.ask({yesno: true, cards: [{r: '10', s: '♠'}, {r: '6', s: '♥'}], up: {r: '8', s: '♦'}}), n = DS.n;
      const wrong = q.answers.find(a => !a.right).v;
      return [r.answer(q, wrong).ok, r.answer(q, wrong).ok, DS.n - n, SR['H16|8'].m, r.missed];
    }`), [false, false, 1, 1, ['16 against an 8: hit']]);
    const hits = await arc(t, `r => {
      const q = r.ask({cards: [{r: '2', s: '♠'}, {r: '3', s: '♥'}], up: {r: '10', s: '♦'}});
      r.answer(q, 'H');
      const next = r.hit(q), low = {...q, cards: [{r: '10', s: '♠'}, {r: '10', s: '♥'}]};
      return [next.cards.length, next.ask.moves.join(''), next.ask.cards.length, Array.from({length: 9}, () => r.hit(low).ask).every(a => a === null), r.card(1).r, r.card(7).r];
    }`);
    assert.deepEqual(hits, [3, 'HS', 3, true, 'A', '7']);
    await t.done();
  });

  test('every roulette question has one right answer and a place in the quiz', async () => {
    const t = await open({...ARCADE, ct_pb: {storm: 15}});
    await play(t, 'pit-run', {g: 'rl'});
    const [bad, kinds] = await arc(t, `r => {
      const bad = [], kinds = {}, known = new Set();
      for (let i = 0; i < 3000; i++) known.add(qMake(['odds', 'call'][i % 2]).key);
      for (let i = 0; i < 400; i++) {
        const q = r.ask({n: 3}), right = q.answers.filter(a => a.right);
        if (right.length !== 1 || right[0].v !== q.right) bad.push(q.lead);
        if (q.answers.length !== 3 || new Set(q.answers.map(a => a.t)).size !== 3) bad.push('answers: ' + q.lead);
        if (!known.has(q.key) || qCat(q.key) !== q.cat) bad.push('key: ' + q.key);
        kinds[q.text] = 1;
      }
      const q = r.ask({kinds: ['pays'], yesno: true});
      r.answer(q, q.answers.find(a => a.right).v);
      if (RQT.odds[1] !== 1) bad.push('not counted');
      return [bad, Object.keys(kinds).length];
    }`);
    assert.deepEqual(bad, []);
    assert.equal(kinds, 5);
    await t.done();
  });

  test('swipes, arrows and keys walk past the machines', async () => {
    const t = await open({...ARCADE, ct_pb: {storm: 15}});
    await t.ev(() => arcadeOpen());
    await t.p.waitForSelector('.arfront');
    const at = () => t.ev(() => app.Arcade.room.at);
    await t.ev(() => { const {room} = app.Arcade, [m] = room.machines; room.machines = [m, {...m, name: 'Far machine', clue: 'Closed', open: false, done: 3, of: 10}, m]; });
    await t.p.locator('.argo.r').click(); assert.equal(await at(), 1);
    assert.match(await t.text('.arfoot'), /3 of 10/);
    await t.p.keyboard.press('ArrowRight'); assert.equal(await at(), 2);
    await t.p.keyboard.press('ArrowRight'); assert.equal(await at(), 2, 'there is no more');
    await t.p.keyboard.press('ArrowLeft'); assert.equal(await at(), 1);
    const drag = async (x, y) => { await t.p.mouse.move(200, 300); await t.p.mouse.down(); await t.p.mouse.move(200 + x, 300 + y, {steps: 4}); await t.p.mouse.up(); };
    await drag(90, 5); assert.equal(await at(), 0);
    await drag(-90, 5); assert.equal(await at(), 1);
    await drag(5, 90); assert.equal(await at(), 1);
    await t.p.mouse.click(200, 300); assert.equal(await at(), 1);
    await t.done();
  });

  test('without a connection it says so, and the next try works', async () => {
    const t = await open(HUB);
    await t.p.route(/assets\/arcade-/, r => r.abort());
    await t.p.locator(row).click();
    await t.toast(/Couldn't open After hours/);
    await t.p.unroute(/assets\/arcade-/);
    await t.p.locator(row).click();
    await t.p.waitForSelector('.arfront');
    await t.done();
  });

  for (const size of [[320, 568], [393, 737], [667, 375], [852, 393], [1180, 820], [820, 1180]]) {
    test(`everything fits at ${size.join(' by ')}`, async () => {
      const t = await open({...ARCADE, ct_pb: {storm: 15}}, {size});
      const out = where => t.ev(([where, w, h]) => [...document.querySelectorAll(where)].filter(e => {
        const r = e.getBoundingClientRect();
        return !r.width || r.left < -0.5 || r.top < -0.5 || r.right > w + 0.5 || r.bottom > h + 0.5 || e.scrollWidth > e.clientWidth + 1;
      }).map(e => e.className || e.dataset.k), [where, ...size]);
      assert.deepEqual(await out(row.replace(':visible', '').replace('.phub', '#s_bd .phub')), []);
      for (const g of ['bj', 'rl']) {
        await t.ev(g => { NAV.g = g; show(); }, g);
        await t.p.waitForTimeout(300);
        const over = await t.ev(() => {
          const row = [...document.querySelectorAll('[data-k=after]')].find(e => e.offsetWidth), bar = document.querySelector('.nav').getBoundingClientRect(), r = row.getBoundingClientRect();
          return [document.documentElement.scrollHeight - innerHeight, innerWidth > innerHeight || r.bottom <= bar.top];
        });
        assert.deepEqual(over, [0, true], `${g}: the row is clear of the bar and the page doesn't slide`);
      }
      await t.ev(() => arcadeOpen());
      await t.p.waitForSelector('.arfront');
      await t.p.waitForTimeout(400);
      assert.deepEqual(await out('#arcade button, .arfront, .arsay, .arpot, .arttl'), []);
      await t.done();
    });
  }
});
