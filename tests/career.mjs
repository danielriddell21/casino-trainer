// Career mode: the unlock, the rules, a full play-through (7 venues, 4 shifts) with rewards paid once, and every screen fits.
// Run: node --test tests/career.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import pw from './pw.mjs';
import {chunk} from './serve.mjs';
import {phone, touches} from './app.mjs';

const SHOTS = process.env.SHOTS; // folder for screenshots, optional

const READY = {hands: 210, net: 5500, dec: 300, ok: 285, cost: 5};
async function open(browser, {size = [393, 737], store = {}, motion = 'reduce'} = {}) {
  const asked = [];
  const {ctx, p, errs} = await phone(browser, {
    size, context: {isMobile: false, reducedMotion: motion}, timeout: 30000, store: {ct_noask: 1, ct_intro: 1, ct_pnask: 1, ct_set: {anim: 'off', explain: 'off', bots: ['', '', '', '']}, ...store},
    season: p => p.clock.install({time: new Date('2026-06-10T12:00:00')}),
    ready: p => p.on('request', r => { if (r.url().includes(chunk('career'))) asked.push(r.url()); }),
  });
  if (store.ct_career) await p.waitForFunction(() => window.Career);
  await p.clock.runFor(1000);
  return {ctx, p, errs, asked};
}
const view = p => p.evaluate(() => { const r = document.getElementById('career')?.shadowRoot; return r && !document.getElementById('career').hidden ? r.querySelector('.sc')?.id : null; });
const hand = async p => { // one real hand on the normal table, always standing
  await p.evaluate(() => { document.querySelector('#mine .spot.mn').click(); document.querySelector('[data-k=deal]').click(); });
  for (let i = 0; i < 20; i++) {
    await p.clock.runFor(500);
    if (await p.evaluate(() => { document.querySelector('[data-k=in][data-v=S]:not(:disabled)')?.click(); return ['done', 'broke'].includes(G.phase); })) break;
  }
  assert.ok(await p.evaluate(() => ['done', 'broke'].includes(G.phase)), 'the hand finished');
  await p.clock.runFor(4000);
};
// plays whatever career screen is up, the way a perfect player would, by reading the cards on screen
const BOT = () => {
  const $ = s => document.getElementById('career').shadowRoot.querySelector(s), all = (e, s) => [...e.querySelectorAll(s)];
  const read = e => all(e, '.card').map(c => ({r: c.querySelector('.cr').textContent.replace('10', 'T'), s: c.querySelector('.cs').textContent}));
  const num = e => +e.textContent.replace(/[^\d]/g, '');
  const worth = r => { if (r === 'A') return 11; return 'TJQK'.includes(r) ? 10 : +r; };
  const total = h => { let t = 0, a = 0; for (const c of h) { t += worth(c.r); a += c.r === 'A'; } while (t > 21 && a) { t -= 10; a--; } return t; };
  if ($('#pop')) return 'pop';
  if ($('#table')) {
    const deal = $('[data-a=deal]');
    if (deal) {
      // "Finish £250 up" at the smallest bet can wander for a thousand hands, so go for it in bigger steps
      const big = $('.goal')?.textContent.includes(' up') && $('.chips button:nth-child(3):not(:disabled):not([aria-pressed=true])');
      if (big) big.click();
      const d = $('[data-a=deal]'); if (!d.disabled) d.click();
      return 'table';
    }
    const on = $('.hd.on') || $('.hd'), can = v => !$(`[data-a=mv1][data-v=${v}]`).disabled;
    const b = Career.best(read(on), read($('.felt .zone'))[0], {d: can('d'), p: can('p')});
    if (b.m === 'p') window.SPLITS = (window.SPLITS || 0) + 1;
    $(`[data-a=mv1][data-v=${b.m}]`).click();
    return 'table';
  }
  if ($('#shift')) {
    const cu = all($('.cust'), 'button'), key = cu.map(b => read(b).map(c => c.r + c.s).join('')).join('|');
    if (window.SEEN?.key !== key) window.SEEN = {key, bets: cu.map(b => num(b.querySelector('.bet')))};
    const i = cu.findIndex((b, n) => num(b.querySelector('.bet')) > window.SEEN.bets[n]);
    if (i >= 0) { window.CAUGHT = (window.CAUGHT || 0) + 1; cu[i].click(); return 'shift'; }
    const me = read($('.felt > .zone')), seat = $('.cust .on');
    let a;
    if (!seat) a = total(me) < 17 ? 'h' : 's';
    else {
      const h = read(seat), r = Career.pay(h, me, 100);
      a = r < 0 ? 'take' : {0: 'push', 150: 'bj'}[r] ?? 'pay';
    }
    $(`[data-a=call][data-v=${a}]`).click();
    return 'shift';
  }
  return $('.sc')?.id;
};
const tap = async (p, sel) => {
  if (sel.includes('mv1')) await p.clock.runFor(300); // a move counts once the cards have landed
  await p.evaluate(s => { const b = document.getElementById('career').shadowRoot.querySelector(s); if (!b) throw new Error('missing ' + s);
  if (b.disabled) throw new Error('disabled ' + s);
  b.click(); }, sel);
};
const has = (p, sel) => p.evaluate(s => !!document.getElementById('career').shadowRoot.querySelector(s), sel);
// opens the profile and taps something in it (clicked in the page, since daily popups may be on top)
const profile = (p, sel) => p.evaluate(s => { document.querySelector('[data-k=prof]').click(); document.querySelector('#psheet ' + s).click(); }, sel);
const reload = async p => { await p.reload(); await p.waitForFunction(() => window.Career); await p.clock.runFor(1000); };
const saved = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
// runs the bot on this screen until a popup appears
async function play(p) {
  for (let i = 0; i < 4000; i++) {
    if (await p.evaluate(BOT) === 'pop') return p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('#pop h2').textContent);
    await p.clock.runFor(700);
  }
  throw new Error('table never ended');
}
async function withBrowser(fn) {
  const b = await pw.chromium.launch();
  try { await fn(b); } finally { await b.close(); }
}

test('the invitation comes only when it is earned', {timeout: 60000}, () => withBrowser(async b => {
  const runs = [['one short on hands', {...READY, hands: 100}], ['89% right', {...READY, ok: 266}], ['not far enough up', {...READY, net: 4000}], ['earned', READY]];
  await Promise.all(runs.map(async ([name, gs]) => {
    const {ctx, p, errs, asked} = await open(b, {store: {ct_gs: gs}});
    assert.equal(asked.length, 0, name + ': career.js loaded before it was needed');
    await hand(p);
    if (name === 'earned') { await p.waitForFunction(() => window.Career); await p.clock.runFor(3000); }
    const want = name === 'earned' ? 'invite' : null;
    assert.equal(await view(p), want, name);
    if (want) {
      await tap(p, '.env'); await p.clock.runFor(200);
      await tap(p, '[data-a=notnow]'); await tap(p, '[data-a=exit]');
      assert.ok(await p.isVisible('.cgc'), 'gold card in the profile');
      await reload(p);
      await profile(p, '.cgc');
      assert.equal(await view(p), 'map');
    } else assert.equal(await p.evaluate(() => localStorage.getItem('ct_career')), null, name);
    assert.deepEqual(errs, []);
    await ctx.close();
  }));
}));

test('the invitation waits while the table is busy', {timeout: 60000}, () => withBrowser(async b => {
  const {ctx, p, errs} = await open(b, {store: {ct_gs: READY}});
  await p.evaluate(() => { NAV.g = 'bj'; NAV.v = 'play'; show(); G.phase = 'busy'; careerAsk(); });
  await p.waitForFunction(() => window.Career);
  await p.clock.runFor(3500);
  assert.equal(await view(p), null, 'it waits');
  await p.evaluate(() => { G.phase = 'bet'; });
  await p.clock.runFor(1000);
  assert.equal(await view(p), 'invite');
  assert.deepEqual(errs, []);
  await ctx.close();
}));

