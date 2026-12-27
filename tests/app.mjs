// The app in a browser, for the tests: one phone per call of open().
import assert from 'node:assert/strict';
import {now, offSeason} from './season.mjs';
import pw from './pw.mjs';
import {page} from './serve.mjs';

/* the app's day number, `back` days ago */
export const day = (back = 0) => { const d = new Date(now()); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5) - back; };
/* a player who has seen the welcome and done today's warm-up, with no popup waiting */
export const STORE = {ct_v2: 1, ct_intro: 1, ct_pnask: 1, ct_noask: 1, ct_swmig: 1, ct_sndmig: 1, ct_pmig: 1, ct_shmig: 1, ct_w: 500, ct_set: {level: 'score', snd: 'off'}, ct_day: {wu: day(), last: day(), streak: 1, goal: 20, dw: day(), ask: day()}};

export async function start() {
  const browser = await pw.chromium.launch();

  /* store: saved keys on top of STORE (null leaves one out). before: runs in the page ahead of the app. query: such as ?n=shop.
     unlocks: let the popups about newly unlocked shop items and floor managers come */
  async function open(store = {}, {size = [393, 737], before, arg, query = '', unlocks = false, context = {}, wait = 900} = {}) {
    const ctx = await browser.newContext({viewport: {width: size[0], height: size[1]}, hasTouch: true, isMobile: true, ...context});
    const p = await ctx.newPage(), errs = [];
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message));
    await offSeason(p);
    await p.addInitScript(s => {
      if (localStorage.getItem('seeded')) return;
      localStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(s)) if (v !== null) localStorage.setItem(k, JSON.stringify(v));
    }, {...STORE, ...store});
    if (before) await p.addInitScript(before, arg);
    await p.goto(page + query);
    if (!unlocks) await p.evaluate(() => { fmCheck = shCheck = () => {}; if (FMPOP) $('xmod').hidden = true; });
    await p.waitForTimeout(wait);
    const tap = k => p.locator(`[data-k="${k}"]:visible`).first().click();
    return {
      p, ctx, tap,
      ev: (f, a) => p.evaluate(f, a),
      until: (f, a) => p.waitForFunction(f, a),
      text: s => p.locator(s).first().innerText(),
      popup: () => p.locator('#xmod .xb').innerText(),
      toast: re => p.locator('.dtoast', {hasText: re}).first().waitFor(),
      saved: k => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k),
      /* Math.random gives these in turn, then the last one for good; with none it is random again */
      luck: (...n) => p.evaluate(n => { window.__r ??= Math.random; let i = 0; Math.random = n.length ? () => n[Math.min(i++, n.length - 1)] : window.__r; window.__n ??= rnd; rnd = n.length ? k => Math.floor(Math.random() * k) : window.__n; }, n),
      done: async () => { assert.deepEqual(errs, []); await ctx.close(); },
    };
  }
  return {open, stop: () => browser.close()};
}
