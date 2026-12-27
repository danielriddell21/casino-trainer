// Play history: real hands and spins are saved with the right net, practice is not, old rounds drop off,
// and the screen fits. Run: node --test tests/history.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {now, offSeason} from './season.mjs';
import pw from './pw.mjs';
import {page} from './serve.mjs';

const SHOTS = process.env.SHOTS;

async function open(browser, [w, h], hist) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce'});
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await offSeason(p);
  await p.addInitScript(hist => {
    localStorage.setItem('ct_noask', '1'); // the app clears it, so every load needs it, or the invitation covers the page
    if (localStorage.getItem('ct_set')) return;
    localStorage.setItem('ct_w', '5000');
    localStorage.setItem('ct_set', JSON.stringify({anim: 'off', level: 'score', explain: 'off'}));
    if (hist) localStorage.setItem('ct_hist', JSON.stringify(hist));
  }, hist);
  await p.goto(page);
  await p.waitForTimeout(400);
  return {ctx, p, errs};
}

const DAY = 86400;
// Noon, so sessions never straddle midnight
const at = (days, min) => { const d = new Date(now()); d.setHours(12, 0, 0, 0); return Math.floor(d / 1000) - days * DAY + min * 60; };
const hand = (t, net) => ['b', t, net, [['T♣5♦', 10, net > 0 ? 'Win' : 'Lose', 0]], '7♥T♠', [['S', '15', 7, 'H', 1.06]], '', 0];
const spin = (t, net) => ['r', t, net, net > 0 ? 32 : 17, {red: 10}, 1, 0.14];
const SEED = [spin(0 + at(1, 50), 10), hand(at(1, 48), -10), hand(at(1, 5), 10), spin(at(3, 0), -10), hand(at(9, 0), 10), hand(at(29, 0), 10), hand(at(40, 0), 10)];

test('hands and spins are saved, practice is not', {timeout: 180000}, async () => {
  const browser = await pw.chromium.launch();
  try {
    const {p, errs} = await open(browser, [393, 737]);
    // a losing run or a lucky win brings up a popup, which would cover the buttons this test presses
    await p.evaluate(() => { xq = () => {}; evPick = () => false; });
    await p.click('#mine .spot.mn');
    for (let i = 1; i <= 12; i++) {
      await p.evaluate(() => { SIDE.pp = 5; BEHIND = {}; const b = G.seats.find(s => !s.you); if (b) BEHIND[b.name] = 10; if (!G.bet) G.bet = 10; render(); document.querySelector('#ctl :is([data-k=deal],[data-k=again])').click(); });
      for (let n = 0; n < 200 && await p.evaluate(() => HS.length) < i; n++) {
        await p.evaluate(() => { const b = document.querySelector('#ctl [data-k=in][data-v="' + (G.phase === 'act' ? G.best : 'S') + '"]:not([disabled])'); if (b) b.click(); });
        await p.waitForTimeout(40);
      }
      assert.equal(await p.evaluate(() => HS.length), i, 'hand ' + i + ' saved');
      await p.waitForTimeout(500);
      await p.evaluate(() => { const x = document.querySelector('#xmod [data-k=xclose]'); if (x) x.click(); });
    }
    const bj = await p.evaluate(() => ({net: GS.net, sum: hSum(HS), last: HS[0]}));
    assert.equal(bj.sum, bj.net);
    assert.match(bj.last[6], /Perfect Pairs: /);
    assert.match(bj.last[6], /Behind /);
    await p.evaluate(() => { NAV.g = 'rl'; show(); });
    for (let i = 1; i <= 8; i++) {
      await p.evaluate(() => { RB = {red: 10, n17: 2, 'm1-2': 2}; renderR(); document.querySelector('#rspin').click(); });
      await p.waitForFunction(n => HS.length === n, 12 + i);
      await p.waitForTimeout(500);
    }
    const rl = await p.evaluate(() => ({net: RS.net, sum: hSum(HS.filter(r => r[0] === 'r'))}));
    assert.equal(rl.sum, rl.net);
    for (const g of ['bj', 'rl']) {
      await p.evaluate(g => { NAV.g = g; NAV.v = 'prac'; show(); }, g);
      await p.locator('.phero:visible').click();
      await p.locator('.panel:not([hidden]) :is([data-k=dr],[data-k=qa],[data-k=qkey]):visible').first().click();
    }
    assert.equal(await p.evaluate(() => HS.length), 20);
    await p.reload();
    assert.equal(await p.evaluate(() => HS.length), 20, 'kept after a reload');
    await p.waitForTimeout(1500);
    await p.evaluate(() => { $('xmod').hidden = true; });
    await p.click('#v_hist');
    await p.waitForTimeout(700);
    for (const [g, n] of [['bj', 12], ['rl', 8]]) { // the header's game switch picks the game
      await p.click('#g_' + g); await p.waitForTimeout(400);
      await p.click('[data-k=hses]');
      assert.equal(await p.locator('.hsr').count(), n);
      for (let i = 0; i < n; i++) { await p.locator('.hsr').nth(i).click(); await p.click('[data-k=hrx]'); }
    }
    assert.deepEqual(errs, []);
  } finally { await browser.close(); }
});

