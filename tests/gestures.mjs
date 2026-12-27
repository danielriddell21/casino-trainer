// Gestures: every swipe, drag and hold with real touch events, and that none of them clash.
// Run: node --test tests/gestures.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {offSeason} from './season.mjs';
import pw from './pw.mjs';
import {page} from './serve.mjs';

const browser = await pw.chromium.launch();
test.after(() => browser.close());

// one finger on a phone; `store` is what localStorage holds before the first load
async function phone(store = {}, [width, height] = [393, 737]) {
  const ctx = await browser.newContext({viewport: {width, height}, hasTouch: true, isMobile: true});
  const p = await ctx.newPage(), errs = [];
  p.setDefaultTimeout(5000);
  p.on('pageerror', e => errs.push(e.message));
  await offSeason(p);
  await p.addInitScript(store => {
    localStorage.setItem('ct_noask', '1'); // the app clears it, so every load needs it
    if (localStorage.getItem('seeded')) return;
    localStorage.setItem('seeded', '1');
    const h = [], n = Math.floor(Date.now() / 1000);
    for (let i = 0; i < 40; i++) h.push(['b', n - i * 4000, i % 2 ? 10 : -10, [['T♣5♦', 10, 'Win', 0]], '7♥T♠', [], '', 0]);
    localStorage.setItem('ct_hist', JSON.stringify(h));
    for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
  }, store);
  await p.goto(page);
  await p.waitForTimeout(1200);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
  const touch2 = (type, d) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: 196, y: 560 - d, id: 0}, {x: 196, y: 560 + d, id: 1}]});
  const drag = async (x, y, x2, y2, {steps = 10, wait = 650} = {}) => {
    await touch('touchStart', x, y);
    for (let i = 1; i <= steps; i++) { await touch('touchMove', x + (x2 - x) * i / steps, y + (y2 - y) * i / steps); await p.waitForTimeout(16); }
    await touch('touchEnd');
    await p.waitForTimeout(wait);
  };
  const mid = async sel => { const b = await p.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const tap = async (sel, wait = 550) => { await p.locator(sel).first().tap(); await p.waitForTimeout(wait); };
  const at = () => p.evaluate(() => NAV.g + ' ' + NAV.v);
  const go = async (g, v) => { await p.evaluate(([g, v]) => { NAV.g = g; NAV.v = v; show(); }, [g, v]); await p.waitForTimeout(700); };
  const done = async () => { assert.deepEqual(errs, []); await ctx.close(); };
  return {p, touch, touch2, drag, mid, tap, at, go, done, ev: (f, a) => p.evaluate(f, a)};
}
// deals until it is the player's turn
async function deal({p, ev}) {
  for (let k = 0; k < 12 && !await ev(() => G.phase === 'act'); k++) {
    await ev(() => {
      SET.explain = 'off'; SET.level = 'clean'; SET.bots = ['', '', '', '']; SET.anim = 'fast';
      if (['bet', 'done'].includes(G.phase)) { G.bet = 10; render(); document.querySelector('#ctl :is([data-k=deal],[data-k=again])')?.click(); }
    });
    for (let i = 0; i < 25 && !await ev(() => G.phase === 'act' || G.phase === 'done'); i++) await p.waitForTimeout(120);
  }
  assert.equal(await ev(() => G.phase), 'act');
}
const STATS = [300, 85, 100, 85], BACK = [100, 85, 300, 85]; // a swipe on the stats row to the next page, and back

