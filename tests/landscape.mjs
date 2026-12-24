// Landscape smoke test: every Play and Practice page fits the screen with no page scroll,
// the tabs sit in the header, controls stay on screen and clear of the stats, and nothing throws. Run: node --test tests/landscape.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const page = 'file://' + path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../index.html');

// iPhone SE, 15 and Pro Max sideways, iPad, laptops, 1080p
const SIZES = [[667, 375], [852, 393], [932, 430], [1180, 820], [1280, 800], [1440, 900], [1920, 1080]];
// [page, boxes that must be on screen, [upper, lower] pairs that must not overlap]
const PAGES = {
  'bj play': ['bj', 'play', ['#tbl', '#gst', '#ctl .bchips', '[data-k=deal]'], [['#gst', '#ctl .row3']]],
  'bj hub': ['bj', 'prac', ['#s_bd .phg', '#s_bd .phero', '#s_bd .lrn .prw', '#s_bd .ptl:last-child', '#s_bd .chl .prw:last-child'], [['#s_bd .phero', '#s_bd .lrn'], ['#s_bd .drl', '#s_bd .chl']]],
  'bj prac': ['bj', 'prac', ['#s_bd .dtbl', '#s_bd [data-k=dr][data-v=P]', '#s_bd .drow'], [['#s_bd .drow', '#s_bd .dtbl']], 'smart'],
  'rl play': ['rl', 'play', ['#s_rp .laywrap', '#rspin', '#s_rp .rchips', '#rst'], [['#rst', '#s_rp .row3 .btn']]],
  'rl hub': ['rl', 'prac', ['#s_rq .phg', '#s_rq .phero', '#s_rq .lrn .prw', '#s_rq .ptl:last-child', '#s_rq .chl .prw:last-child'], [['#s_rq .phero', '#s_rq .lrn'], ['#s_rq .drl', '#s_rq .chl']]],
  'rl prac': ['rl', 'prac', ['#s_rq .dtbl', '#qopts', '#s_rq .drow'], [['#s_rq .drow', '#s_rq .dtbl']], 'croup'],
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
      for (const [name, [g, v, sels, pairs, drill]] of Object.entries(PAGES)) {
        await p.evaluate(([g, v, drill]) => { NAV.g = g; NAV.v = v; show(); if (drill) begin(g, drill); }, [g, v, drill]);
        await p.waitForTimeout(300);
        const r = await p.evaluate(([sels, pairs]) => {
          const box = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect().toJSON(); };
          return {
            sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight,
            nav: box('.nav'), top: box('.top'),
            boxes: sels.map(s => [s, box(s)]),
            overlaps: pairs.filter(([a, b]) => { const x = box(a), y = box(b); return x && y && x.bottom > y.top + 1; }).map(([a, b]) => a + ' overlaps ' + b),
          };
        }, [sels, pairs]);
        const at = `${w}x${h} ${name}`;
        if (r.sw > w || r.sh > h) bad.push(`${at}: page scrolls (${r.sw}x${r.sh})`);
        if (r.nav.bottom > r.top.bottom + 1 || r.nav.left < 0 || r.nav.right > w) bad.push(`${at}: tabs are not in the header`);
        for (const [s, b] of r.boxes) {
          if (!b || !b.width) bad.push(`${at}: ${s} missing`);
          else if (b.left < 0 || b.right > w + 1 || b.top < r.top.bottom - 1 || b.bottom > h + 1) bad.push(`${at}: ${s} off screen ${JSON.stringify(b)}`);
        }
        for (const o of r.overlaps) bad.push(`${at}: ${o}`);
      }
      await ctx.close();
    }
  } finally { await browser.close(); }
  assert.deepEqual(bad, []);
});