test('sessions, days, the game switch and clean mode', {timeout: 60000}, async () => {
  const browser = await pw.chromium.launch();
  try {
    const {p, errs} = await open(browser, [393, 737], SEED);
    await p.evaluate(() => { NAV.v = 'hist'; show(); });
    const head = () => p.locator('.hsh div').innerText(), turn = async v => { await p.click(`[data-k=hwk][data-v="${v}"]`); await p.waitForTimeout(200); };
    assert.match(await head(), /^Last 7 days\s+2 hands$/);
    assert.equal(await p.locator('.hss').count(), 2, 'a 30-minute gap starts a new session; the last 7 days are listed');
    await turn(-1);
    assert.match(await head(), /1 hand$/);
    await turn(-1); await turn(-1);
    assert.ok(await p.locator('[data-k=hwk][data-v="-1"]').isDisabled(), 'four weeks back is the end');
    assert.equal(await p.locator('.hss').count(), 1, 'the oldest week also lists days 29 and 30');
    await turn(1); assert.match(await p.locator('#hlist').innerText(), /Nothing played this week/);
    await turn(1); await turn(1);
    const day = p.locator('.hwks > div:last-child button:nth-child(6)');
    await day.click();
    assert.equal(await p.locator('.hss').count(), 2, 'yesterday had two sessions');
    await p.locator('[data-k=hses]').first().click();
    assert.equal(await p.locator('.hsr').count(), 1);
    assert.equal(await p.locator('.hsr em').count(), 1);
    await day.click(); assert.equal(await p.locator('.hwks .on').count(), 0, 'tapped again, the week is back');
    await day.click(); await turn(-1); assert.equal(await p.locator('.hwks .on').count(), 0, 'and so it is after turning to another week'); await turn(1);
    assert.equal(await p.evaluate(() => hHead(['b', 0, 0, [['', 10, 'Win'], ['', 10, 'Lose']]])), 'Split, won 1 of 2');
    await p.click('[data-k=hsec][data-v=time]');
    assert.equal(await p.locator('.hsc section').count(), 2);
    assert.match(await p.locator('.hsc').innerText(), /Net, last 30 days\s*\+£20[^]*Right moves\s*0%/);
    assert.equal(await p.locator('.hsx button').count(), 2);
    await p.click('.hsx button:nth-child(1)');
    assert.equal(await p.evaluate(() => HSEC), 'rounds', 'Best day opens in Rounds');
    assert.equal(await p.locator('.hss').count(), 1); assert.equal(await p.locator('.hsr').count(), 1);
    await p.evaluate(() => histGo(today() - 29));
    assert.equal(await p.evaluate(() => HW), -3); assert.equal(await p.locator('.hsr').count(), 1, 'so does the oldest day');
    await p.click('#g_rl');
    assert.equal(await p.locator('.hss').count(), 2, 'the header picks the game');
    await p.click('#g_bj');
    await p.evaluate(() => { SET.level = 'clean'; show(); });
    await p.locator('[data-k=hses]').first().click();
    assert.equal(await p.locator('.hsr em').count(), 0, 'Clean shows no grades');
    await p.click('[data-k=hsec][data-v=time]'); assert.equal(await p.locator('.hsc section').count(), 1, 'nor right moves over time');
    await p.evaluate(() => hAdd(['r', Math.floor(Date.now() / 1000), 10, 1, {red: 10}, 1, 0.14]));
    assert.equal(await p.evaluate(() => HS.length), 7, 'rounds past 30 days drop off');
    const bad = await open(browser, [393, 737], [null, 'x', ['b'], {}]);
    await bad.p.evaluate(() => { NAV.v = 'hist'; show(); });
    assert.deepEqual([...errs, ...bad.errs], []);
  } finally { await browser.close(); }
});