test.describe('gestures', {concurrency: 4}, () => {
test('the player card turns over sideways, and right goes back to its front', async () => {
  const {drag, tap, ev, at, p, done} = await phone();
  const is = () => ev(() => [PSC.y, PBACK, PCS, $('psheet').style.rotate].join()), turn = async (...a) => { await drag(...a); await p.waitForTimeout(600); };
  await tap('#wal');
  for (const [a, b] of [[300, 120], [100, 280]]) {
    await turn(a, 450, b, 455); assert.equal(await is(), '0,true,,', 'over to Settings');
    await turn(a, 450, b, 455); assert.equal(await is(), '0,false,,', 'and back');
  }
  await turn(200, 450, 240, 450); assert.equal(await is(), '0,false,,', 'a short one springs back');
  await turn(5, 450, 200, 450); assert.equal(await is(), '0,false,,', 'the screen edge is left to the phone');
  for (const k of ['s', 'p']) {
    await tap(`#pfront [data-k=pcs][data-v=${k}]`); assert.equal(await is(), `0,false,${k},`);
    await turn(300, 450, 120, 450); assert.equal(await is(), `0,false,${k},`, 'left does nothing there');
    await turn(100, 450, 280, 450); assert.equal(await is(), '0,false,,', 'right goes back to the front, and does not turn it');
  }
  assert.equal(await at(), 'bj play');
  await ev(() => { SET.swipe = 'off'; }); await turn(300, 450, 120, 450); assert.equal(await is(), '0,false,,', 'swiping off');
  await tap('[data-k=open]', 700); assert.equal(await is(), '0,true,,', 'the button still turns it');
  await done();
});

test('the two cards pull down, scroll inside and go back up', async () => {
  const {drag, tap, mid, ev, at, p, done} = await phone();
  const open = () => ev(() => ['CSC', 'PSC'].filter(k => window[k].y === 0).join());
  await tap('#wal'); assert.equal(await open(), 'PSC');
  await drag(200, 600, 200, 350); assert.equal(await open(), '', 'the front has nothing to scroll: a swipe up puts it back'); await tap('#wal');
  await tap('[data-k=open]', 700); assert.ok(await ev(() => PBACK), 'the card turns over to Settings');
  await drag(200, 600, 200, 350); assert.equal(await open(), 'PSC', 'scrolling the settings keeps it open'); assert.ok(await ev(() => $('profbody').scrollTop > 50));
  await tap('[data-k=setrow][data-v=bots]', 200); const [nx, ny] = await mid('[data-v="s_nb|2"]'); await drag(nx, ny, nx + 90, ny); assert.equal(await ev(() => botN()), 4, 'the player count slides'); assert.ok(await ev(() => PBACK), 'and never turns the card');
  await tap('[data-k=setback]', 700); assert.ok(await ev(() => !PBACK)); assert.equal(await open(), 'PSC', 'Settings turns back to the player card');
  await tap('#psshop'); assert.ok(await ev(() => !$('shop').hidden));
  const [bx, by] = await mid('#shtab'); assert.ok(await ev(() => $('shtab').scrollWidth > $('shtab').clientWidth + 1), 'the shop has more tabs than fit');
  await drag(bx + 90, by, bx - 90, by); assert.ok(await ev(() => $('shtab').scrollLeft > 50), 'the tabs scroll sideways');
  await p.keyboard.press('Escape'); assert.ok(await ev(() => $('shop').hidden)); assert.equal(await open(), '', 'the shop is a page: Escape goes back to the table');
  await tap('#wal');
  await drag(200, 130, 200, 20); assert.equal(await open(), '');
  await drag(290, 30, 280, 330); assert.equal(await open(), 'PSC', 'pull down');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400); assert.equal(await open(), '');
  await drag(300, 30, 120, 36); assert.equal(await at(), 'bj play', 'sideways from a card does nothing');
  await tap('#scard'); assert.equal(await open(), 'CSC');
  const [x, y] = await mid('#chart');
  await drag(x + 90, y, x - 90, y); assert.equal(await ev(() => CHSEC), 'S'); assert.equal(await open(), 'CSC');
  await tap('#chsec [data-v=H]'); await tap('#chart td', 300); assert.match(await ev(() => $('csbody').textContent), /^Hard 5-8 vs 2Hit/, 'a square explains itself on the card'); assert.equal(await ev(() => document.querySelectorAll('.sheet:not([hidden])').length), 0, 'nothing opens on top');
  await drag(x, y + 100, x, y - 120); assert.equal(await open(), '');
  await ev(() => { NAV.g = 'rl'; show(); }); await tap('#scard'); await tap('#rpay [data-v=split]', 200); assert.match(await ev(() => $('csbody').textContent), /^Split17 to 1/); await drag(300, 300, 120, 300); assert.equal(await ev(() => RCSEC), 'plan', 'sideways anywhere on the card changes its tab');
  await drag(200, 400, 200, 250); assert.equal(await open(), 'CSC', 'the bet plan scrolls'); assert.ok(await ev(() => $('rplan').scrollTop > 30)); const [hx, hy] = await mid('#csheet .cpull'); await drag(hx, hy, hx, hy - 250); assert.equal(await open(), ''); await ev(() => { NAV.g = 'bj'; show(); });
  await tap('#scard'); await p.touchscreen.tap(200, 725); await p.waitForTimeout(400); assert.equal(await open(), '', 'a tap outside closes it');
  assert.equal(await at(), 'bj play');
  await ev(() => $('wal').click()); await p.waitForTimeout(500); assert.equal(await open(), 'PSC', 'a click without a finger works too');
  await done();
});

test('the card switches slide without changing its tab', async () => {
  const {touch, drag, tap, mid, ev, p, done} = await phone();
  await tap('#scard', 700);
  const was = await ev(() => CHSEC), pill = n => ev(n => +document.querySelectorAll('#csmode .cs')[n].style.getPropertyValue('--sp'), n);
  let [x, y] = await mid('#csmode [data-v=coach]');
  await touch('touchStart', x, y); for (let i = 1; i <= 6; i++) await touch('touchMove', x + i * 10, y);
  const part = await pill(0); assert.ok(part > 0.2 && part < 1, 'the green pill follows the finger: ' + part);
  await touch('touchEnd'); await p.waitForTimeout(400);
  assert.equal(await ev(() => SET.level), 'score'); assert.equal(await pill(0), 1);
  await drag(x, y, x + 230, y); assert.equal(await ev(() => SET.level), 'clean');
  await drag(x + 230, y, x - 20, y); assert.equal(await ev(() => SET.level), 'coach');
  [x, y] = await mid('#csmode [data-v=why]');
  await drag(x, y, x - 40, y); assert.equal(await ev(() => SET.detail), 'short', 'a short swipe moves one');
  await drag(x, y, x + 220, y); assert.equal(await ev(() => SET.detail), 'maths');
  await tap('#csmode [data-v=why]', 300); assert.equal(await ev(() => SET.detail), 'why'); assert.equal(await pill(1), 1);
  [x, y] = await mid('#csmode [data-v=why]'); // Maths is taller, so the switch has moved
  await ev(() => { SET.swipe = 'off'; }); await drag(x, y, x + 60, y); assert.equal(await ev(() => SET.detail), 'maths', 'works with swiping off');
  assert.equal(await ev(() => CHSEC), was); assert.ok(await ev(() => CSC.y === 0), 'the card stays open');
  await drag(x, y, x, y - 200); assert.ok(await ev(() => CSC.y === 1), 'a swipe up from the switches still closes it');
  await done();
});

test('Rounds and Over time slide, the rest of History changes page', async () => {
  const {touch, drag, tap, mid, at, ev, p, go, done} = await phone();
  await go('bj', 'hist');
  const [x, y] = await mid('#hsec [data-v=rounds]');
  await touch('touchStart', x, y); for (let i = 1; i <= 8; i++) await touch('touchMove', x + i * 10, y);
  const part = await ev(() => +$('hsec').style.getPropertyValue('--sp')); assert.ok(part > 0.2 && part < 1, 'the gold half follows the finger: ' + part);
  await touch('touchMove', x + 130, y); await touch('touchEnd'); await p.waitForTimeout(400);
  assert.equal(await ev(() => HSEC), 'time'); assert.ok(await ev(() => !!document.querySelector('#histbody [data-k=hses],#histbody .hsc,#histbody .note')));
  await drag(x + 180, y, x + 220, y); assert.equal(await ev(() => HSEC), 'time'); assert.equal(await at(), 'bj hist', 'no page change past the end');
  await drag(x + 180, y, x + 135, y); assert.equal(await ev(() => HSEC), 'rounds', 'a short swipe moves it');
  await tap('#hsec [data-v=time]', 300); assert.equal(await ev(() => HSEC), 'time');
  await drag(100, 500, 300, 500); assert.equal(await at(), 'bj prac', 'below it, a swipe still changes page');
  await done();
});

test('the week bar in Rounds turns by itself', async () => {
  const {drag, mid, at, ev, p, go, done} = await phone();
  await go('bj', 'hist');
  const y = (await mid('#hwks'))[1];
  for (let w = -1; w >= -4; w--) { await drag(100, y, 310, y); await p.waitForTimeout(700); assert.equal(await ev(() => HW), Math.max(-3, w)); assert.equal(await at(), 'bj hist'); }
  await drag(310, y, 100, y); await p.waitForTimeout(700); assert.equal(await ev(() => HW), -2);
  const hy = (await mid('#hwkh'))[1];
  await drag(310, hy, 180, hy); await p.waitForTimeout(700); assert.equal(await ev(() => HW), -1, 'its heading swipes too');
  await drag(120, hy, 250, hy); await p.waitForTimeout(700); assert.equal(await ev(() => HW), -2); assert.equal(await at(), 'bj hist');
  await ev(() => { document.querySelectorAll('#hwkh button').forEach(b => { b.click(); }); }); await p.waitForTimeout(500); assert.equal(await ev(() => HW), -2, 'back and forward again');
  await ev(() => { const b = document.querySelector('#hwkh button:last-child'); b.click(); b.click(); }); await p.waitForTimeout(500); assert.equal(await ev(() => [HW, $('hwks').scrollLeft / $('hwks').clientWidth].join()), '0,3', 'two quick taps go two weeks'); await ev(() => hwkTo(-2)); await p.waitForTimeout(500);
  await drag(200, y, 222, y); await p.waitForTimeout(400); assert.equal(await ev(() => [HW, HD].join()), '-2,', 'a short one springs back and picks no day');
  await p.setViewportSize({width: 737, height: 393}); await p.waitForTimeout(400); assert.equal(await ev(() => HW), -2, 'turning the phone keeps the week');
  await done();
});

test('the game switch slides on every page', async () => {
  const {touch, drag, tap, at, ev, p, done} = await phone();
  await touch('touchStart', 50, 30); for (let x = 60; x <= 110; x += 10) await touch('touchMove', x, 30);
  const half = await ev(() => +document.querySelector('.seg').style.getPropertyValue('--gp'));
  assert.ok(half > 0.2 && half < 1, 'the gold half follows the finger: ' + half);
  await touch('touchEnd'); await p.waitForTimeout(700); assert.equal(await at(), 'rl play');
  await drag(170, 30, 190, 30); assert.equal(await at(), 'rl play', 'no page or game past the end');
  await drag(170, 30, 70, 30); assert.equal(await at(), 'bj play');
  for (const v of ['prac', 'hist']) { await tap('#v_' + v, 900); await drag(50, 30, 150, 30); assert.equal(await at(), 'rl ' + v); await drag(170, 30, 70, 30); assert.equal(await at(), 'bj ' + v); }
  assert.equal(await ev(() => [...hPick()].every(x => x.r.every(r => r[0] === 'b'))), true, 'History shows that game');
  await done();
});

test('pages swipe, and a hand in play is safe', async () => {
  const {drag, tap, mid, at, ev, p, go, done} = await phone();
  const colour = () => ev(() => $('cchip').style.backgroundColor), seen = new Set([await colour()]);
  await tap('#v_prac', 900); seen.add(await colour()); await tap('#v_hist', 900); seen.add(await colour());
  assert.equal(seen.size, 3, 'a chip colour for each page');
  await drag(8, 400, 300, 400); assert.equal(await at(), 'bj hist', 'the screen edge belongs to the phone');
  await drag(200, 500, 200, 300); assert.ok(await ev(() => $('histbody').scrollTop > 30)); assert.equal(await at(), 'bj hist');
  await drag(...BACK, {steps: 5, wait: 40}); await drag(...BACK, {steps: 5, wait: 1000});
  assert.ok(await ev(() => CP === pgIdx() && [...document.querySelectorAll('section.panel:not([hidden])')].every(e => !e.style.transform && !e.style.opacity)), 'two quick swipes land cleanly');
  await go('bj', 'play'); await deal({p, ev});
  const [x, y] = await mid('#ctl [data-v=H]');
  await drag(x - 40, y, x + 80, y); assert.equal(await at(), 'bj play', 'Hit and Stand ignore swipes');
  await drag(...STATS); assert.equal(await at(), 'bj prac'); await drag(...BACK);
  assert.equal(await at(), 'bj play'); assert.equal(await ev(() => G.phase), 'act', 'the hand is still there');
  const [mx, my] = await mid('#mine');
  await drag(mx + 80, my, mx - 100, my); assert.equal(await at(), 'bj prac', 'the table swipes too');
  await drag(...BACK); assert.equal(await ev(() => G.phase), 'act');
  await done();
});

test('the card opens on your hand, whoever is acting', async () => {
  const {tap, ev, p, go, done} = await phone();
  await go('bj', 'play');
  for (const phase of ['act', 'pause', 'confirm', 'busy']) for (const [cards, sec, row, title] of [['T3', 'H', '13', 'Your 13 vs 6Stand'], ['A6', 'S', 'A,6', 'Your soft 17 vs 6Double'], ['88', 'P', '8,8', 'Your pair of 8s vs 6Split'], ['247', 'H', '13', 'Your 13 vs 6Stand']]) {
    await ev(([phase, cards]) => {
      const c = r => ({r: r === 'T' ? '10' : r, s: '♠'}), h = {cards: [...cards].map(c), bet: 10}; // the round itself is not running
      previewSeats(); you().hands = [h]; you().sit = false; G.dealer = [c('6')]; G.phase = phase; G.cur = null;
      if (phase === 'act') { G.cur = {h, up: 6}; G.opts = legal(h.cards, 6, {dbl: cards.length === 2, split: isPair(h.cards)}); G.best = bestAct(G.opts); }
    }, [phase, cards]);
    await tap('#scard', 600);
    const got = await ev(() => ({sec: CHSEC, sel: [...document.querySelectorAll('#chart td.sel')].map(e => e.dataset.v.split('|').slice(0, 2).join('|')), h: $('csbody').querySelector('h4').textContent}));
    assert.deepEqual(got, {sec, sel: [row + '|6'], h: title}, phase + ' ' + cards);
    await p.keyboard.press('Escape'); await p.waitForTimeout(350);
  }
  await ev(() => { G.phase = 'bet'; }); await tap('#scard', 600);
  assert.equal(await ev(() => document.querySelectorAll('#chart td.sel').length), 0, 'no hand, no square');
  await done();
});

test('every explanation fits its space', async () => {
  for (const size of [[375, 667], [393, 737], [430, 932], [852, 393]]) {
    const {ev, done} = await phone({ct_set: {anim: 'off'}}, size);
    assert.deepEqual(await ev(() => {
      const bad = [], fits = v => { CSEL = v; csRender(false); const b = $('csbody'); if (b.lastChild.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 1) bad.push(SET.detail + ' ' + v); };
      for (const d of ['short', 'why', 'maths']) {
        SET.detail = d; NAV.g = 'bj'; show(); CSC.open();
        for (const s of ['H', 'S', 'P']) { CHSEC = s; fits(null); [...document.querySelectorAll('#chart td')].map(e => e.dataset.v).forEach(fits); }
        if (d === 'why' && $('csbody').offsetHeight > 72 && innerHeight > 600) bad.push('a gap under two lines');
        NAV.g = 'rl'; show(); CSC.open(); RBETS.slice(0, 10).forEach(x => fits(x[0]));
      }
      return bad;
    }), [], size.join('x'));
    await done();
  }
});

test('the roulette board takes taps and holds, and a swipe on it changes page without betting', async () => {
  const {touch, drag, tap, mid, at, ev, p, go, done} = await phone();
  await go('rl', 'play'); const [x, y] = await mid('#lay [data-v=n17]');
  await drag(x + 60, y, x - 140, y); assert.ok(await ev(() => !rTotal())); assert.equal(await at(), 'rl prac');
  await go('rl', 'play'); await drag(x, y, x - 40, y, {steps: 20, wait: 500}); assert.ok(await ev(() => !rTotal()), 'a short slide does not bet');
  assert.equal(await at(), 'rl play');
  await tap('#rv_track', 300); const [tx, ty] = await mid('#track'); await drag(tx + 60, ty, tx - 140, ty);
  assert.ok(await ev(() => !rTotal())); assert.equal(await at(), 'rl prac'); await go('rl', 'play'); await tap('#rv_grid', 300);
  await tap('#lay [data-v=n17]', 200); assert.ok(await ev(() => rTotal() > 0));
  await touch('touchStart', x, y); await p.waitForTimeout(700); assert.ok(await ev(() => RINGON), 'holding opens the bet ring');
  await touch('touchEnd'); await p.waitForTimeout(300);
  await tap('#rspin', 400); assert.ok(await ev(() => !!RSPIN));
  await drag(...STATS); await drag(200, 705, 330, 705); await drag(150, 30, 60, 30);
  assert.equal(await at(), 'rl play', 'nothing changes page or game mid-spin');
  await done();
});

test('practice: the table swipes, the answers do not, the answer card goes on', async () => {
  const {drag, tap, mid, at, ev, go, done} = await phone();
  await go('bj', 'prac'); await tap('#s_bd [data-k=prgo][data-v=smart]');
  const [ax, ay] = await mid('#s_bd .acts');
  await drag(ax + 80, ay, ax - 100, ay); assert.equal(await at(), 'bj prac'); assert.equal(await ev(() => DS.n), 0);
  await ev(() => document.querySelector('#s_bd [data-k=dr][data-v=' + (DR.best === 'H' ? 'S' : 'H') + ']').click());
  await ev(() => new Promise(ok => setTimeout(ok, 700)));
  assert.ok(await ev(() => $('fbw').classList.contains('on') && !$('drnx').hidden), 'a wrong answer shows the card');
  const [fx, fy] = await mid('#fbw'); await drag(fx + 20, fy, fx - 20, fy); await ev(() => new Promise(ok => setTimeout(ok, 400)));
  assert.ok(await ev(() => $('fbw').classList.contains('on')), 'half a swipe lets it fall back');
  await drag(fx + 80, fy, fx - 90, fy);
  assert.ok(await ev(() => !$('fbw').classList.contains('on'))); assert.equal(await at(), 'bj prac');
  const [x, y] = await mid('#s_bd .dtbl');
  await drag(x + 80, y, x - 100, y); assert.equal(await at(), 'bj hist');
  await done();
});

test('no text can be highlighted, except where you type or copy', async () => {
  const {ev, done} = await phone();
  const bad = await ev(() => {
    const host = document.body.appendChild(document.createElement('div')); // career mode lives in a shadow root like this
    host.attachShadow({mode: 'open'}).innerHTML = '<main><p>Story</p></main>';
    const all = [...document.body.querySelectorAll('*'), host.shadowRoot.querySelector('p')].filter(e => !e.matches('input,textarea,select,option,script,style'));
    const out = all.filter(e => getComputedStyle(e).userSelect !== 'none').map(e => e.tagName + '#' + e.id);
    host.remove(); return out;
  });
  assert.deepEqual(bad, []);
  assert.equal(await ev(() => { const t = document.body.appendChild(document.createElement('textarea')), v = getComputedStyle(t).userSelect; t.remove(); return v; }), 'text');
  await done();
});

test('nothing makes the page wider than the screen', async () => {
  const {touch, tap, go, p, ev, done} = await phone();
  const wide = () => ev(() => document.documentElement.scrollWidth - document.documentElement.clientWidth + Math.abs(scrollX) + Math.abs(visualViewport.pageLeft));
  assert.equal(await wide(), 0);
  for (const [g, v] of [['bj', 'play'], ['bj', 'prac'], ['bj', 'hist'], ['rl', 'play'], ['rl', 'prac']]) {
    await go(g, v);
    for (const [from, to] of [[330, 60], [60, 330]]) {
      await touch('touchStart', from, 200);
      for (let i = 1; i <= 8; i++) { await touch('touchMove', from + (to - from) * i / 8, 200); await p.waitForTimeout(16); assert.equal(await wide(), 0, `${g} ${v} while swiping`); }
      await touch('touchEnd');
      for (let i = 0; i < 6; i++) { assert.equal(await wide(), 0, `${g} ${v} as the page changes`); await p.waitForTimeout(60); }
    }
  }
  for (const c of ['CSC', 'PSC']) for (const y of [0.9, 0.5, 0.1, 0]) { await ev(([c, y]) => window[c].draw(y), [c, y]); assert.equal(await wide(), 0, c + ' at ' + y); }
  await done();
});

test('a tap that slides a little still counts', async () => {
  const {drag, tap, mid, at, ev, done} = await phone();
  await tap('#mine .spot.mn', 300); const [x, y] = await mid('#ctl [data-k=deal]');
  await drag(x, y, x + 13, y + 2, {steps: 3, wait: 900});
  assert.notEqual(await ev(() => G.phase), 'bet'); assert.equal(await at(), 'bj play');
  await done();
});

test('the tap that opens the player card never presses something on it', async () => {
  const {p, tap, ev, done} = await phone();
  // a slow phone sends the click late, when the card is already under the finger
  await ev(() => addEventListener('pointerup', () => { document.querySelector('#pfront [data-k=pcs]').dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail: 1})); $('cdim').dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail: 1})); }, {once: true}));
  await tap('#wal', 700); assert.deepEqual(await ev(() => [PSC.y, PCS]), [0, ''], 'the front of the card, open');
  await p.locator('#pfront [data-k=pcs]').first().tap(); await p.waitForTimeout(100); assert.notEqual(await ev(() => PCS), '', 'a tap of its own still works');
  await done();
});

