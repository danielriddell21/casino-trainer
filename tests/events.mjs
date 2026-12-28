// Random events, the daily spin, streak rewards and the casino tricks: when they come, what they pay, and that each can be turned down.
// Run: node --test tests/events.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {day, start, STORE} from './app.mjs';

const app = await start();
test.after(app.stop);
const pot = a => a.ev(() => WALLET);
const FAST = {ct_set: {...STORE.ct_set, anim: 'fast'}};

test.describe('events', {concurrency: 2}, () => {
  test('a win can bring an event, a loss, a push or Coach never does', async () => {
    const a = await app.open();
    await a.luck(0);
    const r = await a.ev(() => {
      const shown = []; globalThis.evShow = (...x) => shown.push(x);
      const out = {};
      EVP.e = 100; evPlay(-10, 10); out.loss = {w: EVP.w, last: EVP.last};
      evPlay(0, 10); out.push = {w: EVP.w, last: EVP.last};
      SET.level = 'coach'; evPlay(10, 10); out.coach = {w: EVP.w, last: EVP.last}; SET.level = 'score';
      EVP.e = 0; evPlay(10, 10); out.poor = {w: EVP.w, last: EVP.last};
      EVP.e = 100; evPlay(10, 10); out.win = {w: EVP.w, last: EVP.last, left: EVP.e < 101};
      return out;
    });
    assert.deepEqual([r.loss, r.push, r.coach], [{w: 0, last: ''}, {w: 0, last: ''}, {w: 0, last: ''}]);
    assert.deepEqual(r.poor, {w: 1, last: ''}, 'the house budget pays for it');
    assert.equal(r.win.last, 'rain');
    await a.done();
  });

  test('chances climb with a run, prizes stay under their limits, and nothing comes twice in a row', async () => {
    const a = await app.open();
    const r = await a.ev(() => {
      const bad = [];
      for (const t of Object.keys(EVT)) for (let i = 0; i < 400; i++) {
        if (evDraw(t, 3, 5) > 5) bad.push(t + ' over budget');
        if (evPrac(t, 3) > EVCAP[t]) bad.push(t + ' over the Practice limit');
      }
      EVP.last = 'rain'; for (let i = 0; i < 100; i++) if (evKind(['rain', 'chip']) === 'rain') bad.push('twice in a row');
      EVP.b = 0; evMiss(4); evMiss(5);
      NAV.g = 'rl'; const half = evEdge(); SET.partage = false; const all = evEdge(); NAV.g = 'bj';
      return {bad, steps: [0, 1, 2, 3, 4, 5, 9].map(n => evStep(n)), boost: EVP.b, half, all, bj: evEdge() === EDGE, heads: [0, 3].map(w => { EVP.w = w; return evHead(); }), seg: [evSeg(1, false), evSeg(50, true)]};
    });
    assert.deepEqual(r.bad, []);
    assert.deepEqual(r.steps, [.01, .01, .03, .06, .12, .24, .24]);
    assert.deepEqual([r.boost, r.half, r.all, r.bj], [1, .0135, .027, true]);
    assert.deepEqual(r.heads, ['One from the house', 'On a roll! A little extra']);
    assert.ok(r.seg[0].every(v => v <= 1) && r.seg[1].every(v => v <= 25));
    await a.done();
  });

  test('the house edge the app remembers is the one it would work out, and other rules are still worked out', async () => {
    const a = await app.open();
    const [known, worked, ...rest] = await a.ev(() => [houseEdge(HOUSE_RULES), edgeOf(HOUSE_RULES), ...[{h17: true}, {peek: true}, {decks: 6, dbl: '911', das: false}].map(r => houseEdge({...HOUSE_RULES, ...r}))]);
    assert.ok(Math.abs(known - worked) < 1e-7, `${known} ${worked}`);
    assert.deepEqual(rest.map(e => (e * 100).toFixed(3)), ['0.773', '0.438', '0.728']);
    await a.done();
  });

  test('scratch card: scratched or revealed, it pays once', async () => {
    const a = await app.open(FAST), was = await pot(a);
    await a.ev(() => evShow('scratch', 5, 'One from the house', 50, false));
    await a.p.waitForTimeout(200);
    const c = await a.p.locator('#scc').boundingBox();
    await a.p.mouse.move(c.x + 5, c.y + 8);
    await a.p.mouse.down();
    for (let y = 8; y < c.height; y += 16) { await a.p.mouse.move(c.x + 2, c.y + y, {steps: 2}); await a.p.mouse.move(c.x + c.width - 2, c.y + y, {steps: 14}); }
    await a.p.mouse.up();
    await a.until(() => $('msok').dataset.k === 'mscol');
    assert.match(await a.text('#msok'), /Collect £5/);
    assert.equal(await a.ev(() => document.querySelector('#xmod [role=status]').textContent), 'You won £5', 'said to a screen reader');
    await a.tap('mscol');
    assert.equal(await pot(a), was + 5);
    await a.ev(() => evShow('scratch', .25, 'One from the house', 50, false));
    await a.p.waitForTimeout(200);
    await a.tap('scrgo');
    assert.match(await a.text('#msok'), /Collect 25p/);
    await a.p.locator('#msok').click(); // straight away: a double tap collects nothing
    assert.equal(await pot(a), was + 5);
    await a.p.waitForTimeout(450);
    await a.tap('mscol');
    assert.equal(await pot(a), was + 5.25);
    await a.done();
  });

  test('bonuses sound as they open, a wheel slows down, and scratching is silent', async () => {
    const a = await app.open();
    await a.ev(() => { window.heard = []; const real = sfx; window.sfx = k => { heard.push([k, performance.now()]); real(k); }; });
    const heard = () => a.ev(() => heard.splice(0));
    const show = async (kind, button) => { await a.ev(kind => evShow(kind, 2, 'One from the house', 10, false), kind); await a.p.waitForTimeout(300); await heard(); if (button) await a.tap(button); };
    await show('chip', 'gflip'); assert.deepEqual((await heard()).map(h => h[0]), ['chip']);
    await a.ev(() => xclose());
    await show('envelope'); await a.ev(() => envOpen()); assert.deepEqual((await heard()).map(h => h[0]), ['deal']);
    await a.ev(() => xclose());
    await show('scratch');
    const c = await a.p.locator('#scc').boundingBox();
    await a.p.mouse.move(c.x + 5, c.y + 8); await a.p.mouse.down(); await a.p.mouse.move(c.x + 90, c.y + 8, {steps: 12}); await a.p.mouse.up();
    assert.deepEqual(await heard(), []);
    await a.ev(() => xclose());
    await show('wheel', 'mwspin'); await a.p.locator('#xmod [data-k=mscol]').waitFor();
    const ticks = (await heard()).filter(h => h[0] === 'tick').map(h => h[1]);
    assert.ok(ticks.length > 8, ticks.length + ' ticks');
    assert.ok(ticks.at(-1) - ticks.at(-2) > 2 * (ticks[2] - ticks[1]), 'the last ones are further apart');
    await a.done();
  });

  test('gold chip turns over, then cashes in; a big prize lights the lucky badge', async () => {
    const a = await app.open(FAST), was = await pot(a);
    await a.ev(() => evShow('chip', 25, 'One from the house', 50, false));
    await a.tap('gflip');
    await a.until(() => document.querySelector('.gchip').dataset.k === 'mscol');
    assert.equal(await a.text('#gnote'), 'Tap again to cash in');
    await a.tap('mscol');
    assert.deepEqual([await pot(a), await a.ev(() => GS.lucky)], [was + 25, 1]);
    await a.done();
  });

  test('bonus wheel lands on the prize drawn, and a tap skips the wait', async () => {
    const a = await app.open(), was = await pot(a);
    await a.ev(() => evShow('wheel', 2, 'One from the house', 10, false));
    await a.tap('mwspin');
    await a.ev(() => FXSK()); // too soon to count
    await a.p.waitForTimeout(450);
    assert.equal(await a.text('[data-k=fxskip]'), 'Tap to skip');
    await a.tap('fxskip');
    await a.p.locator('#xmod [data-k=mscol]').waitFor({timeout: 1500});
    await a.p.waitForTimeout(450);
    await a.tap('mscol');
    assert.equal(await pot(a), was + 2);
    await a.done();
  });

  test('slot machine: every kind of line pays what was drawn', async () => {
    const a = await app.open(FAST);
    for (const [prize, luck, says] of [[.25, .5, /No line/], [1, .3, /So close/], [2, .9, /A pair/], [5, .5, /Three of a kind/], [10, .5, /Jackpot/]]) {
      const was = await pot(a);
      await a.ev(v => slotShow(v, 10, false), prize);
      await a.luck(luck);
      await a.p.locator('#slres [data-k=slpull]').click();
      if (prize === 10) { await a.p.waitForTimeout(450); await a.p.locator('.slv').click(); } // the lever skips once it runs
      await a.p.locator('#slres [data-k=mscol]').waitFor();
      await a.luck();
      assert.match(await a.popup(), says);
      await a.p.waitForTimeout(450);
      await a.tap('mscol');
      assert.equal(await pot(a), was + prize);
      await a.p.waitForTimeout(500);
    }
    await a.done();
  });

  test('pulling again in Practice costs £5, and is refused without it', async () => {
    const a = await app.open({ct_set: {...STORE.ct_set, anim: 'off'}}), was = await pot(a);
    await a.ev(() => evShow('slot', 1, 'One from the house', 10, true));
    await a.p.locator('#slres [data-k=slpull]').click();
    await a.tap('slre');
    assert.equal(await pot(a), was - 5);
    await a.p.locator('#slres [data-k=slre]').waitFor();
    await a.ev(() => { globalThis.WALLET = 4; window.buzz = []; globalThis.haptic = k => buzz.push(k); });
    await a.tap('slre');
    assert.equal(await pot(a), 4);
    await a.toast(/Not enough in the pot/);
    assert.ok(await a.ev(() => buzz.includes('bad') && !buzz.includes('good')), 'no happy buzz');
    await a.done();
  });

  test('coin rain pays for each coin grabbed, all of it with animations off', async () => {
    const a = await app.open(), was = await pot(a);
    await a.ev(() => evShow('rain', 1, '', 50, false));
    await a.p.waitForTimeout(1500);
    await a.ev(() => { // a finger sweeping across the coins
      const L = document.querySelector('.rainl'), go = (t, r) => L.dispatchEvent(new PointerEvent(t, {clientX: r.left + r.width / 2, clientY: r.top + r.height / 2}));
      const c = [...L.querySelectorAll('.rcoin')];
      go('pointermove', c[0].getBoundingClientRect()); // no finger down yet
      go('pointerdown', c[0].getBoundingClientRect()); go('pointermove', c[1].getBoundingClientRect()); go('pointerup', c[1].getBoundingClientRect());
      c[2].click(); L.dispatchEvent(new PointerEvent('pointercancel'));
    });
    const got = await pot(a) - was;
    assert.ok(got >= .75 && got <= 1, String(got));
    await a.until(() => !RAIN);
    await a.toast(/You grabbed/);
    await a.ev(() => { SET.anim = 'off'; coinRain(1, 10); });
    assert.equal(await pot(a) - was, got + 10);
    await a.done();
  });

  test('in Practice: right answers bring one, golden hand and hot streak multiply', async () => {
    const a = await app.open();
    const r = await a.ev(async () => {
      const real = evShow, shown = [], wait = () => new Promise(r => setTimeout(r, 800));
      evShow = (...x) => shown.push(x[0]);
      globalThis.rnd = k => Math.floor(Math.random() * k);
      const R = Math.random, roll = (...n) => { let i = 0; Math.random = () => n[Math.min(i++, n.length - 1)]; };
      evCheck(false); const wrong = EVP.last;
      EVP.r = 5; PQ.lk = false; roll(.99); evCheck(true); const miss = EVP.b;
      roll(0, .8); evCheck(true); await wait(); const gold = [EVP.last, evMult()];
      evUse(true); roll(0, .99); evCheck(true); await wait(); const hot = [EVP.last, evMult()];
      evUse(true); const left = HOT; evUse(false); const run = EVP.r;
      roll(0, 0, .5); evCheck(true); await wait(); Math.random = R; evShow = real;
      return {wrong, miss, gold, hot, left, run, shown};
    });
    assert.deepEqual(r, {wrong: '', miss: 1, gold: ['gold', 5], hot: ['hot', 2], left: 4, run: 0, shown: ['rain']});
    await a.done();
  });

  test('leaving the page ends the run', async () => {
    const a = await app.open();
    assert.deepEqual(await a.ev(() => { globalThis.EVV = 'play'; EVP.w = 4; NAV.v = 'play'; evTab(); const same = EVP.w; NAV.v = 'hist'; evTab(); return [same, EVP.w]; }), [4, 0]);
    await a.done();
  });

  test('daily spin: skip, a near miss, a big win and a paid spin', async () => {
    const a = await app.open({...FAST, ct_day: {...STORE.ct_day, dw: 0}}), was = await pot(a);
    await a.ev(() => dailyWheel());
    assert.match(await a.popup(), /Daily spin/);
    await a.tap('dwskip');
    assert.deepEqual([await a.ev(() => DAY.dw), await pot(a)], [day(), was]);
    await a.ev(() => { dailyWheel(); });
    assert.equal(await a.p.locator('#xmod').isHidden(), true, 'one a day');
    const near = await a.ev(() => { // the draw that lands beside a £10+ slice
      let sum = 0;
      for (let k = 0; k < 8; k++) { if (DWP[k][0] < 5 && [(k + 1) % 8, (k + 7) % 8].some(j => DWP[j][0] >= 10)) return (sum + .001) / 100;
        sum += DWP[k][1]; }
    });
    await a.ev(() => { DAY.dw = 0; dailyWheel(); });
    await a.luck(near, .1);
    await a.tap('dwspin');
    await a.p.locator('#dwres').waitFor();
    assert.match(await a.text('#dwres'), /so close/);
    await a.luck(.99999);
    await a.tap('dwre');
    await a.p.locator('#dwres').waitFor();
    assert.equal(await pot(a), was - 5);
    const won = +await a.p.locator('[data-k=dwcol]').getAttribute('data-v');
    await a.luck();
    await a.ev(() => { WALLET = 4; });
    await a.tap('dwre');
    assert.equal(await pot(a), 4, 'no money, no spin');
    await a.tap('dwcol');
    assert.equal(await pot(a), 4 + won);
    await a.done();
  });

  test('every slice of the daily spin can come up', async () => {
    const a = await app.open({ct_set: {...STORE.ct_set, anim: 'off'}, ct_day: {...STORE.ct_day, dw: 0}});
    const got = await a.ev(async () => {
      const out = [], R = Math.random; let sum = 0;
      for (const [v, n] of DWP) {
        DAY.dw = 0; globalThis.DWQ = false; dailyWheel(); let first = true; const at = (sum + n / 2) / 100; sum += n;
        Math.random = () => { if (first) { first = false; return at; } return .9; };
        dwSpin(document.querySelector('[data-k=dwspin]')); Math.random = R;
        await new Promise(r => setTimeout(r, 250));
        out.push([v, +document.querySelector('[data-k=dwcol]').dataset.v]); $('xmod').hidden = true;
      }
      return out;
    });
    for (const [want, v] of got) assert.equal(v, want);
    await a.done();
  });

  test('streak rewards: 3, 7, 14, 30, 60 days, each paid once', async () => {
    for (const [s, sees, act] of [[3, /Scratch/, 'scrgo'], [7, /gold chip/, 'gflip'], [14, /bonus wheel/, 'mwspin'], [30, /days in a row/, 'envopen'], [60, /gold chip|Scratch|envelope|wheel/, null]]) {
      const a = await app.open({...FAST, ct_noask: null, ct_day: {...STORE.ct_day, streak: s, ms: {}}}, {wait: 1300}), was = await pot(a);
      assert.match(await a.popup(), new RegExp(`${s}.day`));
      assert.match(await a.popup(), sees);
      if (act) {
        await a.tap(act);
        await a.p.locator('#xmod [data-k=mscol]:visible').waitFor();
        await a.p.waitForTimeout(500);
        const v = +await a.p.locator('#xmod [data-k=mscol]').getAttribute('data-v');
        await a.tap('mscol');
        assert.equal(await pot(a), was + v);
        assert.equal((await a.saved('ct_day')).ms[s], 1);
        await a.ev(s => milestone(s), s);
        assert.equal(await a.p.locator('#xmod').isHidden(), true);
      }
      await a.done();
    }
  });

  test('a lost streak: repair it for a price that doubles, or let it go', async () => {
    const lost = {...STORE.ct_day, last: day(2), streak: 9, wu: day(), ms: {}};
    let a = await app.open({ct_noask: null, ct_day: lost}, {wait: 1300});
    assert.match(await a.popup(), /9-day streak[\s\S]*Repair for £50/);
    await a.ev(() => { WALLET = 10; });
    await a.tap('srep');
    await a.toast(/Not enough/);
    await a.ev(() => { WALLET = 1000; });
    await a.tap('srep');
    assert.deepEqual(await a.ev(() => [WALLET, curStreak(), repairCost()]), [950, 9, 100]);
    await a.done();
    a = await app.open({ct_noask: null, ct_day: lost}, {wait: 1300});
    await a.tap('srgo');
    assert.equal(await a.ev(() => DAY.streak), 0);
    await a.done();
    a = await app.open({ct_noask: null, ct_day: {...lost, last: day(5)}}, {wait: 1300});
    assert.equal(await a.p.locator('#xmod [data-k=srep]').count(), 0, 'too late to repair');
    assert.match(await a.popup(), /Start again/);
    await a.done();
  });

  test('a bad run offers double coins, once, and can be refused', async () => {
    const a = await app.open();
    await a.ev(() => { psnAdd(-35); winBack(); winBack(); psnAdd(10); });
    await a.p.waitForTimeout(1300);
    assert.equal(await a.p.locator('#xmod').isHidden(), true, 'won it back before the popup');
    await a.ev(() => { psnAdd(-10); winBack(); });
    await a.p.locator('#xmod [data-k=wbgo]').waitFor();
    assert.match(await a.popup(), /down £35[\s\S]*No thanks/);
    await a.tap('wbgo');
    assert.deepEqual(await a.ev(() => [NAV.v, DAY.dbl > Date.now(), coinMult()]), ['prac', true, 2]);
    // when the time is up, the page shows it without a tap
    await a.ev(() => { window.drawn = 0; const was = dayUI; globalThis.dayUI = () => { globalThis.drawn++; was(); }; DAY.dbl = Date.now() + 500; });
    await a.until(() => drawn > 0 && coinMult() === 1);
    await a.done();
  });

  test('flash sale: only something you can buy, never two at once, and the price drops', async () => {
    const a = await app.open({ct_w: 5000, ct_bdg: ['First steps']});
    await a.luck(.9);
    await a.ev(() => saleMaybe());
    assert.equal(await a.saved('ct_sale'), null);
    await a.luck();
    const r = await a.ev(() => { saleMaybe(true); const s = saleGet(); saleMaybe(true); const it = SHOPI[s.c].it.find(x => x[0] === s.id); return {same: saleGet().id === s.id, open: uOpen(s.c, s.id), price: salePrice(s.c, s.id, 100), pct: s.pct, other: salePrice(s.c, 'none', 100), left: saleLeft(), cost: it[2]}; });
    assert.ok(r.same && r.open && r.cost > 0);
    assert.deepEqual([r.price, r.other], [100 - r.pct, 100]);
    assert.match(r.left, /^\dh \d\dm$/);
    await a.toast(/Flash sale/);
    await a.ev(() => { localStorage.removeItem('ct_sale'); for (const c in SHOPI) for (const x of SHOPI[c].it) SHOP.own[c + '.' + x[0]] = 1;
      saleMaybe(true); });
    assert.deepEqual([await a.saved('ct_sale'), await a.ev(() => saleLeft())], [null, ''], 'nothing left to sell');
    await a.done();
  });

  test('coins left for a week blow away', async () => {
    const old = Date.now() - 400 * 864e5;
    const a = await app.open({ct_coins: [{id: 'a', a: 1, x: 40, y: 40, ts: old}, {id: 'b', a: 1, x: 60, y: 40, ts: old}]}, {wait: 5200});
    assert.deepEqual(await a.saved('ct_coins'), []);
    await a.toast(/2 uncollected coins expired/);
    await a.done();
  });

  test('Coach mode: the offer to switch comes after 25 rounds, three times at most', async () => {
    const a = await app.open({ct_set: {...STORE.ct_set, level: 'coach'}});
    await a.ev(() => { for (let i = 0; i < 25; i++) coachAsk(); });
    await a.p.locator('#xmod [data-k=coachoff]').waitFor();
    assert.match(await a.popup(), /Stay in Coach/);
    await a.tap('coachoff');
    assert.equal(await a.ev(() => SET.level), 'score');
    assert.deepEqual(await a.ev(() => { SET.level = 'coach'; EVP.ca = 3; EVP.cn = 500; coachAsk(); return EVP.ca; }), 3);
    await a.done();
  });
});
