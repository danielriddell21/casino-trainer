// Portrait lock: the phone layout must not change by a single pixel unless we mean it to.
// Run: node --test tests/portrait.mjs
// Rebaseline (only when a portrait change is intended and approved): UPDATE=1 node --test tests/portrait.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import pw from './pw.mjs';


const here = path.dirname(fileURLToPath(import.meta.url));
const page = 'file://' + path.resolve(here, '../index.html');
const dir = path.join(here, 'portrait');
const UPDATE = !!process.env.UPDATE;

// iPhone SE, iPhone 15 (the reference size), iPhone 15 Pro Max
const SIZES = [[375, 667], [393, 737], [430, 932]];

// Each state starts from a fresh page; steps run in order.
const nav = (g, v) => p => p.evaluate(([g, v]) => { NAV.g = g; NAV.v = v; show(); }, [g, v]);
const tap = sel => p => p.click(sel);
const begin = (g, m) => tap(`[data-k=prgo][data-v=${m}]:visible`);
const STATES = {
  'bj-play': [nav('bj', 'play')],
  'bj-play-bet': [nav('bj', 'play'), tap('#mine .spot.mn')],
  'bj-play-dealt': [nav('bj', 'play'), tap('#mine .spot.mn'), tap('[data-k=deal]')],
  'bj-prac-hub': [nav('bj', 'prac')],
  'bj-prac-gate': [nav('bj', 'prac'), begin('bj', 'smart'), nav('bj', 'play'), nav('bj', 'prac')],
  'bj-prac': [nav('bj', 'prac'), begin('bj', 'smart')],
  'bj-card': [nav('bj', 'play'), tap('#scard')],
  'bj-card-hand': [nav('bj', 'play'), tap('#mine .spot.mn'), tap('[data-k=deal]'), tap('#scard')],
  'bj-card-pairs': [nav('bj', 'play'), tap('#scard'), tap('[data-k=chsec][data-v=P]')],
  'hist': [nav('bj', 'hist')],
  'hist-time': [nav('bj', 'hist'), tap('[data-k=hsec][data-v=time]')],
  'rl-play': [nav('rl', 'play')],
  'rl-play-bet': [nav('rl', 'play'), tap('#lay [data-k=rb][data-v=red]'), tap('#lay [data-k=rb][data-v=n17]')],
  'rl-play-track': [nav('rl', 'play'), tap('[data-k=rview][data-v=track]')],
  'rl-prac-hub': [nav('rl', 'prac')],
  'rl-prac-gate': [nav('rl', 'prac'), begin('rl', 'mix'), nav('rl', 'play'), nav('rl', 'prac')],
  'rl-prac': [nav('rl', 'prac'), begin('rl', 'mix')],
  'rl-card': [nav('rl', 'play'), tap('#scard')],
  'rl-card-plan': [nav('rl', 'play'), tap('#scard'), tap('[data-k=rcsec][data-v=plan]')],
  'set-table': [nav('bj', 'play'), tap('#wal'), tap('[data-k=open]')],
  'set-coach': [nav('bj', 'play'), tap('#wal'), tap('[data-k=open]'), tap('[data-k=setjump][data-v=coach]')],
  'set-feel': [nav('bj', 'play'), tap('#wal'), tap('[data-k=open]'), tap('[data-k=setjump][data-v=feel]')],
  'set-you': [nav('bj', 'play'), tap('#wal'), tap('[data-k=open]'), tap('[data-k=setjump][data-v=you]')],
  'set-rules': [nav('bj', 'play'), tap('#wal'), tap('[data-k=open]'), tap('[data-k=setrow][data-v=rules]')],
  'profile': [nav('bj', 'play'), tap('#wal')],
  'shop': [nav('bj', 'play'), tap('#wal'), tap('[data-k=shop]')],
  'intro': [],
};

async function open(browser, [w, h], name) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: 'reduce'});
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({time: new Date('2026-06-10T12:00:00')});
  await p.addInitScript(intro => {
    let s = 12345;
    const next = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s; };
    Math.random = () => next() / 4294967296;
    delete window.AudioContext; delete window.webkitAudioContext; // sounds would use up some of the fixed random numbers and change the cards
    crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = next() % (2 ** (8 * a.BYTES_PER_ELEMENT)); return a; };
    if (!intro) localStorage.setItem('ct_noask', '1');
    localStorage.setItem('ct_set', JSON.stringify({anim: 'off'}));
  }, name === 'intro');
  await p.goto(page);
  await p.clock.runFor(1500);
  return {ctx, p, errs};
}

async function differs(p, a, b) {
  return p.evaluate(async ([a, b]) => {
    const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/png;base64,' + src; });
    const [x, y] = await Promise.all([load(a), load(b)]);
    if (x.width !== y.width || x.height !== y.height) return -1;
    const px = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    const d1 = px(x), d2 = px(y);
    let n = 0;
    for (let i = 0; i < d1.length; i += 4) if (Math.abs(d1[i] - d2[i]) > 24 || Math.abs(d1[i + 1] - d2[i + 1]) > 24 || Math.abs(d1[i + 2] - d2[i + 2]) > 24) n++; // ignore anti-aliasing noise: the corner of the tilted strategy card varies by up to 20
    return n;
  }, [a.toString('base64'), b.toString('base64')]);
}

test('portrait layout is unchanged', {timeout: 600000}, async () => {
  fs.mkdirSync(dir, {recursive: true});
  const browser = await pw.chromium.launch();
  const bad = [];
  try {
    for (const size of SIZES) {
      for (const [name, steps] of Object.entries(STATES)) {
        const {ctx, p, errs} = await open(browser, size, name);
        for (const s of steps) { await s(p); await p.clock.runFor(800); }
        await p.clock.runFor(1500);
        await p.evaluate(() => { const v = document.getElementById('cbver'); if (v) v.textContent = 'Casino Trainer v0.0.0 · build 0'; }); // so its cover is always the same width
        const shot = await p.screenshot({animations: 'disabled', caret: 'hide', mask: [p.getByText(/^Casino Trainer v\d/)]}); // the version changes every release
        const file = path.join(dir, `${size[0]}x${size[1]}-${name}.png`);
        if (errs.length) bad.push(`${path.basename(file)}: page error ${errs[0]}`);
        if (UPDATE || !fs.existsSync(file)) fs.writeFileSync(file, shot);
        else {
          const n = await differs(p, shot, fs.readFileSync(file));
          if (n) { bad.push(`${path.basename(file)}: ${n < 0 ? 'size changed' : n + ' pixels differ'}`); fs.writeFileSync(file.replace(/\.png$/, '.actual.png'), shot); }
        }
        await ctx.close();
      }
    }
  } finally { await browser.close(); }
  assert.deepEqual(bad, [], 'Portrait changed (see tests/portrait/*.actual.png):\n' + bad.join('\n'));
});