test('swiping is switched on once, and can be turned off', async () => {
  const old = await phone({ct_set: {swipe: 'off'}});
  assert.equal(await old.ev(() => SET.swipe), 'on', 'players who had it off get it once');
  await old.done();
  const {drag, tap, at, ev, done} = await phone({ct_set: {swipe: 'off'}, ct_swmig: 1});
  assert.equal(await ev(() => SET.swipe), 'off', 'after that their own choice stays');
  await drag(...STATS); assert.equal(await at(), 'bj play');
  await drag(50, 30, 150, 30); assert.equal(await at(), 'bj play');
  await drag(60, 705, 200, 705); assert.equal(await at(), 'bj prac', 'the chip is a slider, so it always drags');
  await drag(200, 705, 225, 705, {steps: 3, wait: 900}); assert.equal(await at(), 'bj hist', 'a flick moves one page');
  await tap('#scard'); await drag(200, 400, 200, 200); assert.equal(await ev(() => CSC.y), 1, 'the cards always pull');
  await tap('#wal'); await tap('[data-k=open]', 700); await tap('[data-k=setjump][data-v=feel]', 900); await tap('#profbody [data-v*=s_swp]');
  assert.equal(await ev(() => ls('ct_set').swipe), 'on', 'the switch is in Feel');
  await done();
});
});