test('moves match the coach and payouts follow the rules', {timeout: 60000}, () => withBrowser(async b => {
  const {p} = await open(b, {store: {ct_career: {on: true}}});
  const r = await p.evaluate(() => {
    const H = s => [...s].map(r => ({r, s: '♠'})), all = {d: true, p: true}, m = (h, u, can = all) => Career.best(H(h), H(u)[0], can).m;
    const bad = [];
    for (const u of 'A23456789T') for (const x of 'A23456789T') for (const y of 'A23456789T') {
      const v = c => ({A: 1, T: 10}[c] ?? +c), app = chartBest([{r: x === 'T' ? '10' : x}, {r: y === 'T' ? '10' : y}], v(u));
      if (app && !Career.best(H(x + y), H(u)[0], all).ok(app.toLowerCase())) bad.push(`${x}${y} v ${u}: ${m(x + y, u)} not ${app}`);
    }
    const g = (him, pot, hl) => i => Career.hisBet({i, him, pot, hl, v: {min: 100}});
    return {
      bad, moves: [m('88', 'T'), m('88', '6'), m('AA', 'A'), m('T6', 'T'), m('65', 'T'), m('88', '6', {}), m('A7', '9')],
      pay: [Career.pay(H('AK'), H('99'), 10), Career.pay(H('AK'), H('AK'), 10), Career.pay(H('AK'), H('99'), 10, true), Career.pay(H('T56'), H('T6T'), 10), Career.pay(H('TT5'), H('T6T'), 10), Career.pay(H('T9'), H('T9'), 10), Career.pay(H('777'), H('AK'), 10)],
      bets: [0, 1, 2, 3, 4, 5, 6].map(g(3000, 2000, 200)), short: [0, 1, 2, 3, 4, 5, 6].map(g(150, 2000, 200)),
    };
  });
  assert.deepEqual(r.bad, []);
  assert.deepEqual(r.moves, ['h', 'p', 'h', 'h', 'h', 's', 'h']);
  assert.deepEqual(r.pay, [15, 0, 10, 10, -10, 0, -10]);
  assert.deepEqual(r.bets, [100, 500, 200, 300, 400, 300, 400]);
  assert.ok(r.short.every(x => x <= 150), 'a boss never bets more than their stack');
}));

test('career deals are a little kinder, and lean towards the mission', {timeout: 60000}, () => withBrowser(async b => {
  const {ctx, p, errs} = await open(b, {store: {ct_career: {on: true}}});
  const r = await p.evaluate(() => {
    let x = 7; // the same cards on every run
    window.rnd = m => { x = (x * 48271) % 2147483647; return Math.floor(x / 2147483647 * m); };
    const all = {d: true, p: true}, bj = o => Rules.natural(o.me), N = 4000;
    const is = {dbl: o => !bj(o) && Career.best(o.me, o.up, all).m === 'd', soft: o => !bj(o) && Rules.info(o.me).soft};
    const share = (goal, f) => { let n = 0; for (let i = 0; i < N; i++) n += f(Career.opening(goal));
      return n / N; };
    const worth = o => bj(o) ? 1.5 : Career.best(o.me, o.up, all).v;
    return {dbl: share('dbl', is.dbl), dblElse: share('win', is.dbl), soft: share('soft', is.soft), softElse: share('win', is.soft), edge: share('', worth)};
  });
  // a plain deal gives about 9.5% doubles, 9.5% soft hands and an edge just under zero
  assert.ok(r.dbl > .15 && r.dbl < .23, `doubles ${r.dbl}`);
  assert.ok(r.soft > .14 && r.soft < .23, `soft hands ${r.soft}`);
  assert.ok(r.dblElse < .14 && r.softElse < .14, `other missions don't lean: ${r.dblElse} ${r.softElse}`);
  assert.ok(r.edge > .02 && r.edge < .11, `kinder, but only a little: ${r.edge}`);
  assert.deepEqual(errs, []);
  await ctx.close();
}));

test('the whole story plays through and pays once', {timeout: 240000}, () => withBrowser(async b => {
  const PRIZE = [25, 50, 100, 150, 250, 350, 500];
  // each venue is played for real on its own page, from the point a player would reach it
  const venue = async i => {
    const P = Array.from({length: 7}, (_, n) => n < i ? [1, 1, 1, 1] : [0, 0, 0, 0]);
    const {ctx, p, errs} = await open(b, {store: {ct_w: 1000, ct_career: {on: true, P, let: i, seen: i, job: false, sh: [0, 0, 0, 0], got: [...new Array(i).keys()]}}});
    await profile(p, '.cgc');
    for (let k = 0; k < 4; k++) {
      for (let tries = 0; ; tries++) {
        assert.ok(tries < 60, `venue ${i} step ${k} never won`);
        if (!tries) { await tap(p, `[data-a=venue][data-v="${i}"]`); await tap(p, `[data-a=play][data-v="${i},${k}"]`); }
        const t = await play(p);
        if (/complete|see you|beaten/.test(t)) break;
        await tap(p, `#pop [data-a=play]`); // rematch, or start again after going broke
      }
      if (k < 3) while (await has(p, '#pop')) await tap(p, '#pop [data-a=map]');
    }
    assert.equal(await p.evaluate(() => WALLET), 1000 + PRIZE[i], `venue ${i} prize`);
    const s = await saved(p, 'ct_career');
    assert.ok(s.got.includes(i) && s.P[i].every(Boolean), `venue ${i} saved`);
    while (await has(p, '#pop')) await tap(p, '#pop [data-a=map]'); // secret badges, if any, come in between
    await p.clock.runFor(1000);
    if (i < 6) assert.equal(await view(p), 'invite', `venue ${i}: next letter`);
    else assert.ok(await has(p, '[data-a=offer]'), 'the job offer');
    const own = await saved(p, 'ct_shop');
    assert.ok(Object.keys(own.own).length >= 4, `venue ${i} rewards`);
    assert.deepEqual(errs, [], `venue ${i}`);
    const splits = await p.evaluate(() => window.SPLITS || 0);
    await ctx.close();
    return splits;
  };
  const shifts = async () => {
    const {ctx, p, errs} = await open(b, {store: {ct_w: 1000, ct_career: {on: true, P: new Array(7).fill([3, 3, 3, 3]), let: 6, seen: 7, job: false, sh: [0, 0, 0, 0], got: [0, 1, 2, 3, 4, 5, 6]}}});
    await profile(p, '.cgc');
    await tap(p, '[data-a=offer]');
    for (let n = 0; n < 3; n++) await tap(p, '.sc [data-a=offer]');
    await tap(p, '[data-a=takejob]');
    for (let k = 0; k < 4; k++) {
      await tap(p, '[data-a=clock]');
      for (let n = 0; n < 9; n++) {
        const t = await play(p);
        if (/Shift done|Sent home/.test(t)) { assert.equal(t, 'Shift done', `shift ${k}`); break; }
        await tap(p, `[data-a=calm][data-v="${[1, 2, 0, 1][k]}"]`);
      }
      await tap(p, k < 3 ? `#pop [data-a=shift][data-v="${k + 1}"]` : '#pop [data-a=finale]');
    }
    assert.equal(await p.evaluate(() => WALLET), 2000);
    assert.ok(await p.evaluate(() => window.CAUGHT > 0), 'late chips were spotted');
    await tap(p, '#pop [data-a=closepop]'); assert.equal(await has(p, '#pop'), false);
    await tap(p, '[data-a=profile]');
    assert.equal(await p.locator('.tsh i').count(), 8, 'eight trophies');
    // everything won stays after a reload, and can be worn
    await p.evaluate(() => { Object.assign(SHOP.eq, {fm: 'ruby', fd: 'munro', cb: 'legend', chips: 'ashby', title: 'house', frame: 'marquee'}); ls('ct_shop', SHOP); });
    await reload(p);
    assert.equal(await p.evaluate(() => fmEq()), 'ruby');
    assert.ok(await p.evaluate(() => getComputedStyle(document.querySelector('.tbl'), '::before').backgroundImage.includes('gradient')));
    await profile(p, '[data-k=shop]');
    assert.deepEqual(errs, []);
    await ctx.close();
  };
  const r = await Promise.all([shifts(), ...[0, 1, 2].map(venue)]);
  const q = await Promise.all([3, 4, 5, 6].map(venue));
  assert.ok([...r.slice(1), ...q].some(n => n > 0), 'pairs were split');
}));

