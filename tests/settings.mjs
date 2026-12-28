// Settings: the back of the player card. Every row saves, the section names jump, and reset and moving progress work.
// Run: node --test tests/settings.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import pw from './pw.mjs';
import {phone} from './app.mjs';

const browser = await pw.chromium.launch();
test.after(() => browser.close());

// opens Settings on a phone; `store` is what localStorage holds before the first load
async function settings(store = {}, size = undefined, before = () => {}) {
  const {p, ev, done} = await phone(browser, {size, timeout: 5000, ready: p => p.addInitScript(before), every: {ct_noask: 1}, store: {ct_set: {anim: 'off'}, ...store}});
  await p.waitForTimeout(500);
  const open = async () => { await p.click('#wal'); await p.waitForTimeout(100); await p.click('#psheet [data-k=open]'); await p.waitForTimeout(100); };
  await open();
  const row = k => p.click(`#profbody [data-k=setrow][data-v="${k}"]`);
  const pick = (k, v) => p.click(`#profbody [data-v="${k}|${v}"]`);
  return {p, ev, row, pick, open, done};
}

test.describe('settings', {concurrency: 4}, () => {
test('sounds are on by default; Off stays off and the old default moves once', async () => {
  for (const [was, now] of [[null, 'on'], [{hap: 'on'}, 'on'], [{snd: 'fallback'}, 'on'], [{snd: 'off'}, 'off'], [{snd: 'on'}, 'on']]) {
    const {ev, done} = await settings(was ? {ct_set: was} : {});
    assert.equal(await ev(() => SET.snd), now, JSON.stringify(was)); await done();
  }
  // 'If no haptics', picked before v2.4.1, becomes what was heard. This test phone can vibrate, an iPhone can't
  for (const [hap, vibrates, now] of [['on', true, 'off'], ['off', true, 'on'], ['on', false, 'on']]) {
    const {ev, done} = await settings({ct_set: {snd: 'fallback', hap}, ct_sndmig: 1}, undefined, vibrates ? undefined : () => { delete Navigator.prototype.vibrate; });
    assert.deepEqual(await ev(() => [SET.snd, ls('ct_set').snd]), [now, now], `haptics ${hap}, vibrates: ${vibrates}`); await done();
  }
});
test('every row saves what you pick', async () => {
  const {p, ev, row, pick, done} = await settings();
  for (const [k, v, key] of [['s_ride', 'auto', 'ride'], ['s_lvl', 'score', 'level'], ['s_det', 'maths', 'detail'], ['s_exp', 'off', 'explain'], ['s_tiph', '2', 'tiph'], ['s_text', 'large', 'text'], ['s_anim', 'fast', 'anim']]) {
    await row(k); await pick(k, v);
    assert.equal(await ev(key => ls('ct_set')[key], key), v, key);
    assert.equal(await ev(k => document.querySelectorAll('#profbody [data-k=setrow][aria-expanded=true]').length === 1 && document.querySelector(`#profbody [data-v="${k}"] .val`).textContent, k), await ev(([k, v]) => document.querySelector(`#profbody [data-v="${k}|${v}"]`).textContent, [k, v]), 'the row shows its value');
    await row(k);
  }
  assert.equal(await ev(() => document.querySelectorAll('#profbody .pls').length), 0, 'rows close again');
  await row('zr'); await pick('zr', '0'); assert.equal(await ev(() => ls('ct_set').partage), false);
  for (const [k, key] of [['s_snd', 'snd'], ['s_hap', 'hap'], ['s_swp', 'swipe'], ['s_xdrop', 'xdrop'], ['s_xrev', 'xrev'], ['s_xcol', 'xcol']]) {
    const was = await ev(key => SET[key] || 'on', key);
    await p.click(`#profbody .sw[data-v^="${k}|"]`);
    assert.equal(await ev(key => ls('ct_set')[key], key), was === 'on' ? 'off' : 'on', key);
  }
  await ev(() => { window.heard = []; const real = sfx; window.sfx = (kind, force) => { heard.push(kind); real(kind, force); }; });
  await p.click('#profbody .sw[data-v^="s_snd|"]'); assert.equal(await ev(() => ls('ct_set').snd), 'on');
  await p.waitForFunction(() => heard.includes('land')); // Sounds turned on lets you hear one
  await pick('s_c2', '#1f9aa0'); assert.equal(await ev(() => ls('ct_c2')), '#1f9aa0');
  await row('dgoal'); await p.click('#profbody [data-k=dgoal][data-v="40"]'); assert.equal(await ev(() => ls('ct_day').goal), 40);
  await done();
});

test('large text makes the words bigger, fits every phone, and leaves the tables alone', async () => {
  for (const size of [[320, 568], [375, 667], [393, 852], [852, 393]]) {
    const {p, ev, done} = await settings({ct_nav: {g: 'rl', v: 'play'}}, size);
    const read = async text => {
      await ev(text => { SET.text = text; SET.detail = 'maths'; saveSet(); syncUI(); }, text);
      await p.click('#cbtabs button >> nth=2'); await p.waitForTimeout(600);
      const set = await ev(() => { const b = $('profbody'); return {row: b.querySelector('.srw').getBoundingClientRect().height, wide: b.scrollWidth - b.clientWidth, jump: b.querySelector('[data-sec=feel]').getBoundingClientRect().top - b.getBoundingClientRect().top}; });
      const rest = await ev(() => {
        const at = s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].join(); };
        slotShow(1, 10, true); const box = document.querySelector('#xmod>div'), r = box.getBoundingClientRect(), slot = document.querySelector('.slm').getBoundingClientRect();
        const popup = {fits: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && slot.left >= r.left && slot.right <= r.right, title: document.querySelector('#xmod .xh').getBoundingClientRect().height};
        $('xmod').hidden = true; rShow('Zero is the house edge.');
        return {popup, tip: document.querySelector('#rmsg .thd').getBoundingClientRect().height, table: at('#lay') + at('#s_rp .row3')};
      });
      return {...set, ...rest};
    };
    const now = await read('normal'), big = await read('large'), at = size.join('x');
    assert.ok(big.tip > now.tip * 1.1 && big.popup.title > now.popup.title * 1.1 && big.row > now.row * 1.1, `${at} grows ${JSON.stringify([now, big])}`);
    assert.ok(big.popup.fits && big.wide <= 0 && Math.abs(big.jump) < 30, `${at} fits ${JSON.stringify(big)}`);
    assert.equal(big.table, now.table, `${at} table`);
    await done();
  }
});