// The phone can take a touch away part way (a call, a notification, its own gesture), or never say it ended.
test('a drag that is cut short, flicked or lost never leaves a slider stuck', async () => {
  const {touch, mid, ev, p, go, done} = await phone();
  await go('bj', 'hist');
  const [x, y] = await mid('#hsec [data-v=rounds]');
  const slide = async (steps, end) => { await touch('touchStart', x, y); for (const d of steps) await touch('touchMove', x + d, y); if (end) await touch(end); await p.waitForTimeout(400); };
  const back = async () => { await ev(() => $('hsec').firstElementChild.click()); await p.waitForTimeout(300); };
  const state = () => ev(() => [HSEC, $('hsec').classList.contains('drag'), $('hsec').style.getPropertyValue('--sp')]);
  const cancel = () => ev(() => $('hsec').dispatchEvent(new PointerEvent('pointercancel', {bubbles: true, pointerId: window.PID})));
  await ev(() => addEventListener('pointerdown', e => { window.PID = e.pointerId; }, true));
  await slide([20, 50, 80]); await cancel(); await touch('touchEnd'); await p.waitForTimeout(300);
  assert.deepEqual(await state(), ['time', false, '1'], 'taken away part way: it goes where the finger was heading'); await back();
  await slide([60], 'touchEnd'); assert.deepEqual(await state(), ['time', false, '1'], 'a quick flick'); await back();
  // the end of a touch never arrives: the next one still works
  await ev(() => { const b = $('hsec').firstElementChild, r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, isPrimary: true, pointerId: 77, clientX: r.x + 40, clientY: r.y + 10})); });
  await slide([20, 60, 120], 'touchEnd'); assert.deepEqual(await state(), ['time', false, '1'], 'after a lost touch');
  await done();
});

