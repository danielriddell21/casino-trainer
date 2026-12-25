// Landscape smoke test: every Play and Practice page fits the screen with no page scroll,
// the tabs sit in the header, controls stay on screen and clear of the stats, and nothing throws. Run: node --test tests/landscape.mjs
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
      await offSeason(p);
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

// Both pull-down cards hang on the right at about portrait width, with nothing on them overlapping
// at any hint detail, and a round from History opens in a floating box.
test('cards and popups stay narrow in landscape', {timeout: 120000}, async () => {
  const browser = await pw.chromium.launch();
  const bad = [];
  try {
    for (const [w, h] of [[568, 320], [667, 375], [852, 393], [932, 430], [1180, 820]]) {
      const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true});
      const p = await ctx.newPage();
      p.on('pageerror', e => bad.push(`${w}x${h}: page error ${e.message}`));
      await offSeason(p);
      await p.addInitScript(() => { for (const k of ['ct_noask', 'ct_v2', 'ct_pnask']) localStorage.setItem(k, '1'); localStorage.setItem('ct_set', JSON.stringify({anim: 'off'})); });
      await p.goto(page); await p.waitForTimeout(400);
      const at = m => bad.push(`${w}x${h}: ${m}`);
      const side = async id => {
        const r = await p.evaluate(id => { const b = document.getElementById(id).getBoundingClientRect(), z = b.width / document.getElementById(id).offsetWidth; return {w: b.width / z, left: b.left, right: b.right, bottom: b.bottom}; }, id);
        if (r.w > 441 || r.left < 0 || r.right > w || r.right < w - 40) at(`${id} is not a card on the right ${JSON.stringify(r)}`);
      };
      await p.evaluate(() => { document.getElementById('xmod').hidden = true; NAV.g = 'bj'; NAV.v = 'play'; show(); $('scard').click(); });
      await p.waitForTimeout(700); await side('csheet');
      const over = await p.evaluate(() => {
        const out = [], box = s => document.querySelector(s).getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        for (const d of ['short', 'why', 'maths']) for (const s of ['H', 'S', 'P']) {
          SET.detail = d; CHSEC = s; CSEL = null; csRender();
          for (const v of [...document.querySelectorAll('#chart td')].map(t => t.dataset.v)) {
            CSEL = v; csRender();
            const text = [...$('csbody').children].map(e => e.getBoundingClientRect());
            if (text.some(t => hit(t, box('#cskey')) || hit(t, box('#chart')))) out.push('text on ' + d + ' ' + v);
          }
          for (const [a, b] of [['#chart', '#cskey'], ['#cskey', '#csmode'], ['#chart', '#csmode'], ['#chart', '#csheet .cpull']]) if (hit(box(a), box(b))) out.push(a + ' on ' + b);
        }
        return out.slice(0, 3);
      });
      over.forEach(at);
      await p.evaluate(() => { cardsShut(); $('wal').click(); }); await p.waitForTimeout(700); await side('psheet');
      await p.evaluate(() => setFlip(true)); await p.waitForTimeout(900); await side('psheet');
      await p.evaluate(() => { cardsShut(); }); await p.waitForTimeout(500);
      const m = await p.evaluate(() => { const e = $('hround'); e.hidden = false; const b = e.querySelector('.sh').getBoundingClientRect(); return {l: b.left, r: innerWidth - b.right, t: b.top, b: innerHeight - b.bottom, w: b.width}; });
      if (m.w > 580 || Math.abs(m.l - m.r) > 2 || Math.abs(m.t - m.b) > 2 || m.b < 5) at(`round box is not centred ${JSON.stringify(m)}`);
      await ctx.close();
    }
  } finally { await browser.close(); }
  assert.deepEqual(bad, []);
});