test('your £2 colour says when it matches a chip set you wear', async () => {
  for (const [chips, says] of [['classic', false], ['neon', true]]) {
    const {ev, done} = await settings({ct_shmig: 1, ct_shop: {own: {[`chips.${chips}`]: 1}, eq: {chips}}});
    assert.equal((await ev(() => document.querySelector('#profbody').textContent)).includes('Matches your chip set'), says, chips);
    await done();
  }
});

test('table rules and other players open in the list', async () => {
  const {p, ev, row, pick, done} = await settings();
  const edge = () => ev(() => document.querySelector('#profbody [data-v=rules] .val').textContent), was = await edge();
  await row('rules'); await pick('r_17', '1'); await pick('r_dk', '6'); await pick('r_pk', '1'); await pick('r_cs', '0');
  await p.selectOption('#profbody .mnu select', '911'); await p.click('#profbody .sw[data-v^="r_das|"]');
  assert.deepEqual(await ev(() => ls('ct_r')), {decks: 6, peek: true, h17: true, dbl: '911', das: false, csm: false});
  assert.notEqual(await edge(), was, 'the house edge follows');
  await row('bots'); await pick('s_nb', '4');
  assert.deepEqual(await ev(() => SET.bots), ['pro', 'bad', 'avg', 'avg'], 'only how many is set here');
  await done();
});

test('tapping moments need animations', async () => {
  const {ev, p, done} = await settings({ct_set: {anim: 'off', xdrop: 'on'}});
  assert.ok(await ev(() => document.querySelector('.sw[data-v^="s_xdrop|"]').disabled));
  await p.click('[data-v=s_anim]'); await p.click('[data-v="s_anim|on"]');
  assert.ok(await ev(() => { const b = document.querySelector('.sw[data-v^="s_xdrop|"]'); return !b.disabled && b.classList.contains('on'); }));
  await done();
});

test('the section names jump and follow the scroll', async () => {
  const {p, ev, done} = await settings();
  const on = () => ev(() => document.querySelector('#cbtabs .on').textContent);
  assert.equal(await on(), 'Table');
  for (const [k, n] of [['coach', 'Coach'], ['feel', 'Feel'], ['you', 'You'], ['table', 'Table']]) {
    await p.click(`[data-k=setjump][data-v=${k}]`); await p.waitForTimeout(100);
    assert.equal(await on(), n);
    assert.ok(await ev(k => { const h = document.querySelector(`.gh[data-sec=${k}]`).getBoundingClientRect(), b = $('profbody').getBoundingClientRect(); return h.top >= b.top - 1 && h.bottom <= b.bottom; }, k), n + ' is in view');
  }
  await p.waitForTimeout(700);
  await ev(() => { $('profbody').scrollTop = document.querySelector('.gh[data-sec=feel]').offsetTop - $('profbody').offsetTop; }); await p.waitForTimeout(100);
  assert.equal(await on(), 'Feel', 'scrolling marks the section');
  await done();
});