// both cards hang from the casino chip, which must cover their tops: no top corner may show
const bare = () => { const h = $('hold').getBoundingClientRect(), z = h.width / 240, cx = h.left + h.width / 2, cy = h.top + h.height / 2;
  return ['wal', 'scard'].flatMap(i => { const e = $(i), r = e.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(e).transform), x = e.offsetWidth / 2, y = -e.offsetHeight / 2;
    return [-x, x].map(q => Math.hypot((r.left + r.right) / 2 + (m.a * q + m.c * y) * z - cx, (r.top + r.bottom) / 2 + (m.b * q + m.d * y) * z - cy) / z).map((d, k) => [i + (k ? ' right' : ' left'), Math.round(d), Math.round(r.top)]); }).filter(c => c[1] > 119 && c[2] > 0); };

test('in the Home Screen app the two cards sit under the status bar at their usual size', async () => {
  for (const [w, h, top] of [[393, 852, 59], [375, 667, 20]]) {
    const {p, ev, tap, drag, done} = await phone({ct_v2: 1}, [w, h]);
    const box = () => ev(() => [['wal', 'walt'], ['scard', 'scard .mini']].map(([i, q]) => { const r = $(i).getBoundingClientRect(); return [document.querySelector('#' + q).getBoundingClientRect().top, r.bottom, r.height]; }));
    const plain = await box(), cdp = await p.context().newCDPSession(p);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {insets: {top, topMax: top, bottom: 34, bottomMax: 34, left: 0, leftMax: 0, right: 0, rightMax: 0}});
    await p.waitForTimeout(300);
    (await box()).forEach(([t, b, tall], i) => {
      assert.ok(t >= top, `${w}: card ${i} is behind the status bar (${t})`);
      assert.ok(tall <= plain[i][2] + 4, `${w}: card ${i} is stretched (${tall}, was ${plain[i][2]})`);
      assert.ok(Math.abs(b - plain[i][1] - top) < 3, `${w}: card ${i} moved`);
    });
    assert.deepEqual(await ev(bare), [], `${w}: a card's top shows`);
    // the chip is a handle too: a tap or a pull on it moves the nearer card
    for (const [x, sheet] of [[70, 'psheet'], [120, 'psheet']]) {
      const [cx, cy] = await ev(q => { const r = $('hold').getBoundingClientRect(); return [r.left + q, r.top + r.height / 2 + Math.sqrt(119 ** 2 - (q - 120) ** 2) - 9]; }, x), on = () => ev(i => !$(i).inert, sheet);
      await drag(cx, cy, cx, cy + 180); await p.waitForTimeout(500); assert.ok(await on(), `${w}: pulling the chip at ${x}`); await ev(() => cardsShut()); await p.waitForTimeout(400);
      await p.touchscreen.tap(cx, cy); await p.waitForTimeout(500); assert.ok(await on(), `${w}: tapping the chip at ${x}`); await ev(() => cardsShut()); await p.waitForTimeout(800);
    }
    await tap('#scard', 800); assert.ok(await ev(t => $('csbody').getBoundingClientRect().top >= t, top), 'the open card starts under the status bar');
    assert.ok(await ev(() => $('csheet').getBoundingClientRect().bottom <= innerHeight));
    await done();
  }
});

