// The app as it goes live (npm run build), which the other tests don't see: they use a build with its insides open. Every page opens in both games, career mode, friends and Christmas load, a hand and a spin play out, and nothing goes wrong on the way.
// Run: npm run build && node --test tests/live.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import pw from './pw.mjs';
import {root, serve} from './static.mjs';

const live = await serve(path.join(root, 'dist'));
const SUMMER = new Date('2026-06-10T12:00:00');
const day = Math.floor((SUMMER - SUMMER.getTimezoneOffset() * 6e4) / 864e5);
const STORE = {ct_v2: 1, ct_intro: 1, ct_pnask: 1, ct_noask: 1, ct_swmig: 1, ct_sndmig: 1, ct_pmig: 1, ct_shmig: 1, ct_w: 500, ct_set: {level: 'score', snd: 'off', anim: 'fast'}, ct_day: {wu: day, last: day, streak: 1, goal: 20, dw: day, ask: day}};

async function open(browser, date, store = {}) {
  const ctx = await browser.newContext({viewport: {width: 393, height: 737}, hasTouch: true, isMobile: true, serviceWorkers: 'block'});
  const p = await ctx.newPage(), errs = [];
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.stack));
  p.on('console', m => { if (/content security policy/i.test(m.text())) errs.push(m.text()); });
  await p.clock.install({time: date});
  await p.addInitScript(s => { for (const [k, v] of Object.entries(s)) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v)); }, {...STORE, ...store});
  await p.goto(live);
  await p.waitForSelector('.nav [data-k]');
  await p.waitForTimeout(1200);
  return {p, errs, ctx};
}
const popups = p => p.evaluate(() => { for (const e of document.querySelectorAll('#xmod [data-k=xclose]')) e.click(); });

test('what goes live works', async t => {
  const browser = await pw.chromium.launch();
  try {
    await t.test('nothing of the app is open to the page', async () => {
      const {p, ctx} = await open(browser, SUMMER);
      assert.deepEqual(await p.evaluate(() => ['WALLET', 'app', 'render', 'NAV'].filter(k => k in window)), []);
      await ctx.close();
    });
    await t.test('the hidden debug screen opens and fills in', async () => {
      const {p, errs, ctx} = await open(browser, SUMMER);
      await popups(p);
      await p.route('**/*.workers.dev/**', r => r.abort());
      await p.evaluate(() => { window.WebSocket = class { constructor() { setTimeout(() => this.onclose({code: 4004})); } close() { /* nothing to close */ } }; });
      await p.locator('#wal').click();
      await p.evaluate(() => document.querySelector('#psheet [data-k=open]').click());
      await p.waitForTimeout(900);
      for (let i = 0; i < 5; i++) await p.locator('#cbhead b').click();
      await p.locator('.plist').getByText('Server answers').waitFor();
      for (const [row, line] of [['Phone', /Screen\s*\d+ x \d+ at/], ['Storage', /Takes a save\s*yes/], ['Speed', /Drawing now\s*\d+ frames/], ['Went wrong', /Nothing noted/]]) {
        await p.locator('.prow>button').filter({has: p.getByText(row, {exact: true})}).click();
        assert.match(await p.locator('.prow').filter({has: p.getByText(row, {exact: true})}).innerText(), line);
      }
      assert.deepEqual(errs, []);
      await ctx.close();
    });
    await t.test('both games, Practice, History, the strategy card, the player card, Settings and the shop', async () => {
      const {p, errs, ctx} = await open(browser, SUMMER);
      await popups(p);
      const tap = async s => { await p.locator(s + ':visible').first().click(); await p.waitForTimeout(700); };
      const seen = s => p.locator(s + ':visible').first().waitFor();
      await tap('#mine .spot.mn'); await tap('[data-k=deal]');
      await seen('.card');
      for (let i = 0; i < 12 && await p.locator('[data-k=in][data-v=S]:visible:enabled').count(); i++) await tap('[data-k=in][data-v=S]');
      await p.waitForTimeout(2500);
      await popups(p);
      await tap('#scard'); await seen('#csheet'); await p.mouse.click(200, 725); await p.waitForTimeout(700);
      for (const g of ['bj', 'rl']) {
        await p.evaluate(g => document.querySelector(`.top [data-v=${g}]`).click(), g); await p.waitForTimeout(700);
        for (const v of ['prac', 'hist', 'play']) { await p.evaluate(v => document.querySelector(`.nav [data-v=${v}]`).click(), v); await p.waitForTimeout(700); }
      }
      await popups(p);
      await p.evaluate(() => document.querySelector('[data-k=prof]').click()); await p.waitForTimeout(900);
      await seen('#pfront'); await p.evaluate(() => document.querySelector('#psheet [data-k=open]').click()); await p.waitForTimeout(900); await seen('#profbody');
      await p.evaluate(() => document.querySelector('#psheet [data-k=shop]').click()); await p.waitForTimeout(900); await seen('#shop');
      assert.deepEqual(errs, []);
      await ctx.close();
    });
    await t.test('career mode, with a boss as the floor manager', async () => {
      const {p, errs, ctx} = await open(browser, SUMMER, {ct_career: {on: true, P: [[3, 3, 3, 3], [1, 1, 1, 0], ...new Array(5).fill([0, 0, 0, 0])], let: 1, seen: 1, sh: [0, 0, 0, 0], got: [0], sec: [], job: false}, ct_shop: {own: {'fm.kit': 1}, eq: {fm: 'kit'}}});
      await popups(p);
      await p.waitForFunction(() => document.getElementById('career'));
      await p.evaluate(() => { document.querySelector('[data-k=prof]').click(); document.querySelector('.cgc').click(); }); await p.waitForTimeout(500);
      const tap = s => p.evaluate(s => document.getElementById('career').shadowRoot.querySelector(s).click(), s);
      const has = s => p.evaluate(s => !!document.getElementById('career').shadowRoot.querySelector(s), s);
      await tap('.dock [data-a=venue]'); await tap('[data-v="1,3"]'); await tap('[data-a=deal]');
      assert.ok(await has('.duel .card'));
      assert.deepEqual(errs, []);
      await ctx.close();
    });
    await t.test('Christmas', async () => {
      const {p, errs, ctx} = await open(browser, new Date('2026-12-20T12:00:00'));
      await p.waitForTimeout(1500);
      assert.ok(await p.evaluate(() => [...document.scripts, ...document.querySelectorAll('link')].some(e => /christmas/.test(e.src || e.href)) || performance.getEntriesByType('resource').some(e => /christmas/.test(e.name))));
      assert.deepEqual(errs, []);
      await ctx.close();
    });
  } finally { await browser.close(); }
});