test('replaying a beaten boss does not pay again', {timeout: 90000}, () => withBrowser(async b => {
  const {p} = await open(b, {store: {ct_w: 1000, ct_career: {on: true, P: [[1, 1, 1, 1], ...new Array(6).fill([0, 0, 0, 0])], let: 1, seen: 1, job: false, sh: [0, 0, 0, 0], got: [0]}}});
  await profile(p, '.cgc');
  await p.evaluate(() => { window.heard = []; const real = sfx; window.sfx = k => { heard.push(k); real(k); }; });
  await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '[data-a=play][data-v="0,3"]');
  // a finger on a button lands on its iPhone switch, and still counts once
  assert.equal(await p.evaluate(() => { const r = document.getElementById('career').shadowRoot; return [...r.querySelectorAll('[data-a]')].filter(b => b.querySelectorAll(':scope > .hpl').length !== 1 || getComputedStyle(b).position === 'static').length; }), 0);
  assert.equal(await p.evaluate(() => { heard.length = 0; document.getElementById('career').shadowRoot.querySelector('.chips button:not(:disabled) .hpl').click(); return heard.filter(k => k === 'chip').length; }), 1);
  for (let n = 0; n < 60 && !/beaten/.test(await play(p)); n++) await tap(p, '#pop [data-a=play]');
  assert.equal(await p.evaluate(() => WALLET), 1000);
  assert.ok(await p.evaluate(() => heard.includes('big')), 'a win has a fanfare');
}));

test('a boss who ends with more wins, and offers a rematch', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: {ct_w: 1000, ct_career: {on: true, P: [...new Array(6).fill([1, 1, 1, 1]), [1, 1, 1, 0]], let: 6, seen: 6, job: false, sh: [0, 0, 0, 0], got: [0, 1, 2, 3, 4, 5]}}});
  await profile(p, '.cgc');
  await p.clock.runFor(1000);
  await tap(p, '[data-a=venue][data-v="6"]'); await tap(p, '[data-a=play][data-v="6,3"]');
  await p.evaluate(() => { // every hand: you 18, him 20, the dealer 19
    const q = [9, 7, 9, 9, 9, 8]; let n = 0;
    window.rnd = m => { let c = n++ % 13; if (c === 6) { return m - 1; } if (c > 6) { c--; } return c % 2 ? 0 : Math.floor((q[c / 2] / 13 + .01) * m); };
  });
  for (let n = 0; n < 10 && !await has(p, '#pop'); n++) { await tap(p, '[data-a=deal]'); await tap(p, '[data-a=mv1][data-v=s]'); await p.clock.runFor(4000); }
  const pop = await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('#pop').textContent);
  assert.match(pop, / wins/); assert.match(pop, /Rematch/);
  assert.equal((await saved(p, 'ct_career')).P[6][3], 0, 'the boss is not beaten');
  assert.equal(await p.evaluate(() => WALLET), 1000, 'and it costs no money');
  assert.deepEqual(errs, []);
}));

test('Hit, Stand, Double and Split sit as on the main table', {timeout: 60000}, () => withBrowser(async b => {
  const at = (p, career) => p.evaluate(career => {
    const r = career ? document.getElementById('career').shadowRoot : document;
    return [...r.querySelectorAll(career ? '[data-a=mv1]' : '.acts2 [data-k=in]')].map(e => { const q = e.getBoundingClientRect(); return {t: e.textContent, x: Math.round(q.x), y: Math.round(q.y)}; });
  }, career);
  // each button's place as column and row, so page margins don't matter
  const grid = l => { const on = k => [...new Set(l.map(e => e[k]))].sort((a, b) => a - b); return l.map(e => `${e.t} ${on('x').indexOf(e.x)},${on('y').indexOf(e.y)}`); };
  const felt = p => p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('.rail').getBoundingClientRect().height);
  for (const size of [[393, 737], [852, 393]]) {
    const {ctx, p, errs} = await open(b, {size, store: {ct_career: {on: true}}});
    let l = [];
    for (let n = 0; n < 20 && l.length < 4; n++) { // a blackjack ends the hand at once, so deal again
      await p.evaluate(() => { document.querySelector('#mine .spot.mn')?.click(); document.querySelector('[data-k=deal]:not(:disabled)')?.click(); });
      await p.clock.runFor(1500);
      l = await at(p, false);
    }
    const main = grid(l);
    assert.equal(main.length, 4);
    await profile(p, '.cgc');
    await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '[data-a=play][data-v="0,0"]');
    const before = await felt(p);
    for (let n = 0; n < 20 && !await has(p, '[data-a=mv1]'); n++) { await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('[data-a=deal]:not(:disabled)')?.click()); await p.clock.runFor(500); }
    assert.deepEqual(grid(await at(p, true)), main, size.join('x'));
    assert.equal(await felt(p), before, 'the felt stays put when the hand starts');
    assert.deepEqual(errs, []);
    await ctx.close();
  }
}));

test('the map swipes between UK and International, and a sheet swipes away', {timeout: 90000}, () => withBrowser(async b => {
  const start = async (c, size, set = {}) => {
    const P = Array.from({length: 7}, (_, i) => i < c ? [3, 2, 3, 3] : [0, 0, 0, 0]);
    const {p, done} = await phone(b, {
      size, timeout: 30000, every: {ct_noask: 1, ct_intro: 1, ct_pnask: 1, ct_v2: 1, ct_swmig: 1, ct_set: {explain: 'off', nbots: 0, ...set}, ct_career: {on: true, P, let: c, seen: c, job: false, sh: [0, 0, 0, 0], got: []}},
    });
    await p.waitForFunction(() => window.Career);
    await profile(p, '.cgc');
    await p.waitForTimeout(500);
    const touch = await touches(p);
    const drag = async (x, y, x2, y2, held) => {
      await touch('touchStart', x, y);
      for (let i = 1; i <= 10; i++) { await touch('touchMove', x + (x2 - x) * i / 10, y + (y2 - y) * i / 10); await p.waitForTimeout(16); }
      if (held) await held();
      await touch('touchEnd');
      await p.waitForTimeout(450);
    };
    const at = () => p.evaluate(() => {
      const r = document.getElementById('career').shadowRoot, on = r.querySelector('.seg [aria-pressed=true]');
      return [on?.textContent, r.querySelectorAll('.mv').length, !!r.querySelector('#mv [data-v="0"]'), !!r.querySelector('#sheet')].join(' ');
    });
    const mid = async sel => p.evaluate(s => { const q = document.getElementById('career').shadowRoot.querySelector(s).getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, sel);
    return {p, drag, at, mid, done};
  };
  const UK = 'UK 1 true false', INTL = 'International 1 false false';
  const full = async size => {
    const {p, drag, at, mid, done} = await start(5, size), [w, h] = size, y = h / 2;
    const was = await at();
    if (was !== UK) await drag(100, y, 300, y);
    assert.equal(await at(), UK, size + ' to UK');
    await drag(300, y, 100, y, async () => {
      if (SHOTS) await p.screenshot({path: `${SHOTS}/${w}-map-swipe.png`});
      assert.equal(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelectorAll('.mv').length), 2, 'both maps show while dragging');
    });
    assert.equal(await at(), INTL, size + ' to International');
    await drag(300, y, 100, y); assert.equal(await at(), INTL, 'nothing past International');
    await drag(100, y, 130, y); assert.equal(await at(), INTL, 'a small slow drag springs back');
    await drag(120, y, 122, y + 120); assert.equal(await at(), INTL, 'up and down does nothing');
    const [px, py] = await mid('.pin[data-v="4"]'); // starting on a pin swipes and never opens it
    await drag(px, py, px + 120, py); assert.equal(await at(), UK, 'a swipe from a pin');
    const [sx, sy] = await mid('.seg [data-v=uk]'), [ix] = await mid('.seg [data-v=intl]');
    await drag(sx, sy, ix, sy); assert.equal(await at(), INTL, 'the switch slides');
    await tap(p, '.seg [data-v=uk]'); await p.waitForTimeout(450); assert.equal(await at(), UK, 'the switch taps');
    await tap(p, '.dock [data-a=venue]'); await p.waitForTimeout(400);
    const [ax, ay] = await mid('#sheet .art'), wide = w > h;
    await drag(ax, ay, ax + (wide ? 40 : 0), ay + (wide ? 0 : 40)); assert.equal(await at(), 'UK 1 true true', 'a short pull keeps the sheet');
    await drag(ax, ay, ax + (wide ? 150 : 0), ay + (wide ? 0 : 150), async () => { if (SHOTS) await p.screenshot({path: `${SHOTS}/${w}-sheet-swipe.png`}); });
    assert.equal(await at(), UK, 'the sheet swipes away');
    await done();
  };
  const early = async () => { // before London is beaten there is no second map, and a swipe doesn't give it away
    const {p, drag, at, done} = await start(2, [393, 737]);
    await drag(300, 350, 80, 350, async () => assert.equal(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelectorAll('.mv').length), 1));
    assert.equal(await at(), ' 1 true false');
    await done();
  };
  const settings = async () => { // animations off: it changes at once. Swiping off: only the switch slides
    const a = await start(5, [393, 737], {anim: 'off'});
    if (await a.at() !== UK) await a.drag(100, 350, 300, 350);
    assert.equal(await a.at(), UK);
    await a.drag(300, 350, 100, 350); assert.equal(await a.at(), INTL);
    await a.done();
    const s = await start(5, [393, 737], {swipe: 'off'}), was = await s.at();
    await s.drag(300, 350, 100, 350); assert.equal(await s.at(), was);
    await s.drag(100, 350, 300, 350); assert.equal(await s.at(), was);
    const [x, y] = await s.mid('.seg [aria-pressed=false]'), [x0] = await s.mid('.seg [aria-pressed=true]');
    await s.drag(x0, y, x, y); assert.notEqual(await s.at(), was);
    await s.done();
  };
  await Promise.all([full([393, 737]), full([852, 393]), early(), settings()]);
}));