// v2.0.2 faded the small card out before the big one was on screen, so a pull moved nothing you could see
test('a pulled card stays under the finger all the way down and back', async () => {
  for (const [size, dist] of [[[393, 852], 320], [[375, 667], 320], [[852, 393], 190], [[1920, 1080], 320]]) {
    const {touch, drag, mid, ev, p, done} = await phone({ct_v2: 1}, size);
    for (const [card, sheet] of [['#wal', 'psheet'], ['#scard', 'csheet']]) {
      const [x, y0] = await mid(card), y = y0 + 14, at = () => ev(s => { const r = $(s).getBoundingClientRect(); return {b: r.bottom, r: r.right, l: r.left, w: r.width, seen: getComputedStyle($(s)).visibility === 'visible'}; }, sheet);
      const gap = await ev(q => document.querySelector(q).getBoundingClientRect().bottom, card) - y;
      await touch('touchStart', x, y); let was = 0;
      for (let d = 10; d <= dist; d += 10) {
        await touch('touchMove', x, y + d); await p.waitForTimeout(20); const b = await at(), tag = `${size} ${card} pulled ${d}px`;
        assert.ok(b.seen && Math.abs(b.b - y - d - gap) < 16, `${tag}: its edge is ${Math.round(b.b - y - d - gap)}px from the finger`);
        assert.ok(b.l < x && b.r > x - 4, tag + ': not under the finger'); assert.ok(b.w >= was - 2, tag + ': it only grows'); was = b.w;
      }
      await touch('touchEnd'); await p.waitForTimeout(600);
      assert.deepEqual(await ev(s => [$(s).style.transform, $(s).style.transformOrigin, $(s).inert, document.querySelectorAll('.hface,.hchip').length], sheet), ['', '', false, 0], 'open, it is the plain card');
      const h = await ev(s => { const r = document.querySelector('#' + s + ' .cpull').getBoundingClientRect(); return [r.left + r.width / 2, r.top]; }, sheet), full = await at();
      await touch('touchStart', ...h); await touch('touchMove', h[0], h[1] - 40); await p.waitForTimeout(40); await touch('touchMove', h[0], h[1] - 80); await p.waitForTimeout(40); const up = await at();
      assert.ok(Math.abs(full.b - up.b - 80) < 16, `${size} ${card}: it follows the finger up (${full.b - up.b})`);
      await touch('touchMove', h[0], h[1] - 150); await touch('touchEnd'); await p.waitForTimeout(600);
      assert.deepEqual(await ev(q => [getComputedStyle($(q)).visibility, $('hold').style.visibility, $('wal').style.opacity, $('scard').style.opacity, document.querySelectorAll('.hface,.hchip').length], sheet), ['hidden', '', '1', '1', 0], 'shut, the small cards and the chip are back');
    }
    await done();
  }
});

