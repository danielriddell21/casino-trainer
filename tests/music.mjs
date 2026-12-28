// The music in career mode and the shop: every tune is written correctly and sounds, and the right one plays on each screen.
// Run: node --test tests/music.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import pw from './pw.mjs';
import {chunk, page} from './serve.mjs';
import {phone} from './app.mjs';

const browser = await pw.chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
test.after(() => browser.close());

const NAMES = ['shop', 'uk', 'intl', ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => ['venue' + i, 'boss' + i])];

async function alone() {
  const p = await browser.newPage();
  await p.goto(page);
  await p.evaluate(async ([music, ...tunes]) => {
    await import(music);
    for (const f of tunes) Music.learn((await import(f)).TUNES);
  }, ['music', 'tunes', 'background'].map(f => './' + chunk(f)));
  return p;
}

test('there is a tune for the shop and every map, casino and boss, and every bar adds up', async () => {
  const p = await alone();
  const {names, wrong} = await p.evaluate(() => {
    const wrong = [];
    for (const [name, t] of Object.entries(Music.TUNES)) {
      for (const [k, s] of Object.entries(t.sections)) {
        const bars = Music.melodyOf(s.melody);
        if (bars.length !== s.chords.split(' ').length) wrong.push(`${name} ${k}: ${bars.length} bars of melody`);
        bars.forEach((b, i) => { if (b.steps !== t.bar / t.unit) wrong.push(`${name} ${k} bar ${i + 1}: ${b.steps} steps`); });
      }
      const steps = [...t.comp.flatMap(c => c.steps), ...t.bass.steps, ...Object.values(t.drums).flat()];
      if (t.mix.lead.length !== t.form.length || t.mix.comp.length !== t.comp.length) wrong.push(`${name}: a part has no loudness`);
      if (!steps.every(s => /^[xoRw0-9.]*$/.test(s))) wrong.push(`${name}: an unknown step`);
    }
    return {names: Object.keys(Music.TUNES), wrong};
  });
  assert.deepEqual(names.sort((x, y) => x.localeCompare(y)), [...NAMES].sort((x, y) => x.localeCompare(y)));
  assert.deepEqual(wrong, []);
  await p.close();
});

test('every tune is as loud as the others, never too loud, and loops for its whole length', {timeout: 180000}, async () => {
  await Promise.all([0, 1, 2, 3].map(async lane => {
    const p = await alone();
    for (const name of NAMES.filter((_, i) => i % 4 === lane)) {
      const r = await p.evaluate(async name => {
        let parts = 0;
        const b = await Music.draw(name, () => { parts++; });
        const d = b.getChannelData(0);
        let sum = 0, top = 0;
        for (const x of d) { sum += x * x; top = Math.max(top, Math.abs(x)); }
        return {parts, rms: Math.sqrt(sum / d.length), top, seconds: b.duration, want: Music.lineup(name).seconds};
      }, name);
      assert.ok(r.parts > 5, name + ' comes in parts, so it can start early');
      assert.ok(r.rms > 0.08 && r.rms < 0.22, `${name} loudness ${r.rms}`);
      assert.ok(r.top < 2.4, `${name} peak ${r.top}`); // played at 0.4
      assert.ok(Math.abs(r.seconds - r.want) < 0.001, name + ' length');
    }
    await p.close();
  }));
});

test('a tune starts on its first piece, then its loop follows on time, and going back to it needs no drawing', {timeout: 60000}, async () => {
  const p = await alone();
  await p.evaluate(() => {
    window.started = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (at, from) {
      if (this.context instanceof AudioContext) started.push({at, loop: this.loop, node: this});
      return start.call(this, at, from);
    };
    window.phone = new AudioContext();
    Music.play('boss2', phone);
  });
  const looping = n => p.waitForFunction(n => started.filter(s => s.node.loop).length === n, n);
  await looping(1);
  const r = await p.evaluate(() => ({first: started[0].at, loopAt: started.at(-1).at, parts: started.length - 1, seconds: Music.lineup('boss2').seconds}));
  assert.equal(r.parts, 16, 'every two bars are a piece');
  assert.ok(Math.abs(r.loopAt - r.first - r.seconds) < 0.001, 'the loop comes in just as the first time round ends');
  await p.evaluate(() => Music.play('boss0', phone));
  await looping(2);
  await p.evaluate(() => { started.length = 0; Music.play('boss2', phone); });
  await looping(1);
  assert.equal(await p.evaluate(() => started.length), 1, 'kept from before');
  await p.evaluate(() => Music.play('venue0', phone));
  await looping(2);
  await p.evaluate(() => { started.length = 0; Music.play('boss0', phone); });
  await p.waitForFunction(() => started.length > 0);
  assert.equal(await p.evaluate(() => started[0].node.loop), false, 'only the last two are kept');
  assert.equal(await p.evaluate(async () => (await Music.draw('boss2')).numberOfChannels), 2);
  await p.close();
});