test('secret badges and trophies reward how a casino is beaten, and give a clue until then', {timeout: 60000}, () => withBrowser(async b => {
  const NAMES = ['Clean gloves', 'No earpiece', 'Quick exit'], TROPHIES = ['Not a scratch', 'Same crew', 'Gambler Mastermind'];
  const P = new Array(7).fill([1, 1, 1, 1]), got = [0, 1, 2, 3, 4, 5, 6];
  const start = (store = {}, set = {}) => open(b, {store: {ct_w: 1000, ct_set: {anim: 'off', explain: 'off', nbots: 0, level: 'clean', ...set}, ct_career: {on: true, P, let: 6, seen: 7, job: false, sh: [0, 0, 0, 0], got, ...store}}});
  const x = {nc: new Array(7).fill(0), cl: new Array(7).fill(0), cr: new Array(7).fill(''), n: 0, w: ''};
  const badges = p => p.evaluate(n => n.filter(k => BADGES.some(b => b[1] === k) && ls('ct_bdg').includes(k)), NAMES);
  const table = async (p, i, k) => { await tap(p, `[data-a=venue][data-v="${i}"]`); await tap(p, `[data-a=play][data-v="${i},${k}"]`); };
  // wins or loses the next hand for certain by choosing the cards: 20 against 19, or 19 against 20
  // the seventh number decides whether the first cards may be swapped for better ones: the highest keeps them
  const deal = async (p, win) => {
    await p.evaluate(w => { const q = (w ? [9, 9, 8, 9] : [9, 8, 9, 9]).map(n => n / 13 + .01), old = window.rnd; let n = 0; window.rnd = m => { if (n >= 9) { return old(m); } let c = n++; if (c === 6) { return m - 1; } if (c > 6) { c--; } return c % 2 ? 0 : Math.floor(q[c / 2] * m); }; window.RND = old; }, win);
    await tap(p, '[data-a=deal]'); await tap(p, '[data-a=mv1][data-v=s]'); await p.clock.runFor(4000);
    await p.evaluate(() => { window.rnd = window.RND; });
  };

  // a table won without the strategy card moves the full run on
  let {ctx, p, errs} = await start({x: {...x, n: 24, w: 'a', cl: [0, 0, 0, 0, 0, 0, 0]}});
  await profile(p, '.cgc');
  assert.deepEqual(await badges(p), []);
  assert.deepEqual(await p.evaluate(n => BADGES.filter(b => n.includes(b[1])).map(b => [b[1], b[3]()]), [...NAMES, ...TROPHIES]), NAMES.map(n => [n, false]), 'the badges are there to win, not won');
  await p.evaluate(() => { globalThis.BCT = 0; badgeCheck(); });
  assert.deepEqual(await badges(p), [], 'and checking the badges does not hand them out');
  assert.equal(await p.evaluate(() => [8, 9, 10].filter(i => PCAR.trophy(i)).length), 0);
  await table(p, 6, 0);
  for (let n = 0; n < 4; n++) await deal(p, true);
  assert.match(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('#pop').textContent), /Mission complete/);
  let s = await saved(p, 'ct_career');
  assert.deepEqual([s.x.n, s.x.cl[6], s.x.nc[6]], [25, 1, 1]);
  await tap(p, '#pop [data-a=map]');
  await table(p, 6, 0); await deal(p, false); await tap(p, '[data-a=leave]');
  s = await saved(p, 'ct_career');
  assert.deepEqual([s.x.n, s.x.cl[6]], [0, 0], 'walking out while down ends the run');
  assert.deepEqual(errs, []);
  await ctx.close();

  // the strategy card, or another floor manager, moves nothing on. The coach makes no difference
  for (const [card, w, n24] of [[1, 'a', 24], [0, 'b', 24], [0, 'a', 25]]) {
    ({ctx, p} = await start({x: {...x, n: 24, w}, card: [0, 0, 0, 0, 0, 0, card]}, {level: 'coach'}));
    await profile(p, '.cgc'); await table(p, 6, 0);
    for (let n = 0; n < 4; n++) await deal(p, true);
    const {n: at, nc} = (await saved(p, 'ct_career')).x;
    assert.deepEqual([at, nc[6]], [n24, card ? 0 : 1]);
    await ctx.close();
  }

  // the last boss, cleaned out early, finishes all six at once
  ({ctx, p, errs} = await start({P: [...new Array(6).fill([1, 1, 1, 1]), [3, 3, 3, 1]], x: {nc: [0, 0, 0, 0, 0, 0, 7], cl: [0, 0, 0, 0, 0, 0, 3], cr: ['a', 'a', 'a', 'a', 'a', 'a', ''], n: 27, w: 'a'}}));
  await profile(p, '.cgc'); await table(p, 6, 3);
  await p.evaluate(() => { // he bets four times the minimum, so five lost hands empty him
    const old = window.rnd, q = [9, 9, 9, 9, 7, 8]; let n = 0; // you 20, him 18, the dealer 19
    window.rnd = m => { let c = n++ % 13; if (c === 6) { return m - 1; } if (c > 6) { c--; } return c % 2 ? 0 : Math.floor((q[c / 2] / 13 + .01) * m); }; window.RND = old;
  });
  for (let n = 0; n < 9 && !await has(p, '#pop'); n++) { await tap(p, '[data-a=deal]'); await tap(p, '[data-a=mv1][data-v=s]'); await p.clock.runFor(4000); }
  assert.deepEqual(await badges(p), NAMES);
  await tap(p, '#pop [data-a=map]'); // they come after the win, in a popup of their own
  assert.equal(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelectorAll('.sec b').length), 6);
  assert.equal(await p.evaluate(() => WALLET), 1000, 'no money comes with them');
  if (SHOTS) await p.screenshot({path: `${SHOTS}/secret-pop.png`});
  await reload(p);
  assert.deepEqual(await badges(p), NAMES, 'kept after a reload');
  assert.match(await p.evaluate(() => BADGES.find(b => b[1] === 'Quick exit')[2]), /before the tenth hand/, 'once won, it says what for');
  assert.deepEqual(await p.evaluate(() => [8, 9, 10].map(i => PCAR.trophy(i)[0])), TROPHIES);
  assert.ok(!await p.evaluate(n => BADGES.some(b => n.includes(b[1])), TROPHIES), 'a trophy is not a badge too');
  await p.evaluate(() => document.querySelector('[data-k=prof]').click());
  assert.equal(await p.locator('.tsh i').count(), 10);
  assert.equal(await p.locator('.tsh span').count(), 1, 'the job is still to finish');
  assert.deepEqual(errs, []);
  await ctx.close();

  // three stars from before the badges existed count
  ({ctx, p} = await start({P: [[3, 3, 3, 3], ...new Array(6).fill([1, 1, 1, 1])]}));
  await p.evaluate(() => { globalThis.BCT = 0; badgeCheck(); });
  assert.deepEqual(await badges(p), ['Clean gloves']);
  await ctx.close();
}));

