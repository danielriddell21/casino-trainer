// Landscape and upright tablets smoke test: every Play and Practice page fits the screen with no page scroll,
// the tabs sit in the header, controls stay on screen and clear of the stats, and nothing throws. Run: node --test tests/landscape.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import pw from './pw.mjs';
import {phone} from './app.mjs';

// iPhone SE, 15 and Pro Max sideways, iPad, laptops, 1080p
const SIZES = [[667, 375], [852, 393], [932, 430], [1180, 820], [1280, 800], [1440, 900], [1920, 1080]];
// [page, boxes that must be on screen, [upper, lower] pairs that must not overlap]
const PAGES = {
  'bj play': ['bj', 'play', ['#tbl', '#gst', '#ctl .bchips', '[data-k=deal]'], [['#gst', '#ctl .row3']]],
  'bj hub': ['bj', 'prac', ['#s_bd .phg', '#s_bd .phero', '#s_bd .lrn .prw', '#s_bd .ptl:last-child', '#s_bd .chl .prw:last-child', '#s_bd .aft .prw'], [['#s_bd .phero', '#s_bd .lrn'], ['#s_bd .drl', '#s_bd .chl'], ['#s_bd .lrn', '#s_bd .aft']]],
  'bj prac': ['bj', 'prac', ['#s_bd .dtbl', '#s_bd [data-k=dr][data-v=P]', '#s_bd .drow'], [['#s_bd .drow', '#s_bd .dtbl']], 'smart'],
  'rl play': ['rl', 'play', ['#s_rp .laywrap', '#rspin', '#s_rp .rchips', '#rst'], [['#rst', '#s_rp .row3 .btn']]],
  'rl hub': ['rl', 'prac', ['#s_rq .phg', '#s_rq .phero', '#s_rq .lrn .prw', '#s_rq .ptl:last-child', '#s_rq .chl .prw:last-child', '#s_rq .aft .prw'], [['#s_rq .phero', '#s_rq .lrn'], ['#s_rq .drl', '#s_rq .chl'], ['#s_rq .lrn', '#s_rq .aft']]],
  'rl prac': ['rl', 'prac', ['#s_rq .dtbl', '#qopts', '#s_rq .drow'], [['#s_rq .drow', '#s_rq .dtbl']], 'croup'],
};

test('landscape pages fit the screen', {timeout: 120000}, async () => {
  const browser = await pw.chromium.launch();
  const bad = [];
  try {
    for (const [w, h] of SIZES) {
      const {p, ctx, errs} = await phone(browser, {size: [w, h], context: {isMobile: false}, timeout: 30000, every: {ct_noask: 1, ct_set: {anim: 'off'}}});
      await p.waitForTimeout(400);
      for (const [name, [g, v, sels, pairs, drill]] of Object.entries(PAGES)) {
        await p.evaluate(([g, v, drill]) => { NAV.g = g; NAV.v = v; show(); if (drill) begin(g, drill); }, [g, v, drill]);
        await p.waitForTimeout(300);
        const r = await p.evaluate(([sels, pairs]) => {
          const box = s => { const e = document.querySelector(s); return e?.getBoundingClientRect().toJSON(); };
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
          if (!b?.width) bad.push(`${at}: ${s} missing`);
          else if (b.left < 0 || b.right > w + 1 || b.top < r.top.bottom - 1 || b.bottom > h + 1) bad.push(`${at}: ${s} off screen ${JSON.stringify(b)}`);
        }
        for (const o of r.overlaps) bad.push(`${at}: ${o}`);
      }
      bad.push(...errs.map(e => `${w}x${h}: page error ${e}`));
      await ctx.close();
    }
  } finally { await browser.close(); }
  assert.deepEqual(bad, []);
});

// Upright and 700px wide or more (iPads, a narrow window): the phone's own layout, filling the screen, with the tabs at the bottom
test('upright tablets and narrow windows are filled', {timeout: 120000}, async () => {
  const browser = await pw.chromium.launch();
  const bad = [];
  try {
    await Promise.all([[700, 1000], [744, 1133], [800, 900], [820, 1180], [1024, 1366]].map(async ([w, h]) => {
      const {p, ctx, errs} = await phone(browser, {size: [w, h], context: {isMobile: false}, timeout: 30000, every: {ct_noask: 1, ct_set: {anim: 'off'}}});
      await p.waitForTimeout(400);
      for (const [name, [g, v, sels, , drill]] of Object.entries(PAGES)) {
        await p.evaluate(([g, v, drill]) => { NAV.g = g; NAV.v = v; show(); if (drill) begin(g, drill); }, [g, v, drill]);
        await p.waitForTimeout(300);
        const r = await p.evaluate(sels => {
          const box = s => { const e = document.querySelector(s); return e?.getBoundingClientRect().toJSON(); };
          return {sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, nav: box('.nav'), top: box('.top'), boxes: sels.map(s => [s, box(s)])};
        }, sels);
        const at = `${w}x${h} ${name}`;
        if (r.sw > w || r.sh > h) bad.push(`${at}: page scrolls (${r.sw}x${r.sh})`);
        if (Math.abs(r.nav.bottom - h) > 1 || r.nav.width < w - 1) bad.push(`${at}: the bar is not along the bottom`);
        for (const [s, b] of r.boxes) {
          if (!b?.width) bad.push(`${at}: ${s} missing`);
          else if (b.left < 0 || b.right > w + 1 || b.top < r.top.bottom - 1 || b.bottom > r.nav.top + 1) bad.push(`${at}: ${s} off screen ${JSON.stringify(b)}`);
        }
        const [, first] = r.boxes[0], low = Math.max(...r.boxes.map(([, b]) => b.bottom));
        if (/play|prac/.test(name) && first.width < w * .9) bad.push(`${at}: the table is ${Math.round(first.width)} wide`);
        if (r.nav.top - low > h * .06) bad.push(`${at}: ${Math.round(r.nav.top - low)}px empty above the bar`);
      }
      bad.push(...errs.map(e => `${w}x${h}: page error ${e}`));
      await ctx.close();
    }));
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
      const {p, ctx, errs} = await phone(browser, {size: [w, h], context: {isMobile: false}, timeout: 30000, every: {ct_noask: 1, ct_v2: 1, ct_pnask: 1, ct_set: {anim: 'off'}}}); await p.waitForTimeout(400);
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
          SET.detail = d; globalThis.CHSEC = s; globalThis.CSEL = null; csRender();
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
      bad.push(...errs.map(e => `${w}x${h}: page error ${e}`));
      await ctx.close();
    }
  } finally { await browser.close(); }
  assert.deepEqual(bad, []);
});