// iPhone slides the whole page, top bar and all, unless every drag that scrolls nothing is stopped
test('a long message wraps on a small phone, and stacked ones never overlap', async () => {
  const {p, ev, done} = await phone({ct_v2: 1});
  for (const width of [320, 393]) {
    await p.setViewportSize({width, height: 737});
    const b = await ev(() => {
      document.querySelectorAll('.dtoast').forEach(e => e.remove());
      for (const t of ["Couldn't open a table. Check your connection and try again", 'The table only knows the £1,234.50 you sat down with. Leave and join again to bring more', 'Reconnecting…']) evToast('🎩 ' + t);
      return [...document.querySelectorAll('.dtoast')].map(e => { e.style.animation = 'none'; const r = e.getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top, b: r.bottom, cut: e.scrollWidth > e.clientWidth}; });
    });
    assert.equal(b.length, 3);
    b.forEach((x, i) => assert.ok(x.l >= 0 && x.r <= width && !x.cut && (!i || x.t >= b[i - 1].b), `${width}: message ${i} ` + JSON.stringify(x)));
  }
  await done();
});
test('two fingers never zoom, and no text box is small enough for iPhone to zoom in on', async () => {
  const {p, touch2, tap, ev, go, done} = await phone({ct_v2: 1});
  const pinch = async where => {
    await touch2('touchStart', 20);
    for (let d = 30; d <= 130; d += 10) { await touch2('touchMove', d); await p.waitForTimeout(16); }
    await touch2('touchEnd');
    await p.waitForTimeout(150);
    assert.equal(await ev(() => visualViewport.scale), 1, where + ': it zoomed');
    // Chromium has no gesture events and obeys touch-action, so what iPhone needs is checked by itself
    assert.deepEqual(await ev(() => ['gesturestart', 'gesturechange'].map(k => document.elementFromPoint(196, 400).dispatchEvent(new Event(k, {bubbles: true, cancelable: true, composed: true})))), [false, false], where + ': an iPhone pinch gets through');
  };
  const big = async (sel, where) => assert.ok(await ev(s => parseFloat(getComputedStyle(document.querySelector(s)).fontSize), sel) >= 16, where + ': the text box is under 16px');
  await ev(() => { SET.bots = ['', '', '', '']; seatSync(); });
  await pinch('Play');
  await tap('[data-k=seatadd]');
  await pinch('a free seat');
  await tap('[data-k=frjoin]');
  await pinch('the code popup');
  await big('#frc', 'the code popup');
  await ev(() => xclose());
  await ev(() => shOpen());
  await pinch('Shop');
  await ev(() => shShut());
  for (const v of ['prac', 'hist']) { await go('bj', v); await pinch(v); }
  await tap('#wal', 700);
  await pinch('the player card');
  await ev(() => { setFace(true); setAsk('paste'); });
  await p.waitForTimeout(500);
  await big('#pxt', 'moving progress');
  await done();
});
test('a drag never slides the page, and a swipe down closes a sheet after scrolling it to the top', async () => {
  const {p, touch, drag, tap, ev, go, done} = await phone({ct_v2: 1});
  await ev(() => addEventListener('touchmove', e => { window.held = e.defaultPrevented; }));
  const held = async (x, y, dx, dy) => { await ev(() => { window.held = null; }); await touch('touchStart', x, y); await touch('touchMove', x + dx, y + dy); await p.waitForTimeout(40); const h = await ev(() => window.held); await touch('touchMove', x, y); await touch('touchEnd'); await p.waitForTimeout(350); return h; };
  for (const [g, v] of [['bj', 'play'], ['rl', 'play'], ['bj', 'prac'], ['bj', 'hist']]) { await go(g, v); assert.equal(await held(100, 80, 0, 30), true, `${g} ${v}: the page can slide`); }
  for (const c of ['#wal', '#scard']) { await tap(c, 700); assert.equal(await held(200, 130, 0, 30), true, c + ' open: the page behind can slide'); await ev(() => cardsShut()); await p.waitForTimeout(400); }
  const sheet = () => ev(() => { const s = document.querySelector('#hround .sh'); return {on: !$('hround').hidden, top: s.getBoundingClientRect().top, at: s.scrollTop, over: s.scrollHeight - s.clientHeight}; });
  const round = async () => { await ev(() => histRound(0)); await p.waitForTimeout(500); return sheet(); };
  let s = await round(); assert.ok(s.on && s.over <= 1, 'a short round has nothing to scroll');
  const bar = () => ev(() => document.querySelector('.top').getBoundingClientRect().top), was = await bar();
  await touch('touchStart', 200, s.top + 200); for (let d = 10; d <= 80; d += 10) await touch('touchMove', 200, s.top + 200 + d); await p.waitForTimeout(40);
  assert.ok(Math.abs((await sheet()).top - s.top - 80) < 3, 'the sheet follows the finger'); assert.equal(await bar(), was, 'the page behind stays still');
  await touch('touchEnd'); await p.waitForTimeout(400); assert.ok((await sheet()).on, 'a short pull lets it go back');
  await drag(200, s.top + 200, 200, s.top + 340); assert.equal((await sheet()).on, false, 'swiped away');
  // a long one
  await round(); await ev(() => { document.querySelector('#hround .sh').insertAdjacentHTML('beforeend', '<div style="height:900px">more</div>'); }); s = await sheet(); assert.ok(s.over > 100);
  await drag(200, 600, 200, 350); assert.ok((await sheet()).at > 100, 'it scrolls');
  await drag(200, 350, 200, 690); s = await sheet(); assert.ok(s.on && s.at < 5, 'a swipe down goes back to its top first: ' + s.at);
  await ev(() => { document.querySelector('#hround .sh').scrollTop = 0; }); await drag(200, 350, 200, 520); assert.equal((await sheet()).on, false, 'then closes it');
  await done();
});