test('days before rounds were saved: old totals on the graphs, unknown net, no invented rounds', {timeout: 60000}, async () => {
  const browser = await pw.chromium.launch();
  try {
    const {p, errs} = await open(browser, [393, 737]);
    await p.evaluate(() => {
      const T = today(), D = {};
      D[T] = {bn: 10, bc: 0, sp: 0, sx: 0}; D[T - 1] = {bn: 10, bc: 9, sp: 4, sx: 1}; D[T - 2] = {bn: 30, bc: 15, sp: 0, sx: 0};
      ls('ct_dh', D); localStorage.removeItem('ct_h0');
    });
    await p.reload(); await p.waitForTimeout(400);
    await p.evaluate(() => { NAV.v = 'hist'; show(); });
    assert.equal(await p.evaluate(() => ls('ct_h0') - today()), 0);
    assert.match(await p.locator('#hlist').innerText(), /recorded from today/); assert.equal(await p.locator('.hno').count(), 3); assert.equal(await p.locator('.hss').count(), 0);
    assert.doesNotMatch(await p.locator('#hwkh').innerText(), /Even|£/);
    assert.equal(await p.locator('.hwks > div:last-child .q').count(), 6, 'unknown days are marked, today is not');
    await p.click('[data-k=hsec][data-v=time]');
    const txt = () => p.locator('#histbody').innerText();
    assert.match(await txt(), /Right moves\s*60%[^]*Estimate/); // 24 of 40: today's totals are not old
    assert.equal(await p.locator('.hsc rect.q').count(), 29); assert.equal(await p.locator('.hsx .no:disabled').count(), 2);
    await p.evaluate(() => { hAdd(['b', Math.floor(Date.now() / 1000), 10, [['T♣8♦', 10, 'Win', 0]], '7♥T♠', [['S', '18', 7, 0, 0]], '', 0]); histRender(); });
    assert.match(await txt(), /\+£10[^]*Right moves\s*61%/); // 25 of 41
    assert.equal(await p.locator('.hsc circle').count(), 3);
    await p.click('#g_rl'); assert.match(await txt(), /House edge a spin\s*£0\.25[^]*Estimate/); assert.doesNotMatch(await txt(), /practice|v2/);
    assert.deepEqual(errs, []);
  } finally { await browser.close(); }
});

test('daily totals keep the newest 30 days', {timeout: 60000}, async () => {
  const browser = await pw.chromium.launch();
  try {
    const {p, errs} = await open(browser, [393, 737]);
    const [kept, want, saved] = await p.evaluate(() => {
      // 40 days, and one so old that its number has fewer digits, which an alphabetical sort would keep
      const old = {}, t = today(), row = {bn: 1, bc: 1, bx: 0, qn: 0, qc: 0, sp: 0, sx: 0};
      for (let d = 40; d > 0; d--) old[t - d] = row;
      old[9999] = row;
      ls('ct_dh', old); DH = null;
      dh(); dhSave();
      return [Object.keys(DH).map(Number), Array.from({length: 30}, (_, i) => t - 29 + i), Object.keys(ls('ct_dh')).length];
    });
    assert.deepEqual(kept, want);
    assert.equal(saved, 30);
    assert.deepEqual(errs, []);
  } finally { await browser.close(); }
});