// goes to table 0 of Blackpool, loses one hand and walks out
const walkOut = async p => {
  await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '#sheet [data-a=play][data-v="0,0"]');
  await p.evaluate(() => { window.OLD ??= window.rnd; window.rnd = n => Math.trunc(n * 0.72); }); // every card is a ten, so taking one always loses
  await tap(p, '[data-a=deal]'); await tap(p, '[data-a=mv1][data-v=h]'); await p.clock.runFor(3000);
  await p.evaluate(() => { window.rnd = window.OLD; });
  await tap(p, '[data-a=leave]');
};
const text = (p, sel) => p.evaluate(s => document.getElementById('career').shadowRoot.querySelector(s)?.textContent ?? '', sel);

test('the strategy card says what the coach would, for every two cards', {timeout: 60000}, () => withBrowser(async b => {
  const {p} = await open(b, {store: upTo(1)});
  const wrong = await p.evaluate(() => {
    const ranks = [...'A23456789T'], val = r => { if (r === 'A') return 1; return r === 'T' ? 10 : +r; }, bad = [];
    const side = {H: Career.strategyChart('H'), S: Career.strategyChart('S'), P: Career.strategyChart('P')};
    for (const a of ranks) for (const c of ranks) for (const [i, up] of [...'23456789TA'].entries()) {
      const t = val(a) + val(c), hand = [{r: a, s: '♠'}, {r: c, s: '♥'}];
      if ((a === 'A') !== (c === 'A') && t === 11) continue; // blackjack
      let tab = 'H', row = String(t);
      if (t <= 8) row = '5-8';
      if (t >= 17) row = '17+';
      if (a === 'A' || c === 'A') { tab = 'S'; row = `A,${t - 1}`; }
      if (a === c) { tab = 'P'; row = a === 'A' ? 'A,A' : `${val(a)},${val(a)}`; }
      const says = side[tab].find(r => r.name === row).cells[i];
      const move = {Sp: 'p', Ds: 'd'}[says] ?? says.toLowerCase();
      if (!Career.best(hand, {r: up, s: '♠'}, {d: true, p: a === c}).ok(move)) bad.push(`${a}${c} v ${up}: ${says}`);
    }
    return bad;
  });
  assert.deepEqual(wrong, []);
}));

test('a move the strategy chart calls right is right, whatever the hand is made of', {timeout: 60000}, () => withBrowser(async b => {
  const {p} = await open(b, {store: upTo(1)});
  const r = await p.evaluate(() => {
    const H = s => [...s].map(r => ({r, s: '♠'})), ok = (h, up, a, can = {}) => Career.best(H(h), H(up)[0], can).ok(a), wrong = [];
    // every 16 of three cards or more against a 10, without aces
    const grow = (h, t) => {
      if (t === 16 && h.length > 2 && !ok(h, 'T', 'h')) wrong.push(h);
      for (let c = +(h.at(-1) || 2); c <= 9 && t + c <= 16; c++) grow(h + c, t + c);
    };
    grow('', 0);
    return {
      wrong,
      still: [ok('4444', 'T', 's'), ok('T6', '6', 'h'), ok('A7', '7', 'h'), ok('A7', '7', 's'), ok('A7', '9', 'h')],
      noDouble: [ok('A7', '5', 's'), ok('65', '6', 'h'), ok('A7', '5', 'd', {d: true}), ok('65', '6', 'd', {d: true})],
      pairs: [ok('88', '6', 'p', {d: true, p: true}), ok('88', '6', 's'), ok('AA', '6', 'p', {d: true, p: true}), ok('AA', '6', 'h')],
    };
  });
  assert.deepEqual(r.wrong, []);
  assert.deepEqual(r.still, [true, false, false, true, true]);
  assert.deepEqual(r.noDouble, [true, true, true, true]);
  assert.deepEqual(r.pairs, [true, true, true, true]);
}));

test('a double tap never plays a move nobody chose', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(0, {P: [[3, 0, 0, 0], ...new Array(6).fill([0, 0, 0, 0])]})});
  await profile(p, '.cgc');
  if (await view(p) === 'invite') await tap(p, '[data-a=accept]');
  await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '#sheet [data-a=play][data-v="0,1"]'); // 10 right moves in a row
  await p.evaluate(() => { window.rnd = n => Math.trunc(n * 0.25); }); // every card is a 4
  await p.clock.runFor(500);
  const twice = async (sel, dx = 0) => { const r = await p.locator(sel).boundingBox(); await p.mouse.dblclick(r.x + r.width / 2 + dx, r.y + r.height / 2); };
  const you = () => text(p, '.hd .tot'), count = () => text(p, '.goal span:last-child');
  await twice('[data-a=deal]', -20); // Double comes up under this finger
  assert.deepEqual([await you(), await count()], ['8', '0/10'], 'only dealt');
  await p.clock.runFor(300);
  await twice('[data-a=mv1][data-v=h]');
  assert.deepEqual([await you(), await count()], ['12', '1/10'], 'one card, one move');
  await p.clock.runFor(300);
  await twice('[data-a=mv1][data-v=s]');
  assert.deepEqual([await you(), await count()], ['12', '2/10'], 'and the next tap is a move again');
  assert.deepEqual(errs, []);
}));

test('a count that is reached stays reached for the rest of the hand', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(0, {P: [[3, 0, 0, 0], ...new Array(6).fill([0, 0, 0, 0])]})});
  await profile(p, '.cgc');
  if (await view(p) === 'invite') await tap(p, '[data-a=accept]');
  await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '#sheet [data-a=play][data-v="0,1"]'); // 10 right moves in a row
  await p.evaluate(() => { window.rnd = n => Math.trunc(n * 0.25); }); // every card is a 4: hit 8, then stand on 12
  const count = () => text(p, '.goal span:last-child'), move = a => tap(p, `[data-a=mv1][data-v=${a}]`);
  const hand = async (...moves) => { await tap(p, '[data-a=deal]'); for (const a of moves) await move(a); };
  await hand('h', 'h'); assert.equal(await count(), '0/10', 'a wrong move before then starts again');
  await move('s'); await p.clock.runFor(5000);
  for (let n = 0; n < 4; n++) { await hand('h', 's'); await p.clock.runFor(5000); }
  assert.equal(await count(), '9/10');
  await hand('h'); assert.equal(await count(), '10/10');
  await move('h'); assert.equal(await count(), '10/10', 'a wrong move after it changes nothing');
  await move('s'); await p.clock.runFor(6000);
  assert.match(await text(p, '#pop'), /Mission complete/);
  assert.deepEqual(errs, []);
}));

