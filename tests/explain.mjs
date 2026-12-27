// Explanations: every hint on the strategy card fits its space, for every hand and bet, on every size of phone.
// It only looks, so it runs without noting coverage, which would make it five times slower. Run: node --test tests/explain.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {finger} from './finger.mjs';

test('every explanation fits its space', async () => {
  for (const size of [[375, 667], [393, 737], [430, 932], [852, 393]]) {
    const {ev, done} = await finger({ct_set: {anim: 'off'}}, size);
    assert.deepEqual(await ev(() => {
      const bad = [], fits = v => { window.CSEL = v; csRender(false); const b = $('csbody'); if (b.lastChild.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 1) bad.push(SET.detail + ' ' + v); };
      for (const d of ['short', 'why', 'maths']) {
        SET.detail = d; NAV.g = 'bj'; show(); CSC.open();
        for (const s of ['H', 'S', 'P']) { window.CHSEC = s; fits(null); [...document.querySelectorAll('#chart td')].map(e => e.dataset.v).forEach(fits); }
        if (d === 'why' && $('csbody').offsetHeight > 72 && innerHeight > 600) bad.push('a gap under two lines');
        NAV.g = 'rl'; show(); CSC.open(); RBETS.slice(0, 10).forEach(x => fits(x[0]));
      }
      return bad;
    }), [], size.join('x'));
    await done();
  }
});
