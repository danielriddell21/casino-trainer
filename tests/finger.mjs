// For the tests that use a finger: one phone with the app open, and touches sent to it as a real screen would.
import test from 'node:test';
import {now} from './season.mjs';
import pw from './pw.mjs';
import {phone} from './app.mjs';

const browser = await pw.chromium.launch();
test.after(() => browser.close());

// one finger on a phone; `store` is what localStorage holds before the first load
export async function finger(store = {}, size = undefined) {
  const noon = Math.floor(now() / 1000), hist = Array.from({length: 40}, (_, i) => ['b', noon - i * 4000, i % 2 ? 10 : -10, [['T♣5♦', 10, 'Win', 0]], '7♥T♠', [], '', 0]);
  const {p, ctx, ev, done} = await phone(browser, {size, timeout: 5000, store: {ct_hist: hist, ...store}, every: {ct_noask: 1}}); // the app clears ct_noask, so every load needs it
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
  return {p, touch, touch2, drag, mid, tap, at, go, done, ev};
}