test('three failed tries bring the strategy card: one star, until that table is won', {timeout: 90000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(0, {P: [[1, 1, 1, 0], ...new Array(6).fill([0, 0, 0, 0])], x: {nc: new Array(7).fill(0), cl: new Array(7).fill(0), cr: new Array(7).fill(''), n: 5, w: 'a'}})});
  await profile(p, '.cgc');
  if (await view(p) === 'invite') await tap(p, '[data-a=accept]');
  await walkOut(p); await walkOut(p);
  assert.equal(await has(p, '#pop'), false, 'two tries are not enough');
  await walkOut(p);
  assert.match(await text(p, '#pop'), /strategy card for mission 1 in Blackpool.*1 star at most/);
  await tap(p, '#pop [data-a=closepop]');
  assert.deepEqual((await saved(p, 'ct_career')).card, new Array(7).fill(0), 'no thanks costs nothing');
  await walkOut(p);
  assert.equal(await has(p, '#pop'), false, 'and it does not ask again at once');
  await walkOut(p); await walkOut(p);
  await tap(p, '#pop [data-a=take]');
  assert.equal(await view(p), 'table');
  let s = await saved(p, 'ct_career');
  assert.deepEqual([s.card[0], s.x.n], [1, 0], 'it is kept, and ends the full run');

  // it is still there after closing the app
  await reload(p); await profile(p, '.cgc');
  await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '#sheet [data-a=play][data-v="0,1"]');
  assert.equal(await has(p, '.scd'), false, 'only for that table');
  await tap(p, '[data-a=leave]'); await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '#sheet [data-a=play][data-v="0,0"]');

  // it opens, turns to each side and goes away again
  assert.equal(await has(p, '#strategy'), false);
  await tap(p, '.scd');
  assert.match(await text(p, '#strategy h2'), /^Strategy card$/);
  await tap(p, '[data-a=side][data-v=P]');
  assert.match(await text(p, '#strategy table'), /A,A/);
  await tap(p, '.felt');
  assert.equal(await has(p, '#strategy'), false, 'a tap on the table puts it away');
  const small = p.locator('.scd'), big = p.locator('#strategy');
  const drag = async (at, dx, dy) => {
    const r = await at.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y + dy / 2); await p.mouse.move(x + dx, y + dy); await p.mouse.up();
    await p.clock.runFor(500);
  };
  await drag(small, 0, 90);
  assert.equal(await has(p, '#strategy'), true, 'pulled down');
  await drag(big, 90, 0);
  assert.equal(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('.sides [aria-pressed=true]').textContent), 'Soft');
  await drag(big, 0, -90);
  assert.equal(await has(p, '#strategy'), false, 'swiped up');

  // the bot plays every move right, and still earns one star
  assert.match(await play(p), /Mission complete|The boss/);
  assert.match(await text(p, '#pop'), /100% right moves, with the strategy card.*Replay without the card/);
  s = await saved(p, 'ct_career');
  assert.deepEqual([s.P[0][0], s.card[0], s.f[0][0], s.x.nc[0]], [1, 0, 0, 0], 'one star, the card goes back, and it does not count for No earpiece');
  await tap(p, '#pop [data-a=play]');
  assert.equal(await has(p, '.scd'), false);
  await play(p);
  s = await saved(p, 'ct_career');
  assert.deepEqual([s.P[0][0], s.x.nc[0]], [3, 1], 'a replay without it earns three');
  assert.deepEqual(errs, []);
}));

test('the open strategy card says what you hold, follows a finger and opens sideways too', {timeout: 60000}, () => withBrowser(async b => {
  const store = upTo(0, {P: [[1, 1, 1, 0], ...new Array(6).fill([0, 0, 0, 0])], got: [], card: [1, 0, 0, 0, 0, 0, 0]});
  const {p, errs} = await open(b, {store, motion: 'no-preference'});
  await p.evaluate(() => { SET.anim = 'on'; });
  await profile(p, '.cgc'); await p.clock.runFor(1000);
  if (await view(p) === 'invite') { await tap(p, '[data-a=accept]'); await p.clock.runFor(1000); }
  await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '#sheet [data-a=play][data-v="0,0"]'); await p.clock.runFor(1000);
  // an ace and a six against a queen, which is a 10 on the chart, then two sevens against a nine
  const deal = async ranks => {
    await p.evaluate(q => { let n = 0; window.OLD ??= window.rnd; window.rnd = m => { let c = n++; if (c === 6) { return m - 1; } return c % 2 || c > 5 ? 0 : Math.floor((q[c / 2] / 13 + .01) * m); }; }, ranks);
    await tap(p, '[data-a=deal]');
    await p.evaluate(() => { window.rnd = window.OLD; });
    await p.clock.runFor(600);
  };
  const says = () => text(p, '#strategy h2'), side = () => text(p, '.sides [aria-pressed=true]');
  await deal([0, 5, 11]);
  await tap(p, '.scd'); await p.waitForTimeout(400);
  assert.equal(await says(), 'You have soft 17, the dealer shows 10');
  const middle = async sel => { const r = await p.locator(sel).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const drag = async (sel, dx, dy, look) => {
    const [x, y] = await middle(sel);
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y + dy / 2); await p.mouse.move(x + dx, y + dy);
    const seen = await look?.();
    await p.mouse.up(); await p.clock.runFor(400);
    return seen;
  };
  const top = () => p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('#strategy').style.translate);
  assert.equal(await drag('#strategy', 0, -30, top), '0px -30px', 'it follows the finger');
  assert.ok(await has(p, '#strategy'), 'too short a swipe leaves it');
  await drag('#strategy', -30, 0); assert.equal(await side(), 'Hard');
  await drag('#strategy', 90, 0); assert.equal(await side(), 'Hard', 'nothing before the first side');
  await drag('#strategy', -90, 0); assert.equal(await side(), 'Soft');
  await tap(p, '[data-a=mv1][data-v=s]');
  assert.equal(await has(p, '#strategy'), false, 'a move puts it away');
  await p.clock.runFor(5000);
  await deal([6, 6, 8]);
  await p.setViewportSize({width: 852, height: 393}); await p.clock.runFor(500);
  await drag('.scd', -90, 0);
  assert.equal(await says(), 'You have 14, the dealer shows 9', 'pulled to the left in landscape');
  assert.deepEqual(errs, []);
}));

test('a boss who wins three times offers the strategy card for the rematch', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(0, {P: [[1, 1, 1, 0], ...new Array(6).fill([0, 0, 0, 0])], got: [], f: [[0, 0, 0, 2], ...new Array(6).fill([0, 0, 0, 0])]})});
  await profile(p, '.cgc');
  if (await view(p) === 'invite') await tap(p, '[data-a=accept]');
  await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '#sheet [data-a=play][data-v="0,3"]');
  await p.evaluate(() => { window.rnd = n => Math.trunc(n * 0.72); }); // every card is a ten, so taking one always loses and the boss draws level
  for (let n = 0; n < 10 && !await has(p, '#pop'); n++) { await tap(p, '[data-a=deal]'); await tap(p, '[data-a=mv1][data-v=h]'); await p.clock.runFor(4000); }
  assert.match(await text(p, '#pop'), /Candyfloss Kit wins.*strategy card for the rematch.*1 star at most.*Take the card.*Rematch/);
  await tap(p, '#pop [data-a=take]');
  assert.ok(await has(p, '.scd.top'), 'by the name of the place, as there are no chips there');
  assert.equal((await saved(p, 'ct_career')).card[0], 8);
  assert.deepEqual(errs, []);
}));