async function career(store = {}) {
  const asked = [];
  const {p, errs} = await phone(browser, {
    context: {isMobile: false, reducedMotion: 'reduce'}, timeout: 10000, ready: p => p.on('request', r => { if (['music', 'tunes', 'background'].some(f => r.url().includes(chunk(f)))) asked.push(r.url()); }),
    every: {ct_noask: 1, ct_intro: 1, ct_pnask: 1, ct_v2: 1, ...store, ct_set: {anim: 'off', explain: 'off', bots: ['', '', '', ''], ...store.ct_set}},
  });
  return Object.assign(p, {errs, asked});
}
const enter = async p => {
  await p.waitForFunction(() => window.Career);
  await p.evaluate(() => { document.querySelector('[data-k=prof]').click(); document.querySelector('#psheet .cgc').click(); });
};
const tap = (p, sel) => p.evaluate(s => document.getElementById('career').shadowRoot.querySelector(s).click(), sel);
const plays = (p, name) => p.waitForFunction(n => window.Music?.playing() === n, name);
const P = n => Array.from({length: 7}, (_, i) => i < n ? [3, 3, 3, 3] : [3, 3, 3, 0]);

test('each screen has its own tune, and leaving career mode stops it', {timeout: 60000}, async () => {
  const p = await career({ct_career: {on: true, P: P(4), let: 4, seen: 4, got: [0, 1, 2, 3]}});
  assert.equal(p.asked.length, 0, 'not loaded before it is needed');
  await enter(p);
  await plays(p, 'intl');
  await tap(p, '[data-a=mv][data-v=uk]');
  await plays(p, 'uk');
  await tap(p, '[data-a=venue][data-v="1"]');
  await tap(p, '[data-a=play][data-v="1,0"]');
  await plays(p, 'venue1');
  await tap(p, '[data-a=leave]');
  await plays(p, 'uk'); // back to the map it was opened from
  await tap(p, '[data-a=venue][data-v="4"]');
  await tap(p, '[data-a=play][data-v="4,3"]');
  await plays(p, 'boss4');
  await tap(p, '[data-a=leave]');
  await tap(p, '[data-a=profile]');
  await plays(p, '');
  assert.deepEqual(p.errs, []);
  await p.context().close();
});

test('it stops while the app is out of sight, and comes back', {timeout: 60000}, async () => {
  const p = await career({ct_career: {on: true}});
  await enter(p);
  await plays(p, 'uk');
  const hide = on => p.evaluate(h => {
    Object.defineProperty(document, 'hidden', {configurable: true, get: () => h});
    document.dispatchEvent(new Event('visibilitychange'));
  }, on);
  await hide(true);
  await plays(p, '');
  await hide(false);
  await plays(p, 'uk');
  // the first tap makes a new sound, and the same tune starts on it
  await p.evaluate(() => {
    window.lost = AC;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...when) {
      if (this.context === AC && AC !== lost) window.again = true;
      return start.apply(this, when);
    };
  });
  await p.mouse.click(5, 5);
  await p.waitForFunction(() => window.again);
  await plays(p, 'uk');
  assert.deepEqual(p.errs, []);
  await p.context().close();
});

test('on an iPhone a tune starts on its first bars, goes on as a whole from there, and stops when the app is left', {timeout: 90000}, async () => {
  const p = await alone();
  await p.evaluate(() => {
    window.files = [];
    const make = URL.createObjectURL.bind(URL), gone = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = b => { const url = make(b); files.push({url, size: b.size}); return url; };
    URL.revokeObjectURL = url => { const f = files.find(f => f.url === url); if (f) f.gone = true; gone(url); };
    window.plays = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { plays.push({on: this, from: this.currentTime, at: performance.now()}); return play.call(this); };
    window.on = [new Audio(), new Audio()];
    window.whole = n => Music.lineup(n).seconds;
    Music.play('boss2', on);
  });
  await p.waitForFunction(() => plays.length === 1 && on[0].currentTime > 0);
  const opening = await p.evaluate(() => on[0].duration);
  assert.ok(opening < await p.evaluate(() => whole('boss2')), 'only the first bars');
  await p.waitForFunction(() => plays.length === 2 && on[1].currentTime > plays[1].from && !on[0].hasAttribute('src'), null, {timeout: 60000});
  const [gap, from, loops, length] = await p.evaluate(() => [(plays[1].at - plays[0].at) / 1000, plays[1].from, on[1].loop, Math.abs(on[1].duration - whole('boss2')) < 0.01]);
  assert.ok(Math.abs(from - opening) < 0.01, `it goes on where the first bars end: ${from}, ${opening}`);
  assert.ok(Math.abs(gap - opening) < 0.5, `as they end: ${gap}, ${opening}`);
  assert.deepEqual([loops, length], [true, true]);
  const hide = on => p.evaluate(h => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => h}); document.dispatchEvent(new Event('visibilitychange')); }, on);
  await hide(true);
  assert.deepEqual(await p.evaluate(() => [on.some(o => !o.paused || o.hasAttribute('src')), Music.playing()]), [false, ''], 'nothing left for the lock screen');
  const made = await p.evaluate(() => files.length);
  await hide(false);
  await p.waitForFunction(() => !on[1].paused && on[1].currentTime > 0);
  assert.deepEqual(await p.evaluate(() => [plays.at(-1).from, files.length]), [0, made], 'kept from before, from the start');
  await p.evaluate(() => { window.next = [new Audio(), new Audio()]; Music.play('boss2', next); });
  await p.waitForFunction(() => !next[1].paused && next[1].currentTime > 0 && on[1].paused);
  await p.evaluate(() => { Music.play('venue1', next); Music.play('boss0', next); });
  await p.waitForFunction(() => next[1].loop && next[1].src && next[1].src === files.at(-1).url);
  await p.evaluate(() => Music.play('boss1', next));
  await p.waitForFunction(() => next[1].src && Math.abs(next[1].duration - whole('boss1')) < 0.01);
  assert.equal(await p.evaluate(() => files.filter(f => !f.gone && f.size > 5e6).length), 2, 'only the last two are kept');
  await p.close();
});

