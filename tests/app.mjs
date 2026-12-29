// The app in a browser, for the tests: one phone per call of open().
import assert from 'node:assert/strict';
import {now, offSeason} from './season.mjs';
import pw from './pw.mjs';
import {page} from './serve.mjs';

/* the app's day number, `back` days ago */
export const day = (back = 0) => { const d = new Date(now()); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5) - back; };
/* a player who has seen the welcome and done today's warm-up, with no popup waiting */
export const STORE = {ct_v2: 1, ct_intro: 1, ct_pnask: 1, ct_noask: 1, ct_swmig: 1, ct_sndmig: 1, ct_pmig: 1, ct_shmig: 1, ct_w: 500, ct_set: {level: 'score', snd: 'off'}, ct_day: {wu: day(), last: day(), streak: 1, goal: 20, dw: day(), ask: day()}};

/* One phone with the app open, for every test file. store: what is saved before the first load (null leaves a key out), and `every`: what is saved again before
   each load. ready: gets the page before the app loads. season: which clock it runs on. load: false leaves opening the app to the test */
export async function phone(browser, {size = [393, 737], context = {}, timeout = 8000, store = {}, every = {}, season = offSeason, ready, load = true} = {}) {
  const ctx = await browser.newContext({viewport: {width: size[0], height: size[1]}, hasTouch: true, isMobile: true, ...context});
  const p = await ctx.newPage(), errs = [];
  p.setDefaultTimeout(timeout);
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (/content security policy/i.test(m.text())) errs.push(m.text()); });
  await season(p);
  await p.addInitScript(([store, every]) => {
    const save = all => { for (const [k, v] of Object.entries(all)) if (v !== null) localStorage.setItem(k, JSON.stringify(v)); };
    save(every);
    if (localStorage.getItem('seeded')) return;
    save({...store, seeded: 1});
  }, [store, every]);
  if (ready) await ready(p);
  if (load) await p.goto(page);
  return {p, ctx, errs, ev: (f, a) => p.evaluate(f, a), done: async () => { assert.deepEqual(errs, []); await ctx.close(); }};
}
/* a finger on that phone: touch('touchStart', x, y), then touchMove, then touchEnd */
export async function touches(p) {
  const cdp = await p.context().newCDPSession(p);
  return (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{x, y}]});
}

export async function start() {
  const browser = await pw.chromium.launch();

  /* store: saved keys on top of STORE (null leaves one out). before: runs in the page ahead of the app. query: such as ?n=shop.
     unlocks: let the popups about newly unlocked shop items and floor managers come */
  async function open(store = {}, {size, before, arg, query = '', unlocks = false, context, wait = 900} = {}) {
    const {p, ctx, ev, done} = await phone(browser, {size, context, store: {...STORE, ...store}, load: false});
    if (before) await p.addInitScript(before, arg);
    await p.goto(page + query);
    if (!unlocks) await p.evaluate(() => { globalThis.fmCheck = globalThis.shCheck = () => {}; if (FMPOP) $('xmod').hidden = true; });
    await p.waitForTimeout(wait);
    const tap = k => p.locator(`[data-k="${k}"]:visible`).first().click();
    return {
      p, ctx, tap, ev, done,
      until: (f, a) => p.waitForFunction(f, a),
      text: s => p.locator(s).first().innerText(),
      popup: () => p.locator('#xmod .xb').innerText(),
      toast: re => p.locator('.dtoast', {hasText: re}).first().waitFor(),
      saved: k => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k),
      /* Math.random gives these in turn, then the last one for good; with none it is random again */
      luck: (...n) => p.evaluate(n => { window.__r ??= Math.random; let i = 0; Math.random = n.length ? () => n[Math.min(i++, n.length - 1)] : window.__r; window.__n ??= rnd; globalThis.rnd = n.length ? k => Math.floor(Math.random() * k) : window.__n; }, n),
    };
  }
  return {open, stop: () => browser.close()};
}

/* Goes into After hours at this machine, with every one of them open, and starts a run. t is what open() gives. dice: what every throw gives in turn, over and
   over; without them it is real luck. fast: the game's clock runs about 10 times as fast. Read the run, and the question it asked last (run.last), with t.ev(() => app.Arcade.room.run) and a machine's own state from the page */
export const ARCADE = {ct_nav: {g: 'bj', v: 'prac'}, ct_arc: {open: ['pit-run', 'loose-chip', 'double-time', 'stack-21', 'snake-eyes', 'cut-the-deck'], seen: []}};
export async function play(t, id, {g = 'bj', dice, fast} = {}) {
  await t.ev(id => arcadeOpen(id), id);
  await t.p.waitForSelector('#arcade .arfront');
  await t.ev(dice => { let i = 0; app.Arcade.room.dice = dice && (n => dice[i++ % dice.length] % n); }, dice);
  if (fast) await t.ev(() => {
    let now = performance.now();
    globalThis.requestAnimationFrame = f => setTimeout(() => { now += 48; f(now); }, 4);
    globalThis.cancelAnimationFrame = clearTimeout;
  });
  await t.p.locator(`[data-k=arcg][data-v=${g}]`).click();
  await t.p.locator('[data-k=arcgo]').click();
  await t.p.locator('#xmod [data-k=arcbegin]').click();
  await t.p.waitForSelector('#arcade .argame > *');
}
