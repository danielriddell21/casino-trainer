// On a computer: every drag ends when the mouse lets go, wherever that is, and the tour speaks of clicks.
// Run: node --test tests/mouse.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {start} from './app.mjs';

const {open, stop} = await start();
test.after(stop);

async function desk(store, size = [1440, 900]) {
  const a = await open({ct_set: {anim: 'off', snd: 'off'}, ...store}, {size, context: {hasTouch: false, isMobile: false}});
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

test('a shop shelf moves with the arrows at its ends', async () => {
  const {p, ev, done} = await desk();
  await ev(() => shOpen()); await p.waitForTimeout(400);
  const far = await ev(() => { const s = [...document.querySelectorAll('.shst')].find(e => e.scrollWidth > e.clientWidth + 2); s.parentNode.id = 'far'; return s.scrollWidth - s.clientWidth; });
  const arrows = () => ev(() => [...document.querySelectorAll('#far .shgo')].map(e => e.offsetParent !== null));
  assert.deepEqual(await arrows(), [false, true]);
  for (let i = 0; i < 9 && (await arrows())[1]; i++) { await p.click('#far .shgo.next'); await p.waitForTimeout(150); }
  assert.ok(Math.abs(await ev(() => document.querySelector('#far .shst').scrollLeft) - far) <= 2, 'the last item is in view');
  assert.deepEqual(await arrows(), [true, false]);
  await p.click('#far .shgo:not(.next)'); await p.waitForTimeout(150);
  assert.ok(await ev(() => document.querySelector('#far .shst').scrollLeft) < far, 'and back');
  await done();
});

test('the tour’s bubble goes where there is room for it, beside the table in the Shop too', async () => {
  for (const size of [[1920, 950], [1280, 720]]) {
    const a = await desk({}, size);
    await a.ev(() => { NAV.v = 'hist'; show(); shOpen(); });
    await a.p.waitForTimeout(400);
    await a.ev(() => welStep(14));
    await a.p.waitForTimeout(300);
    const at = await a.ev(() => {
      const box = s => document.querySelector(s).getBoundingClientRect();
      const [say, table, words, go] = ['#wsay', '#wring', '#wsay .fmb', '#wsay .go'].map(box);
      return {wide: words.width / (+getComputedStyle($('wsay')).zoom || 1), clear: say.right <= table.left || say.left >= table.right, inside: go.right <= words.right, on: say.left >= 0 && say.right <= innerWidth};
    });
    assert.ok(at.wide > 280, `${size}: ${at.wide} wide`);
    assert.deepEqual([at.clear, at.inside, at.on], [true, true, true], `${size}: beside the table, with Next inside it`);
    await a.done();
  }
});

test('buttons show their keys, the keys press them, and a phone shows none', async () => {
  const keys = ev => ev(() => [...document.querySelectorAll('.btn')].filter(e => e.offsetParent && !e.disabled)
    .map(e => /"(.)"/.exec(getComputedStyle(e, '::before').content)?.[1] || '').join(''));
  const {p, ev, done} = await desk({ct_nav: {g: 'bj', v: 'play'}});
  assert.equal(await keys(ev), '↵');
  const plain = await ev(() => getComputedStyle(document.querySelector('#s_bp [data-k=deal]')).backgroundColor);
  await p.hover('#s_bp [data-k=deal]'); assert.notEqual(await ev(() => getComputedStyle(document.querySelector('#s_bp [data-k=deal]')).backgroundColor), plain, 'lights up');
  await p.click('#g_rl'); await p.waitForTimeout(300); assert.equal(await keys(ev), '↵');
  await p.click('#v_prac'); await p.click('#s_rq .phero'); await p.waitForTimeout(400);
  const shown = await keys(ev); assert.ok(shown === '' || '1234'.startsWith(shown), shown);
  await p.click('#g_bj'); await p.click('#s_bd .phero'); await p.waitForTimeout(400); assert.match(await keys(ev), /^HSD?P?$/);
  await p.keyboard.press('s'); await p.waitForTimeout(300); assert.match(await keys(ev), /^↵/, 'answered, and Next shows Enter');
  await done();
  const phone = await open({ct_set: {anim: 'off', snd: 'off'}}); assert.equal(await keys(phone.ev), ''); await phone.done();
});

for (const [who, size, seen] of [['new player', [1440, 900], {ct_intro: null}], ['returning player, narrow window', [800, 900], {}], ['new player, upright iPad', [820, 1180], {ct_intro: null}]]) test(`${who}: every step of the tour says click, and a click does it`, {timeout: 60000}, async () => {
  const {p, ev, done} = await open({ct_v2: null, ct_noask: null, ct_set: {anim: 'fast', snd: 'off'}, ...seen}, {size, context: {hasTouch: false, isMobile: false}});
  const said = [], pill = () => ev(() => $('wback').hidden ? '' : $('wback').textContent), step = async h => {
    await p.waitForFunction(h => document.querySelector('#wsay b')?.textContent === h, h); said.push(await ev(() => $('wsay').innerText));
    assert.ok(await ev(() => { const g = $('wgho'); if (!g) return true;
      const r = g.getBoundingClientRect(), q = $('wring').getBoundingClientRect(); return r.right > q.left && r.left < q.right && r.bottom > q.top && r.top < q.bottom; }), h + ': the hand points inside the ring');
  };
  const next = () => p.click('#wsay [data-k=welgo]'), ring = async () => { const b = await p.locator('#wring').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  said.push(await ev(() => $('xmod').innerText)); await p.click('#xmod [data-k=welgo]');
  await step('Click Practice'); await p.click('#v_prac');
  await step(seen.ct_intro === null ? 'This is Practice' : 'The new Practice page'); await next(); await step('Or pick a drill'); await next();
  await step('Now click History'); await p.click('#v_hist');
  await step('Go back a week'); await p.click('#hwkh button >> nth=0');
  await step('Click a day'); await p.waitForTimeout(400); await ring();
  await step('Now click a hand'); await p.waitForTimeout(400); await ring(); await p.waitForTimeout(300); assert.equal(await pill(), 'Now close it'); await p.keyboard.press('Escape');
  await step('Click Over time'); await p.click('#hsec [data-v=time]');
  await step('Money won or lost'); await next(); await step('Right moves'); await next();
  await step('Click the strategy card'); await p.click('#scard'); await p.waitForTimeout(700); assert.equal(await pill(), 'Click outside to close it'); await p.mouse.click(12, size[1] - 12);
  await step('Click your player card'); await p.click('#wal'); await p.waitForTimeout(700); assert.equal(await pill(), 'Click ⚙ to turn it over');
  await p.click('#psheet [data-k=open]'); await p.waitForTimeout(700); assert.equal(await pill(), 'Now click Flip back'); await p.click('#psheet [data-k=setback]');
  await step('Now click Shop'); await p.click('#psshop');
  await step('Click something you like'); await p.waitForTimeout(300); await ring();
  await step('See it on your table'); await next(); await step('Locked ones are earned'); await next(); await p.waitForTimeout(300);
  assert.equal(await ev(() => $('wdim')), null); assert.doesNotMatch(said.join(' '), /\b(drag|swipe|slide|pull|push|tap)\b/i);
  await done();
});
});
