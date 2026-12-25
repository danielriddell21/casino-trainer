// Every chip value takes the equipped set and edge, career sets included, and a picked £2 colour beats them all.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {offSeason} from './season.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const url = f => new URL('../' + f, import.meta.url).href;

test('chip sets, edges and the £2 colour', async () => {
  const browser = await pw.chromium.launch();
  try {
    const p = await browser.newPage({viewport: {width: 393, height: 737}}), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await offSeason(p);
    await p.addInitScript(() => { localStorage.setItem('ct_noask', '1'); localStorage.setItem('ct_set', '{"anim":"off"}'); });
    await p.goto(url('index.html'));
    await p.addScriptTag({url: url('career.js')});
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