test('one switch turns it all off, and it says nothing about career mode', {timeout: 60000}, async () => {
  const row = p => p.evaluate(() => { document.querySelector('[data-k=prof]').click(); setFlip(true); return !!document.querySelector('#profbody [data-v^="s_mus"]'); });
  const [none, quiet, muted] = await Promise.all([career(), career({ct_career: {on: true}, ct_set: {snd: 'off'}}), career({ct_career: {on: true}, ct_set: {mus: 'off'}})]);
  assert.equal(await row(none), true);
  assert.doesNotMatch(await none.evaluate(() => document.getElementById('profbody').textContent), /career/i, 'a secret before the invitation');
  assert.equal(await row(quiet), false, 'nothing to switch with all sounds off');
  await none.evaluate(() => setSel('s_mus', 'off'));
  assert.equal(await none.evaluate(() => JSON.parse(localStorage.getItem('ct_set')).mus), 'off');
  for (const p of [quiet, muted]) {
    await p.evaluate(() => { shOpen(); shShut(); });
    await enter(p);
    await p.waitForTimeout(500);
    assert.equal(p.asked.length, 0, 'switched off, it is not even loaded');
  }
  for (const p of [none, quiet, muted]) {
    assert.deepEqual(p.errs, []);
    await p.context().close();
  }
});

test('the shop has its own tune while it is open, and career mode still has its own after it', {timeout: 60000}, async () => {
  const p = await career({ct_career: {on: true}});
  assert.equal(p.asked.length, 0, 'not loaded before it is needed');
  await p.click('[data-k=prof]');
  await p.click('#psshop');
  await plays(p, 'shop');
  assert.ok(!p.asked.some(f => f.includes(chunk('tunes'))), 'career mode keeps its tunes until it is opened');
  await p.click('#shx');
  await plays(p, '');
  await enter(p);
  await plays(p, 'uk');
  await tap(p, '[data-a=profile]');
  await plays(p, '');
  await p.evaluate(() => shOpen());
  await plays(p, 'shop');
  await p.evaluate(() => gameGo('rl'));
  await plays(p, '');
  assert.deepEqual(p.errs, []);
  await p.context().close();
});

test('a shop closed before its tune arrives stays silent', {timeout: 60000}, async () => {
  const p = await career();
  let send;
  const held = new Promise(done => { send = done; });
  await p.route('**/background-*.js', async r => { await held; await r.continue(); });
  await p.evaluate(() => { shOpen(); shShut(); shOpen(); shShut(); });
  send();
  await p.waitForFunction(() => window.Music?.TUNES.shop);
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => Music.playing()), '');
  assert.deepEqual(p.errs, []);
  await p.context().close();
});

test('without a connection the music and shared tables stay away, and the music is asked for again on the next screen', {timeout: 60000}, async () => {
  const p = await career({ct_career: {on: true, P: P(4), let: 4, seen: 4, got: [0, 1, 2, 3]}});
  for (const f of ['music', 'friends']) await p.route(`**/${f}-*.js`, r => r.abort());
  await p.reload();
  await enter(p);
  await p.waitForTimeout(300);
  assert.deepEqual(await p.evaluate(() => [!!window.Music, frOn()]), [false, false]);
  await p.unroute('**/music-*.js');
  await tap(p, '[data-a=mv][data-v=uk]');
  await plays(p, 'uk');
  assert.deepEqual(p.errs, []);
  await p.context().close();
});