test('landscape: History has a side menu that slides up and down, beside content of a comfortable width', async () => {
  const {touch, drag, tap, mid, at, ev, p, go, done} = await phone({ct_v2: 1}, [852, 393]);
  await go('bj', 'hist');
  const box = s => ev(q => { const r = document.querySelector(q).getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width}; }, s);
  const menu = await box('#hsec'), body = await box('#histbody');
  assert.ok(menu.r <= body.l + 1 && menu.w < 140 && body.w <= 690, JSON.stringify([menu, body]));
  assert.ok(Math.abs(menu.l - (852 - body.r)) < 3, 'the two are centred');
  const [x, y] = await mid('#hsec [data-v=rounds]');
  await touch('touchStart', x, y); for (let i = 1; i <= 6; i++) await touch('touchMove', x, y + i * 5);
  const part = await ev(() => +$('hsec').style.getPropertyValue('--sp')); assert.ok(part > 0.2 && part < 1, 'it follows the finger: ' + part);
  await touch('touchMove', x, y + 52); await touch('touchEnd'); await p.waitForTimeout(400);
  assert.equal(await ev(() => HSEC), 'time');
  await drag(x, y + 52, x, y); assert.equal(await ev(() => HSEC), 'rounds');
  await drag(x, y, x + 80, y); assert.equal(await ev(() => HSEC), 'rounds', 'sideways does nothing on it'); assert.equal(await at(), 'bj hist');
  await tap('#hsec [data-v=time]', 300); assert.equal(await ev(() => HSEC), 'time');
  await p.setViewportSize({width: 393, height: 737}); await p.waitForTimeout(400);
  const [px, py] = await mid('#hsec [data-v=time]'); await drag(px, py, px - 180, py); assert.equal(await ev(() => HSEC), 'rounds', 'turned upright, it slides sideways again');
  await done();
});

test('landscape: the two cards hang low from the chip and open with a pull down, a pull left or a tap', async () => {
  for (const size of [[852, 393], [667, 375], [568, 320]]) {
    const {drag, tap, mid, ev, p, done} = await phone({ct_v2: 1}, size);
    const b = await ev(() => ['wal', 'scard'].map(i => $(i).getBoundingClientRect().top).concat(document.querySelector('.stats:not([hidden]) b, .stat b')?.getBoundingClientRect().top || 99, $('scard').getBoundingClientRect().bottom, $('wal').getBoundingClientRect().left - document.querySelector('.nav').getBoundingClientRect().right));
    assert.deepEqual(await ev(bare), [], size + ': a card\'s top shows'); assert.ok(b[3] > 55, 'low enough to pull clear of the edge: ' + b); assert.ok(b[4] > 0, size + ': the player card is clear of the tabs: ' + b);
    for (const [card, sheet] of [['#scard', 'csheet'], ['#wal', 'psheet']]) {
      const [x, y] = await mid(card), open = () => ev(s => getComputedStyle($(s)).visibility === 'visible' && !$(s).inert, sheet), shut = () => ev(() => cardsShut());
      for (const how of ['down', 'left', 'tap']) {
        if (how === 'down') await drag(x, y + 24, x, y + 190); else if (how === 'left') await drag(x, y, x - 160, y + 4); else await tap(card, 700);
        assert.ok(await open(), `${size} ${card} ${how}`); await shut(); await p.waitForTimeout(900);
        assert.equal(await open(), false, `${size} ${card} ${how} shut`);
      }
    }
    await done();
  }
});