test('the graphs line up, and History follows a header that grows after a cold start', {timeout: 60000}, async () => {
  const browser = await pw.chromium.launch();
  try {
    const {ctx, p, errs} = await open(browser, [393, 737], [hand(at(0, 0), 530), hand(at(1, 0), 482.5), hand(at(2, 0), 18122.5)]);
    await p.evaluate(() => { NAV.v = 'hist'; show(); });
    const xs = await p.evaluate(() => [...document.querySelectorAll('.hst svg')].map(e => e.getBoundingClientRect().left));
    assert.equal(xs.length, 3); assert.equal(new Set(xs).size, 1, 'one column, whatever the amount: ' + xs);
    // iPhone gives the safe areas late, with no resize event
    await (await ctx.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', {insets: {top: 62, bottom: 34}});
    await p.waitForTimeout(300);
    const b = await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(); return {top: r('.top').bottom, hist: r('#hist').top, end: r('#hist').bottom, nav: r('.nav').top}; });
    assert.ok(b.top > 100, 'the header grew');
    assert.ok(Math.abs(b.top - b.hist) < 1 && Math.abs(b.end - b.nav) < 1, JSON.stringify(b));
    assert.deepEqual(errs, []);
  } finally { await browser.close(); }
});

test('history fits every screen', {timeout: 120000}, async () => {
  const browser = await pw.chromium.launch(), bad = [];
  const big = [];
  for (let d = 0; d < 7; d++) for (let i = 0; i < 9; i++) big.push(i % 2 ? hand(at(d, 40 - i), d % 2 ? -1250.5 : 400) : spin(at(d, 40 - i), 10));
  try {
    for (const [name, data] of [['seed', SEED], ['big', big], ['empty', []]]) {
      for (const size of [[320, 568], [375, 667], [393, 737], [430, 932], [667, 375], [852, 393], [1180, 820], [1920, 1080]]) {
        const {ctx, p, errs} = await open(browser, size, data), at = `${size.join('x')} ${name}`;
        const shot = async n => { if (SHOTS) await p.screenshot({path: `${SHOTS}/${size.join('x')}-${name}-${n}.png`}); };
        const check = async n => {
          const over = await p.evaluate(() => [...document.querySelectorAll('.hscard,.hsh>*,.hwks,.hsc svg,.hsx>*,.hst>*,.hsk div,.hsr>*,#hround .sh>*,#hround .hsm>*')].filter(e => {
            const box = (e.closest('.hsh,.hst,.hsk,.hsr,.hsm') || e.closest('.hsc,.sh') || e).getBoundingClientRect(), r = e.getBoundingClientRect();
            return r.width && (r.right > box.right + 1 || r.left < box.left - 1 || r.right > innerWidth + 1);
          }).map(e => e.outerHTML.slice(0, 90)));
          const clash = await p.evaluate(() => [...document.querySelectorAll('.hsh,.hst')].filter(e => { const k = [...e.children].filter(c => !['svg', 'LABEL'].includes(c.tagName) && c.getClientRects().length).map(c => { const g = document.createRange(); g.selectNodeContents(c); const a = c.getBoundingClientRect(), b = g.getBoundingClientRect(); return [a.left, Math.max(a.right, b.right)]; }); return k.some((c, i) => i && k[i - 1][1] > c[0] + 1); }).map(e => e.textContent));
          for (const o of [...over, ...clash]) bad.push(`${at} ${n}: ${o}`);
          await shot(n);
        };
        await p.click('#v_hist');
        await p.waitForTimeout(700); await check('rounds');
        for (const g of ['bj', 'rl']) {
          await p.click('#g_' + g); await p.click('[data-k=hsec][data-v=time]'); await p.waitForTimeout(300); await check(g + ' over time');
          const rows = await p.evaluate(() => [...document.querySelectorAll(innerWidth > innerHeight ? '.top,.hsc,.hsx' : '.top,#hsec,.hsc,.hsx')].map(e => e.getBoundingClientRect()).map(b => [b.top, b.bottom]));
          rows.forEach((r, i) => { if (i && r[0] < rows[i - 1][1] - 1) bad.push(`${at}: History sits under the row above`); });
          if (await p.evaluate(() => innerWidth > innerHeight && $('hsec').getBoundingClientRect().right > $('histbody').getBoundingClientRect().left + 1)) bad.push(`${at}: the side menu covers History`);
          if (data.length) { await p.click('.hsx button'); await p.waitForTimeout(200); await check(g + ' day'); if (!await p.locator('.hsr').count()) await p.locator('[data-k=hses]').first().click(); await p.locator('.hsr').first().click(); await p.waitForTimeout(300); await check(g + ' round'); await p.click('[data-k=hrx]'); }
        }
        for (const e of errs) bad.push(`${at}: ${e}`);
        await ctx.close();
      }
    }
  } finally { await browser.close(); }
  assert.deepEqual(bad, []);
});
