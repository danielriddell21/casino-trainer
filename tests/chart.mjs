// Strategy chart marks: mastered squares are coloured in, weak spots carry a badge, and every letter stays readable in every look.
// Run: node --test tests/chart.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {offSeason} from './season.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const page = 'file://' + path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../index.html');
const LOOKS = ['classic', 'clear', 'vintage', 'midnight', 'blueprint', 'neon'];
const SHOTS = process.env.SHOTS; // a folder to save a picture of each look in

test('mastered and weak squares stand out in every look', {timeout: 120000}, async () => {
  const browser = await pw.chromium.launch(), bad = [];
  try {
    for (const [w, h] of [[393, 737], [667, 375]]) {
      const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce'});
      const p = await ctx.newPage();
      p.on('pageerror', e => bad.push('page error ' + e.message));
      await offSeason(p);
      await p.addInitScript(() => { localStorage.setItem('ct_noask', '1'); localStorage.setItem('ct_set', JSON.stringify({anim: 'off'})); });
      await p.goto(page);
      await p.waitForTimeout(900);
      await p.evaluate(() => {
        // the left half of each chart mastered, two squares missed
        for (const s of ['H', 'S', 'P']) for (let r = 1; r <= 20; r++) for (const u of [2, 3, 4, 5, 6, 7]) SR[s + r + '|' + u] = {b: 2, d: today() + 3, n: 5, m: 1};
        for (const k of ['H9|3', 'S18|3', 'P8|3']) SR[k] = {b: 0, d: today(), n: 9, m: 11};
        SR['H16|10'] = SR['P9|10'] = {b: 1, d: today(), n: 5, m: 2};
        NAV.g = 'bj'; NAV.v = 'play'; show();
      });
      await p.click('#scard');
      await p.waitForTimeout(700);
      for (const look of LOOKS) {
        for (const sec of ['H', 'S', 'P']) {
          bad.push(...await p.evaluate(([look, sec]) => {
            SHOP.eq.look = look; shopApply(); CHSEC = sec; CSEL = null; csRender(false);
            const cv = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
            const rgb = c => { cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); };
            const lum = c => rgb(c).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
            const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
            const out = [], seen = {}, say = m => out.push(`${innerWidth} ${look} ${sec}: ${m}`);
            const tds = [...document.querySelectorAll('#chart td')];
            for (const td of tds) {
              const s = getComputedStyle(td), t = td.innerText.trim(), m = td.classList.contains('ms');
              if (con(s.color, s.backgroundColor) < 4.5) say(`${t} ${m ? 'mastered' : 'to learn'} contrast ${con(s.color, s.backgroundColor).toFixed(1)}`);
              (seen[t] ||= {})[m ? 'm' : 'u'] = s.backgroundColor;
            }
            for (const t in seen) if (seen[t].m && seen[t].u) {
              const a = rgb(seen[t].m), b = rgb(seen[t].u), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
              if (d < 45) say(`${t} mastered and to learn look the same (${d.toFixed(0)})`);
            }
            const weak = tds.filter(td => td.classList.contains('miss'));
            if (weak.length !== { H: 2, S: 1, P: 2 }[sec]) say(`${weak.length} weak squares`);
            for (const td of weak) {
              const a = getComputedStyle(td, '::after');
              if (a.content !== `"${td.dataset.m}"`) say('badge shows ' + a.content);
              if (con(a.color, a.backgroundColor) < 4.5) say('badge contrast');
              if (parseFloat(a.top) > -4) say('badge sits over the letter');
            }
            return [...new Set(out)];
          }, [look, sec]));
          if (SHOTS) await p.locator('#csheet').screenshot({path: `${SHOTS}/${w}-${look}-${sec}.png`});
        }
      }
      await ctx.close();
    }
  } finally { await browser.close(); }
  assert.deepEqual(bad, [], bad.join('\n'));
});