test('every screen fits', {timeout: 120000}, () => withBrowser(async b => {
  const SIZES = [[375, 548], [393, 737], [430, 932], [667, 375], [852, 393], [1180, 820], [1440, 900]];
  const bad = [];
  const done = n => Array.from({length: 7}, (_, i) => { if (i < n) return [3, 2, 3, 3]; return i === n ? [1, 1, 1, 0] : [0, 0, 0, 0]; });
  await Promise.all(SIZES.map(async size => {
    for (const [name, c, steps, more] of [
      ['uk', 3, [['map'], ['sheet', '.dock [data-a=venue]'], ['boss', '[data-a=play][data-v="3,3"]'], ['boss dealt', '[data-a=deal]']]],
      ['mission', 0, [['map'], ['sheet', '.dock [data-a=venue]'], ['table', '[data-a=play][data-v="0,0"]'], ['dealt', '[data-a=deal]']]],
      ['card', 3, [['map'], ['sheet', '.dock [data-a=venue]'], ['mission', '[data-a=play][data-v="3,1"]'], ['open', '.scd'], ['dealt', '[data-a=deal]']], {card: [0, 0, 0, 10, 0, 0, 0]}],
      ['boss card', 3, [['map'], ['sheet', '.dock [data-a=venue]'], ['boss', '[data-a=play][data-v="3,3"]'], ['open', '.scd'], ['dealt', '[data-a=deal]']], {card: [0, 0, 0, 10, 0, 0, 0]}],
      ['world', 6, [['map'], ['sheet', '.dock [data-a=venue]']]],
      ['offer', 7, [['map'], ['offer', '[data-a=offer]'], ['line 2', '.sc [data-a=offer]'], ['line 3', '.sc [data-a=offer]'], ['job', '.sc [data-a=offer]'], ['brief', '[data-a=takejob]'], ['shift', '[data-a=clock]']]],
    ]) {
      const {ctx, p, errs} = await open(b, {size, store: {ct_career: {on: true, P: done(c), let: c, seen: c, job: false, sh: [0, 0, 0, 0], got: [], ...more}}});
      await profile(p, '.cgc');
      for (const [step, sel] of steps) {
        if (sel) await tap(p, sel);
        const off = await p.evaluate(() => {
          const r = document.getElementById('career').shadowRoot, out = [];
          r.querySelectorAll('button,.tot,.bet,.cards,h2').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && (q.left < -1 || q.right > innerWidth + 1 || q.top < -1 || q.bottom > innerHeight + 1)) out.push((e.dataset.a || e.className || e.tagName) + ' off screen');
            if (e.matches('.btn') && e.scrollWidth > e.clientWidth + 1) out.push(e.textContent + ' is cut off'); });
          r.querySelectorAll('#pop>div,#sheet>div,.felt').forEach(e => { if (e.scrollHeight > e.clientHeight + 1) out.push((e.className || 'panel') + ' overflows by ' + (e.scrollHeight - e.clientHeight)); });
          return [...new Set(out)];
        });
        off.forEach(o => bad.push(`${size.join('x')} ${name} ${step}: ${o}`));
        if (SHOTS) await p.screenshot({path: `${SHOTS}/${size[0]}-${name}-${step}.png`.replaceAll(' ', '_')});
      }
      errs.forEach(e => bad.push(`${size.join('x')} ${name}: ${e}`));
      await ctx.close();
    }
  }));
  assert.deepEqual(bad, []);
}));

/* a player who has cleared the first `n` casinos; `let` is the last invitation they answered */
const upTo = (n, more = {}) => ({ct_w: 1000, ct_career: {on: true, P: Array.from({length: 7}, (_, i) => i < n ? [3, 3, 3, 3] : [0, 0, 0, 0]), let: n, seen: n, job: false, sh: [0, 0, 0, 0], got: [...new Array(n).keys()], ...more}});

test('letters from abroad fly there: the boarding pass, the flight and the casino', {timeout: 60000}, () => withBrowser(async b => {
  await Promise.all([[4, 'Monte Carlo'], [5, 'Dallas'], [6, 'Las Vegas']].map(async ([n, city]) => {
    const {ctx, p, errs} = await open(b, {store: upTo(n, {let: n - 1}), motion: n < 6 ? 'no-preference' : 'reduce'}); // two flights are flown, one lands at once
    await p.evaluate(n => { SET.anim = n < 6 ? 'on' : 'off'; }, n);
    await profile(p, '.cgc');
    assert.equal(await view(p), 'invite', city);
    await tap(p, '.env'); await p.clock.runFor(2500);
    await tap(p, '[data-a=accept]');
    assert.equal(await view(p), 'flight');
    assert.match(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('.pass').textContent), new RegExp(city));
    await tap(p, '[data-a=board]');
    for (let i = 0; i < 20 && !await has(p, '#sheet'); i++) await p.clock.runFor(500);
    assert.ok(await has(p, '#sheet'), 'the casino opens on landing');
    assert.equal((await saved(p, 'ct_career')).let, n);
    await tap(p, '[data-a=shut], #sheet [data-a=shut]').catch(() => p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('#sheet').click()));
    assert.equal(await has(p, '#sheet'), false);
    assert.deepEqual(errs, []);
    await ctx.close();
  }));
}));

test('with the job taken, Las Vegas opens the shifts, and its tables are still there', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(7, {let: 6, job: true, sh: [2, 0, 0, 0]})});
  await profile(p, '.cgc');
  await tap(p, '[data-a=venue][data-v="6"]');
  assert.equal(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelectorAll('#sheet [data-a=shift]:not(:disabled)').length), 2, 'the shift passed and the next one');
  await tap(p, '#sheet [data-a=tables]');
  assert.equal(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelectorAll('#sheet [data-a=play]:not(:disabled)').length), 4);
  assert.deepEqual(errs, []);
}));

test('the hand counter at a boss table fills up as the hands go by', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: {ct_w: 1000, ct_career: {on: true, P: [[3, 3, 3, 0], ...new Array(6).fill([0, 0, 0, 0])], let: 0, seen: 0, job: false, sh: [0, 0, 0, 0], got: []}}});
  await profile(p, '.cgc');
  await p.clock.runFor(1000);
  await tap(p, '.pin, [data-a=venue]');
  await tap(p, '[data-a=play][data-v="0,3"]');
  const bar = () => p.evaluate(() => { const e = document.getElementById('career').shadowRoot.querySelector('.vs .tot'); return [e.textContent, e.style.getPropertyValue('--n')]; });
  assert.deepEqual(await bar(), ['Hand 1 of 10', '10%']);
  // the money at the top is on the same side as the hand it belongs to, and the two hands sit level
  await tap(p, '[data-a=deal]');
  const at = await p.evaluate(() => { const R = document.getElementById('career').shadowRoot, x = q => [...R.querySelectorAll(q)].map(e => e.textContent.startsWith('You')); return {money: x('.vs > div'), seats: x('.seat'), tops: [...R.querySelectorAll('.duel .cards')].map(e => Math.round(e.getBoundingClientRect().top))}; });
  assert.deepEqual(at.money, at.seats); assert.equal(at.tops[0], at.tops[1]);
  for (let i = 0; i < 200 && (await bar())[0] !== 'Hand 3 of 10'; i++) { await p.evaluate(BOT); await p.clock.runFor(700); }
  assert.deepEqual(await bar(), ['Hand 3 of 10', '30%']);
  assert.deepEqual(errs, []);
}));

test('trophies have their own side of the card, and a beaten boss talks at the table', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(7, {let: 6, job: true, sh: [1, 1, 1, 1], got: [0, 1, 2, 3, 4, 5, 6, 7], sec: [3, 4]})});
  await p.evaluate(() => { document.querySelector('[data-k=prof]').click(); document.querySelector('#psheet .tsh').click(); });
  const tell = i => p.evaluate(i => { document.querySelector(`#psheet .tcase [data-v="${i}"]`).click(); return document.querySelector('#psheet').innerText; }, i);
  assert.match(await tell(0), /Won from .* in /);
  assert.match(await tell(7), /Handed over by The Legend/);
  assert.match(await tell(8), /Clear a casino without/);
  const says = await p.evaluate(() => { SHOP.eq.fm = 'kit'; return [tipOf('Result', '<b class="g">Won £10</b>'), tipOf('Result', '<b class="b">Lost £10</b>'), tipOf('Coach', 'Hit')].map(t => !!t.also); });
  assert.deepEqual(says, [true, true, false]);
  assert.ok(await p.evaluate(() => ['kit', 'sonny', 'munro', 'ashby', 'comte', 'ruby', 'b', 'l'].every(k => fm('happy', 60, k).includes('<path'))));
  assert.deepEqual(errs, []);
}));

test('a save from before Dallas was added gets it, unplayed', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: {ct_career: {on: true, P: new Array(6).fill([3, 3, 3, 3]), let: 5, seen: 4, job: true, sh: [1, 1, 0, 0], got: [0, 1, 2, 3, 4, 5]}}});
  await profile(p, '.cgc');
  await p.clock.runFor(1500);
  const s = await saved(p, 'ct_career');
  assert.deepEqual([s.P.length, s.P[5], s.got.includes(5), s.job], [7, [0, 0, 0, 0], false, false]);
  assert.deepEqual(errs, []);
}));