test('the card turns over, and always opens on its front', async () => {
  const {p, ev, open, done} = await settings();
  const side = () => ev(() => [PBACK, !!document.querySelector('#pfront').offsetHeight, $('psheet').getAttribute('aria-label')]);
  assert.deepEqual(await side(), [true, false, 'Settings']);
  await p.keyboard.press('Escape'); assert.deepEqual(await side(), [false, true, 'Player card'], 'Escape turns it back first');
  await p.keyboard.press('Escape'); assert.equal(await ev(() => PSC.y), 1);
  await open(); await ev(() => cardsShut()); await p.click('#wal'); await p.waitForTimeout(100);
  assert.deepEqual(await side(), [false, true, 'Player card']);
  await ev(() => { SET.anim = 'on'; }); await p.click('#psheet [data-k=open]'); await p.waitForTimeout(700);
  assert.deepEqual([await side(), await ev(() => $('psheet').style.transformOrigin)], [[true, false, 'Settings'], ''], 'with the turn animated too');
  await done();
});

test('start again asks first, and keeps the settings', async () => {
  const {p, ev, done} = await settings({ct_set: {anim: 'off', level: 'clean'}, ct_w: 1245, ct_swmig: 1});
  await p.click('[data-k=setask][data-v=reset]'); assert.equal(await ev(() => WALLET), 1245);
  await p.click('.ask [data-k=setask]'); assert.equal(await ev(() => document.querySelectorAll('.ask').length), 0); assert.equal(await ev(() => WALLET), 1245, 'keep it all');
  await p.click('[data-k=setask][data-v=reset]');
  await Promise.all([p.waitForEvent('load'), p.click('[data-k=resets]')]); await p.waitForTimeout(400);
  assert.deepEqual(await ev(() => [WALLET, SET.level]), [200, 'clean']);
  await done();
});

test('progress moves with a code', async () => {
  const a = await settings({ct_w: 1245});
  const code = await a.ev(() => pxCode());
  await a.ev(() => { Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: t => { window.copied = t; return Promise.resolve(); }}}); });
  await a.p.click('[data-k=pxout]'); await a.p.waitForTimeout(50);
  assert.ok(await a.ev(() => window.copied.startsWith('CT1.') && document.querySelector('[data-k=pxout]').textContent === 'Copied ✓'));
  await a.ev(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await a.p.click('[data-k=pxout]'); await a.p.waitForSelector('.ask #pxt');
  assert.ok(await a.ev(() => $('pxt').value.startsWith('CT1.')), 'the code shows when it cannot be copied');
  await a.done();
  const b = await settings();
  await b.p.click('[data-k=setask][data-v=paste]'); await b.p.fill('#pxt', 'nonsense'); await b.p.click('[data-k=pxload]');
  assert.ok(await b.ev(() => !$('pxe').hidden)); assert.equal(await b.ev(() => WALLET), 200);
  await b.p.fill('#pxt', code); await Promise.all([b.p.waitForEvent('load'), b.p.click('[data-k=pxload]')]); await b.p.waitForTimeout(400);
  assert.equal(await b.ev(() => WALLET), 1245);
  await b.done();
});

test('reminders follow the phone', async () => {
  const {ev, done} = await settings();
  assert.match(await ev(() => $('profbody').textContent), /Open the Home Screen app to turn these on/);
  await ev(() => { globalThis.pushOK = () => true; globalThis.PSUB = null; renderSet(); });
  await ev(() => new Promise(r => { setTimeout(r, 300); })); // it asks the phone, and hears that nobody signed up
  assert.equal(await ev(() => document.querySelector('[data-k=pkon]').getAttribute('aria-checked')), 'false');
  assert.match(await ev(() => $('profbody').textContent), /Sends your streak, last practice, coins, shop items and time zone/, 'it says what it sends');
  await ev(() => { PSUB = true; renderSet(); });
  assert.equal(await ev(() => document.querySelector('[data-k=pkoff]').getAttribute('aria-checked')), 'true');
  await done();
});

test('it fits every screen, open rows included', async () => {
  for (const size of [[320, 568], [375, 667], [430, 932], [667, 375], [852, 393], [1440, 900]]) {
    const {ev, done} = await settings({}, size);
    for (const k of ['', 'rules', 'bots', 's_anim']) {
      const r = await ev(k => {
        globalThis.SROW = k; renderSet();
        const b = $('profbody'), c = $('psheet').getBoundingClientRect(), t = document.querySelector('#cbhead button').getBoundingClientRect(), s = $('cbsig').getBoundingClientRect();
        return {wide: b.scrollWidth - b.clientWidth, inside: c.right <= innerWidth && t.right <= c.right && s.bottom <= c.bottom && s.bottom <= innerHeight, tall: b.clientHeight, cut: Array.from(b.querySelectorAll('.pls button')).filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)};
      }, k);
      assert.ok(r.wide <= 0 && r.inside && r.tall > 200, `${size} ${k}: ${JSON.stringify(r)}`); assert.deepEqual(r.cut, [], `${size} ${k}`);
    }
    await done();
  }
});
});
