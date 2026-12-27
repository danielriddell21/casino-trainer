// Every chip value takes the equipped set and edge, career sets included, and a picked £2 colour beats them all.
import test from 'node:test';
import assert from 'node:assert/strict';
import pw from './pw.mjs';
import {chunk, page} from './serve.mjs';
import {phone} from './app.mjs';

test('chip sets, edges and the £2 colour', async () => {
  const browser = await pw.chromium.launch();
  try {
    const {p, errs} = await phone(browser, {context: {hasTouch: false, isMobile: false}, every: {ct_noask: 1, ct_set: {anim: 'off'}}});
    await p.addScriptTag({url: page + chunk('career'), type: 'module'});
    await p.waitForTimeout(300);
    const bad = await p.evaluate(() => {
      const out = [], vals = ['c2', 'c5', 'c10', 'c25', 'c100'], sets = [...SHOPI.chips.it.map(x => x[0]), 'sonny', 'ashby'];
      const look = (set, c) => { shopApply(); const e = document.createElement('span'); e.className = 'chip ' + c; document.body.append(e); const s = getComputedStyle(e), r = {fill: s.backgroundImage + s.backgroundColor, plain: s.backgroundColor, edge: s.borderTopColor, text: s.color}; e.remove(); return r; };
      const pick = v => { $('s_c2').value = v; $('s_c2').onchange(); };
      SHOP.eq.chips = 'classic'; SHOP.eq.ce = 'dashed'; pick(C2S[0][0]);
      const classic = Object.fromEntries(vals.map(c => [c, look('classic', c).fill]));
      for (const set of sets) for (const [ce] of SHOPI.ce.it) {
        SHOP.eq.chips = set; SHOP.eq.ce = ce; pick(C2S[0][0]);
        for (const c of vals) {
          const l = look(set, c);
          if (set !== 'classic' && l.fill === classic[c]) out.push(`${set}: ${c} keeps the classic colour`);
          if (l.plain === l.edge) out.push(`${set} ${ce}: the edge of ${c} is lost`);
        }
        const match = look(set, 'c2').fill, edge = look(set, 'c2').edge, seen = new Set([match + look(set, 'c2').text]);
        for (const [v] of C2S.slice(1)) { pick(v); const l = look(set, 'c2'); seen.add(l.fill + l.text); if (l.edge !== edge && !(set === 'noir' && !['brass', 'goldrim'].includes(ce))) out.push(`${set} ${ce}: picking ${v} changes the edge`); }
        // easy to tell from every other chip in the set, by its fill, or by its number on the black set
        const rgb = l => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = set === 'noir' ? l.text : (l.fill.match(/(rgb|color)\([^)]*\)/g) || []).filter(x => x !== 'rgba(0, 0, 0, 0)').pop(); c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
        for (const [v] of C2S.slice(1)) { pick(v); const a = rgb(look(set, 'c2')); for (const c of vals.slice(1)) { const b = rgb(look(set, c)), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < 40) out.push(`${set} ${ce}: £2 in ${v} is too close to ${c} (${Math.round(d)})`); } }
        if (seen.size !== C2S.length) out.push(`${set} ${ce}: a picked £2 colour does not show`);
        pick(C2S[0][0]); if (look(set, 'c2').fill !== match) out.push(`${set}: Match does not come back`);
      }
      // the shop's pictures wear the same colours as the table, in every set
      for (const set of SHOPI.chips.it.map(x => x[0])) for (const v of [C2S[0][0], C2S[1][0]]) {
        SHOP.eq.chips = set; SHOP.eq.ce = 'dashed'; pick(v); const want = look(set, 'c2').fill;
        for (const worn of ['classic', 'pastel']) {
          SHOP.eq.chips = worn; shopApply(); shOpen('chips.' + set);
          for (const q of ['#shstg .c2', `#shbody [data-v="chips.${set}"] .c2`]) { const s = getComputedStyle(document.querySelector(q)); if (s.backgroundImage + s.backgroundColor !== want) out.push(`shop: ${set} over ${worn} with ${v} in ${q}`); }
        }
        shShut();
      }
      pick(C2S[0][0]);
      return out;
    });
    assert.deepEqual(bad, []);
    assert.deepEqual(errs, []);
  } finally { await browser.close(); }
});

test('a chip you can bet with is never faded, at both games: only the ring marks the picked one', async () => {
  const browser = await pw.chromium.launch();
  try {
    const {p, errs} = await phone(browser, {every: {ct_noask: 1, ct_set: {anim: 'off'}}});
    for (const [g, sel] of [['bj', '.bchips .chips button'], ['rl', '.rch']]) {
      await p.evaluate(g => { NAV.g = g; NAV.v = 'play'; show(); }, g);
      await p.waitForTimeout(300);
      const chips = await p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).map(e => ({off: e.disabled, on: e.classList.contains('on'), op: getComputedStyle(e).opacity, ring: getComputedStyle(e).boxShadow !== 'none'})), sel);
      const ready = chips.filter(c => !c.off);
      assert.ok(ready.length >= 4, `${g}: ${ready.length} chips to bet with`);
      assert.deepEqual(ready.filter(c => c.op !== '1'), [], `${g}: none is faded`);
      assert.equal(ready.filter(c => c.on).length, 1, `${g}: one is picked`);
      assert.ok(ready.find(c => c.on).ring, `${g}: the picked one has its ring`);
      assert.ok(chips.filter(c => c.off).every(c => +c.op < .5), `${g}: a chip you can't use still looks it`);
    }
    assert.deepEqual(errs, []);
  } finally { await browser.close(); }
});
