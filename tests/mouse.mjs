// On a computer: every drag ends when the mouse lets go, wherever that is.
// Run: node --test tests/mouse.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {start} from './app.mjs';

const {open, stop} = await start();
test.after(stop);

async function desk(store) {
  const a = await open({ct_set: {anim: 'off', snd: 'off'}, ...store}, {size: [1440, 900], context: {hasTouch: false, isMobile: false}});
  const drag = async (from, to) => {
    await a.p.mouse.move(...from); await a.p.mouse.down();
    for (let i = 1; i <= 12; i++) await a.p.mouse.move(from[0] + (to[0] - from[0]) * i / 12, from[1] + (to[1] - from[1]) * i / 12);
    await a.p.mouse.up(); await a.p.waitForTimeout(600);
  };
  return {...a, drag};
}
const at = () => [...document.querySelectorAll('section.panel')].filter(e => e.offsetParent).map(e => e.style.transform).join();

test.describe('with a mouse', {concurrency: 3}, () => {
test('a page dragged off its edge still changes, and a mouse with no button down moves nothing', async () => {
  const {p, ev, drag, done} = await desk();
  await drag([900, 250], [500, 30]); assert.deepEqual([await ev(() => NAV.v), await ev(at)], ['prac', ''], 'let go over the header');
  await drag([500, 250], [900, 30]); assert.deepEqual([await ev(() => NAV.v), await ev(at)], ['play', '']);
  // let go outside before it counted as a swipe
  const edge = await ev(() => { const r = document.querySelector('.top').getBoundingClientRect(); return [r.x + 460, r.bottom - 3]; });
  await p.mouse.move(...edge); await p.mouse.down(); await p.mouse.move(edge[0], edge[1] + 8); await p.mouse.up();
  await p.mouse.move(edge[0] - 200, edge[1] - 10, {steps: 6}); assert.equal(await ev(at), '');
  await done();
});

test('the player card turns over and back, let go outside it or not', async () => {
  const {p, ev, drag, done} = await desk({ct_set: {anim: 'fast', snd: 'off'}});
  await p.click('#wal'); await p.waitForTimeout(700);
  const r = await p.locator('#psheet').boundingBox(), y = r.y + r.height * .45, left = [r.x + 40, y], right = [r.x + r.width - 40, y];
  for (const [from, to, back] of [[right, left, true], [left, right, false], [right, [r.x - 300, y], true]]) {
    await drag(from, to); assert.deepEqual(await ev(() => [PBACK, $('psheet').style.rotate]), [back, '']);
  }
  await done();
});
});