test('the dealer shift: every mistake is explained, and too many end it', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(7, {let: 6, job: true, sh: [1, 0, 0, 0]})});
  await profile(p, '.cgc');
  await tap(p, '[data-a=venue][data-v="6"]'); await tap(p, '#sheet [data-a=shift][data-v="1"]'); await tap(p, '[data-a=clock]');
  const seen = new Set();
  for (let i = 0; i < 60 && !await has(p, '#pop h2'); i++) {
    const step = await p.evaluate(() => {
      const r = document.getElementById('career').shadowRoot, b = [...r.querySelectorAll('[data-a=call]')];
      const read = e => [...e.querySelectorAll('.card')].map(c => ({r: c.querySelector('.cr').textContent.replace('10', 'T'), s: c.querySelector('.cs').textContent}));
      const seat = r.querySelector('.cust .on'), me = read(r.querySelector('.felt > .zone'));
      const right = seat ? {[-100]: 'take', 0: 'push', 100: 'pay', 150: 'bj'}[Career.pay(read(seat), me, 100)] : null;
      if (right) { b.find(x => x.dataset.v !== right).click(); return 'wrong ' + right; }
      const t = Rules.info(me).t; b.find(x => x.dataset.v === (t < 17 ? 'h' : 's')).click(); return 'draw';
    });
    seen.add(step);
    await p.clock.runFor(700);
  }
  assert.ok([...seen].some(s => s.startsWith('wrong')));
  assert.equal(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('#pop h2').textContent), 'Sent home early');
  assert.deepEqual(errs, []);
}));

test('a win with mistakes says how to earn the next star', {timeout: 60000}, () => withBrowser(async b => {
  await Promise.all([[1, 2, 'Make every move right for 3 stars.'], [2, 1, 'Play 90% right for 2 stars.']].map(async ([wrong, stars, tip]) => {
    const {ctx, p, errs} = await open(b, {store: {ct_w: 1000, ct_career: {on: true, P: [[3, 0, 0, 0], ...new Array(6).fill([0, 0, 0, 0])], let: 0, seen: 0, job: false, sh: [0, 0, 0, 0], got: []}}});
    await profile(p, '.cgc');
    await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '#sheet [data-a=play][data-v="0,1"]'); // 10 right moves in a row
    await p.evaluate(() => { globalThis.rnd = n => Math.trunc(n * 0.72); }); // every card is a ten, so taking one on 20 is always wrong
    for (let n = 0; n < wrong; n++) {
      for (let i = 0; i < 20 && !await has(p, '[data-a=deal]:not(:disabled)'); i++) await p.clock.runFor(700);
      await tap(p, '[data-a=deal]');
      for (let i = 0; i < 20 && !await has(p, '[data-a=mv1][data-v=h]:not(:disabled)'); i++) await p.clock.runFor(700);
      await tap(p, '[data-a=mv1][data-v=h]');
      await p.clock.runFor(700);
    }
    assert.equal(await play(p), 'Mission complete');
    const says = await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('#pop').textContent);
    assert.ok(says.includes(tip), says);
    assert.equal((await saved(p, 'ct_career')).P[0][1], stars);
    assert.deepEqual(errs, []);
    await ctx.close();
  }));
}));

test('out of chips ends the mission, and it can be started again', {timeout: 90000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(1)});
  await profile(p, '.cgc');
  await tap(p, '[data-a=venue][data-v="0"]'); await tap(p, '#sheet [data-a=play][data-v="0,0"]');
  await p.evaluate(() => { rnd = n => Math.trunc(n * 0.72); }); // every card is a ten, so taking one always loses
  for (let i = 0; i < 1500 && !await has(p, '#pop h2'); i++) {
    await p.evaluate(() => {
      const r = document.getElementById('career').shadowRoot, on = s => [...r.querySelectorAll(s)].filter(b => !b.disabled);
      const deal = on('[data-a=deal]')[0], chip = on('.chips button').at(-1), hit = on('[data-a=mv1][data-v=h]')[0];
      if (deal) { chip?.click(); on('[data-a=deal]')[0]?.click(); } else hit?.click();
    });
    await p.clock.runFor(700);
  }
  assert.equal(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('#pop h2').textContent), 'Out of chips');
  const on = () => p.evaluate(() => { const e = document.getElementById('career').shadowRoot.activeElement; return e?.dataset.a || e?.getAttribute('role'); });
  assert.equal(await on(), 'dialog', 'the popup takes the focus');
  const phase = await p.evaluate(() => G.phase);
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => G.phase), phase, 'the keyboard never plays the table behind');
  await p.keyboard.press('Shift+Tab'); const last = await on();
  await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab'); assert.equal(await on(), last, 'Tab stays inside it');
  await tap(p, '#pop [data-a=play]');
  assert.equal(await has(p, '#pop'), false);
  assert.equal((await saved(p, 'ct_career')).P[0][0], 3, 'the stars stay');
  assert.equal((await saved(p, 'ct_career')).f[0][0], 1, 'and it was one failed try');
  assert.deepEqual(errs, []);
}));

test('the first letter opens once, and saying yes shows the map of the UK', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(1, {let: 0}), motion: 'no-preference'});
  await p.evaluate(() => { SET.anim = 'on'; });
  await profile(p, '.cgc');
  assert.equal(await view(p), 'invite');
  await tap(p, '.env'); await tap(p, '.env'); await p.clock.runFor(2500);
  assert.ok(await has(p, '#invite.o2'), 'the letter is out');
  await tap(p, '[data-a=accept]'); await p.clock.runFor(1500);
  assert.equal(await view(p), 'map');
  assert.equal((await saved(p, 'ct_career')).let, 1);
  assert.deepEqual(errs, []);
}));

test('without a connection the invitation waits, and the table plays on', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs, asked} = await open(b, {store: {ct_gs: READY}});
  await p.route('**/*' + chunk('career') + '*', r => r.abort());
  await hand(p); await p.waitForTimeout(500); await p.clock.runFor(3000);
  assert.ok(asked.length > 0, 'it was asked for');
  assert.equal(await view(p), null);
  assert.equal(await p.evaluate(() => localStorage.getItem('ct_career')), null);
  assert.deepEqual(errs, []);
}));

test('the dealer shift: drawing wrong and blaming honest players is explained, and costs the job too', {timeout: 60000}, () => withBrowser(async b => {
  const {p, errs} = await open(b, {store: upTo(7, {let: 6, job: true, sh: [1, 0, 0, 0]})});
  await p.evaluate(() => { Math.random = () => .99; });
  await profile(p, '.cgc');
  await tap(p, '[data-a=venue][data-v="6"]'); await tap(p, '#sheet [data-a=shift][data-v="1"]'); await tap(p, '[data-a=clock]');
  const notes = [];
  for (let i = 0; i < 12 && !await has(p, '#pop h2'); i++) {
    const text = await p.evaluate(i => {
      const r = document.getElementById('career').shadowRoot, me = [...r.querySelectorAll('.felt > .zone .card')].map(c => ({r: c.querySelector('.cr').textContent.replace('10', 'T'), s: c.querySelector('.cs').textContent}));
      const drawing = !r.querySelector('.cust .on');
      if (i && drawing) r.querySelector(`[data-a=call][data-v=${Rules.info(me).t < 17 ? 's' : 'h'}]`).click();
      else r.querySelector('[data-a=accuse]').click();
      return r.querySelector('#career, .sc').textContent;
    }, i);
    await p.clock.runFor(700);
    notes.push(text, await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('.sc').textContent));
  }
  assert.match(notes.join(), /did nothing wrong/);
  assert.match(notes.join(), /you must (draw|stand)/);
  assert.equal(await p.evaluate(() => document.getElementById('career').shadowRoot.querySelector('#pop h2').textContent), 'Sent home early');
  assert.deepEqual(errs, []);
}));
