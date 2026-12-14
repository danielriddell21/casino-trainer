// Landscape smoke test: every Play and Practice page fits the screen with no page scroll,
// controls stay on screen, and nothing throws. Run: node --test tests/landscape.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const page = 'file://' + path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../index.html');

// iPhone SE and 15 sideways, iPad, laptop
const SIZES = [[667, 375], [852, 393], [1180, 820], [1280, 800]];
const PAGES = {
  'bj play': ['bj', 'play', ['#tbl', '#ctl', '#gst']],
  'bj prac': ['bj', 'prac', ['#s_bd .dtbl', '#s_bd [data-k=dr][data-v=P]', '#s_bd .dst']],
  'rl play': ['rl', 'play', ['#s_rp .laywrap', '#rspin', '#s_rp .rchips', '#rst']],
  'rl prac': ['rl', 'prac', ['#s_rq .dtbl', '#qopts', '#s_rq .dst']],
};

test('landscape pages fit the screen', {timeout: 120000}, async () => {
  const browser = await pw.chromium.launch();
  const bad = [];
  try {
    for (const [w, h] of SIZES) {
      const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true});
      const p = await ctx.newPage();
      p.on('pageerror', e => bad.push(`${w}x${h}: page error ${e.message}`));
      await p.addInitScript(() => { localStorage.setItem('ct_noask', '1'); localStorage.setItem('ct_set', JSON.stringify({anim: 'off'})); });
      await p.goto(page);
      await p.waitForTimeout(400);
      for (const [name, [g, v, sels]] of Object.entries(PAGES)) {
        await p.evaluate(([g, v]) => { NAV.g = g; NAV.v = v; show(); }, [g, v]);
        await p.waitForTimeout(300);
        const r = await p.evaluate(sels => ({
          sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight,
          nav: document.querySelector('.nav').getBoundingClientRect().toJSON(),
          boxes: sels.map(s => { const e = document.querySelector(s); return [s, e && e.getBoundingClientRect().toJSON()]; }),
        }), sels);
        const at = `${w}x${h} ${name}`;
        if (r.sw > w || r.sh > h) bad.push(`${at}: page scrolls (${r.sw}x${r.sh})`);
        if (r.nav.height < h - 1 || r.nav.width > 120) bad.push(`${at}: nav is not a side rail`);
        for (const [s, b] of r.boxes) {
          if (!b || !b.width) bad.push(`${at}: ${s} missing`);
          else if (b.left < r.nav.right - 1 || b.right > w + 1 || b.top < 0 || b.bottom > h + 1) bad.push(`${at}: ${s} off screen ${JSON.stringify(b)}`);
        }
      }
      await ctx.close();
    }
  } finally { await browser.close(); }
  assert.deepEqual(bad, []);
});
