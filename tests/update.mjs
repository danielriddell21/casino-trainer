// A new version while the app is open: the pill between hands, then the dot and the button in Settings, and the bets that stay down.
// How sw.js notices one is in offline.mjs. Run: node --test tests/update.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {start} from './app.mjs';

const app = await start();
test.after(app.stop);

/* what sw.js answers when every file of a newer version is on the phone */
const newer = a => a.ev(() => updateHeard([...updateFiles(), 'assets/index-new.js']));
const pill = a => a.p.locator('.upd').count();
const dot = a => a.p.locator('#wal .updot').count();
const chip = (a, text) => a.p.getByText(text, {exact: true}).locator('visible=true').first().click();
const bets = a => a.ev(() => ({bj: G.bet, side: SIDE, rl: RB, pot: WALLET}));
const loaded = a => a.until(() => typeof G === 'object' && document.readyState === 'complete' && !window.old);
const OFF = {ct_set: {level: 'score', snd: 'off', anim: 'off', explain: 'off', bots: ['', '', '', '']}};
/* the check page asks our own servers too: none of these tests should reach them. What the table server says is in friends-joining.mjs */
const alone = async a => { await a.p.route('**/*.workers.dev/**', r => r.abort()); await a.until(() => window.Friends); await a.ev(() => { Friends.report = async () => 'server answers'; }); };
const SIZES = [[393, 737], [852, 393], [667, 375], [1280, 800], [820, 1180]];

test.describe('a new version', {concurrency: 2}, () => {
  test('nothing shows for the version that is running, or for an answer that names no files', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { for (const files of [[...updateFiles()], null, []]) updateHeard(files); });
    assert.deepEqual([await pill(a), await dot(a), await a.ev(() => update.ready)], [0, 0, false]);
    await a.done();
  });

  test('the pill fits, and covers no bet and no button, in both games', async () => {
    for (const size of SIZES) {
      const a = await app.open(OFF, {size});
      await newer(a);
      for (const g of ['bj', 'rl']) {
        await a.ev(g => { NAV.g = g; NAV.v = 'play'; show(); }, g);
        const over = await a.ev(() => {
          const r = document.querySelector('.upd').getBoundingClientRect(), hits = e => { const b = e.getBoundingClientRect(); return b.width && b.left < r.right - 1 && b.right > r.left + 1 && b.top < r.bottom - 1 && b.bottom > r.top + 1; };
          return [r.left >= 0 && r.right <= innerWidth && r.top >= 0, [...document.querySelectorAll('.wrap button,.wrap [data-k],.nav button')].filter(hits).map(e => e.id || e.dataset.k)];
        });
        assert.deepEqual(over, [true, []], `${size} ${g}`);
      }
      await a.done();
    }
  });

  test('the pill waits for the hand to end, and gives way to the dot once a hand is played under it', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { globalThis.newShoe = () => { globalThis.SHOE = hDeck('5♣'.repeat(60)).concat(hDeck('T♠T♦6♥2♣').reverse()); globalThis.CUT = 5; globalThis.SHOEDK = RULES.decks; }; }); // 16 against a ten, so the hand can't end by itself
    await a.ev(() => { G.bet = 10; render(); void round(); });
    await a.until(() => G.phase === 'act');
    await newer(a);
    assert.deepEqual([await pill(a), await dot(a)], [0, 1], 'not during a hand');
    await a.ev(() => { G.phase = 'done'; render(); });
    await a.p.locator('.upd').waitFor();
    assert.equal(await (await a.p.locator('.upd').textContent()).trim(), 'New version ready. Tap to update');
    assert.equal(await dot(a), 0, 'one at a time');
    await a.ev(() => { NAV.v = 'prac'; show(); });
    await a.p.locator('.upd').waitFor({state: 'detached'});
    await a.ev(() => { NAV.v = 'play'; show(); });
    await a.p.locator('.upd').waitFor();
    await a.ev(() => { fire('dealing'); });
    assert.deepEqual([await pill(a), await dot(a)], [0, 1]);
    await a.p.waitForTimeout(900);
    assert.equal(await pill(a), 0, 'it does not come back');
    assert.match(await a.p.locator('#wal').getAttribute('aria-label'), /new version ready/);
    await a.done();
  });

  test('a tap on the pill loads the new version, with every bet still down in both games', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { NAV.g = 'rl'; NAV.v = 'play'; globalThis.RCHIP = 10; show(); });
    await chip(a, 'RED');
    await a.ev(() => { NAV.g = 'bj'; show(); });
    await chip(a, 'Bet');
    await chip(a, 'Pairs');
    const was = await bets(a);
    assert.ok(was.bj && was.side.pp && Object.keys(was.rl).length, JSON.stringify(was));
    await newer(a);
    await a.ev(() => { window.old = 1; });
    await a.p.locator('.upd').click();
    await loaded(a);
    await a.p.waitForTimeout(900);
    assert.deepEqual(await bets(a), was);
    assert.equal(await a.ev(() => $('xmod').hidden), true, 'and no popup asks anything');
    await a.tap('bundo');
    assert.equal(await a.ev(() => SIDE.pp), 0, 'Undo still knows the last chip');
    await a.p.reload();
    await loaded(a);
    assert.deepEqual((await bets(a)).rl, {}, 'only that one time');
    await a.done();
  });

  test('Settings has the button too, upright and sideways, and a hand under way carries on', async () => {
    for (const size of SIZES.slice(0, 3)) {
      const a = await app.open(OFF, {size});
      await newer(a);
      await a.ev(() => { G.bet = 10; render(); void round(); });
      await a.until(() => G.phase === 'act' || G.phase === 'done');
      const hand = await a.ev(() => [G.phase, hCards(you().hands[0].cards)]);
      await a.ev(() => { $('wal').click(); });
      await a.p.locator('.gear .updot').waitFor();
      await a.ev(() => { setFlip(true); renderSet(); });
      assert.equal(await a.p.locator('#cbsig').count(), 0);
      await a.ev(() => { window.old = 1; });
      await a.p.locator('#cbupd').click();
      await loaded(a);
      if (hand[0] === 'act') {
        await a.until(() => G.phase === 'act');
        assert.equal(await a.ev(() => hCards(you().hands[0].cards)), hand[1]);
      }
      await a.done();
    }
  });

  test('after a finished hand the bet that rides comes back, and a full or blocked phone changes nothing', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { G.phase = 'done'; G.bet = 20; betsKeep(); G.bet = 0; betsBack(false); });
    assert.deepEqual(await a.ev(() => [G.phase, G.bet]), ['bet', 20]);
    await a.ev(() => { betsKeep(); G.bet = 0; betsBack(true); });
    assert.equal(await a.ev(() => G.bet), 0, 'a saved hand keeps its own bets');
    await a.ev(() => { sessionStorage.setItem('ct_bets', '{'); betsBack(false); Storage.prototype.setItem = () => { throw new Error('full'); }; betsBack(false); });
    await a.done();
  });

  test('at a table with friends the pill stays away, and the bets are left to the server', async () => {
    const a = await app.open(OFF);
    await a.ev(() => { app.Friends = {on: true}; G.bet = 20; betsKeep(); });
    await newer(a);
    assert.deepEqual([await pill(a), await dot(a), await a.ev(() => sessionStorage.getItem('ct_bets'))], [0, 1, null]);
    await a.done();
  });

  test('it asks soon after opening, again until it gets an answer, and then rests', async () => {
    const a = await app.open(OFF, {before: () => {
      window.sent = 0;
      Object.defineProperty(navigator.serviceWorker, 'ready', {value: Promise.resolve()});
      const real = window.fetch;
      window.fetch = (url, how) => { if (url !== 'newest.json') return real(url, how); window.sent++; return window.answer ? Promise.resolve(Response.json(window.answer)) : Promise.reject(new Error('no connection')); };
    }});
    await a.until(() => window.sent === 1);
    // how many times it asks, this long (seconds) after the last time it asked and was answered
    const asks = (asked, answered, how) => a.ev(async ([asked, answered, how]) => {
      window.sent = 0;
      globalThis.updateAsked = Date.now() - asked * 1000;
      globalThis.updateAnswered = Date.now() - answered * 1000;
      if (how) document.dispatchEvent(new Event(how));
      else updateAsk(ASK_REST);
      await new Promise(ok => { setTimeout(ok, 20); });
      return window.sent;
    }, [asked, answered, how]);
    assert.equal(await asks(5, 9999), 0, 'the answer may still come');
    assert.equal(await asks(30, 9999), 1, 'no answer: it asks again');
    assert.equal(await asks(100, 99), 0, 'answered: it rests');
    for (const back of ['visibilitychange', 'pointerdown']) {
      assert.equal(await asks(100, 99, back), 1, `but not when the player comes back: ${back}`);
      assert.equal(await asks(30, 29, back), 0, 'unless that was a moment ago');
    }
    assert.equal(await asks(130, 129), 1);
    await a.ev(() => { Object.defineProperty(document, 'hidden', {value: true}); });
    assert.equal(await asks(100, 99, 'visibilitychange'), 0, 'not on the way out');
    assert.equal(await asks(130, 129), 1, 'a phone that still says the app is hidden');
    await a.ev(() => { window.answer = {files: [...updateFiles()]}; });
    await asks(130, 129);
    assert.deepEqual(await a.ev(() => [Date.now() - updateAnswered < 5000, update.ready]), [true, false], 'the same version is an answer too');
    await a.ev(() => { window.answer.files.push('assets/index-new.js'); });
    await asks(130, 129);
    assert.equal(await a.ev(() => update.ready), true);
    await a.done();
  });

  test('five taps on Settings show what the app knows of its updates, and turning the card over puts the list back', async () => {
    const a = await app.open(OFF, {context: {permissions: ['clipboard-read', 'clipboard-write']}});
    const says = () => a.p.locator('.probe pre').innerText();
    await alone(a);
    await a.ev(() => { $('wal').click(); setFlip(true); });
    const title = a.p.locator('#cbhead b');
    for (let i = 0; i < 4; i++) await title.click();
    assert.equal(await a.p.locator('.probe').count(), 0);
    await a.p.waitForTimeout(700);
    await title.click();
    assert.equal(await a.p.locator('.probe').count(), 0, 'a slow fifth starts over');
    for (let i = 0; i < 4; i++) await title.click();
    await a.until(() => /Page on the site: status 200/.test(document.querySelector('.probe pre')?.textContent));
    for (const line of [/^v[\d.]+ build \d+, now /, /New version noticed: false, pill: not noticed/, /Newest, from the worker: status 404/, /Page kept on the phone: none/, /in charge: none/, /Sound: sound setting /, /--- opened v[\d.]+ build \d+, navigate/]) assert.match(await says(), line);
    assert.equal(await a.ev(() => { const b = $('profbody'); return b.scrollWidth <= b.clientWidth; }), true, 'nothing sticks out');
    for (const name of ['A', 'B', 'C']) await a.p.locator('.probe').getByText(name, {exact: true}).click();
    await a.until(() => ['A', 'B', 'C'].every(n => noted.some(l => l.endsWith('beep ' + n))));
    await a.p.getByText('Check again', {exact: true}).click();
    await a.until(() => /beep C/.test(probe.report));
    await a.p.getByText('Copy', {exact: true}).click();
    await a.p.getByText('Copied', {exact: true}).waitFor();
    assert.equal(await a.ev(() => navigator.clipboard.readText()), await a.ev(() => probe.report));
    await a.ev(() => { update.ready = true; updateIgnored = true; window.fetch = () => Promise.reject(new Error('no connection')); window.dispatchEvent(new Event('pagehide')); });
    await a.p.getByText('Check again', {exact: true}).click();
    await a.until(() => /Page on the site: failed: Error: no connection/.test(probe.report));
    assert.match(await says(), /pill: a hand was played under it/);
    assert.match(await says(), /pagehide/);
    await a.p.getByText('Close', {exact: true}).click();
    await a.p.locator('.nset .grp').first().waitFor();
    await a.ev(() => { probe.on = true; setFlip(false); });
    assert.equal(await a.ev(() => probe.on), false);
    await a.p.reload();
    await loaded(a);
    assert.ok(await a.ev(() => noted.filter(l => l.includes('--- opened')).length >= 2), 'the last opening is still there');
    await a.done();
  });

  test('the check page tells which phone it is, and how its storage, speed, reminders and table server are', async () => {
    for (const size of [[393, 737], [852, 393]]) {
      const a = await app.open(OFF, {size});
      const says = () => a.ev(() => probe.report);
      await alone(a);
      await a.ev(() => { $('wal').click(); setFlip(true); probe.on = true; return probeRun(); });
      for (const line of [
        /Phone: not an iPhone, opened from a browser tab, online: true/, /at \d.*, app \d+x\d+, edges 0 0 0 0/, /Animations off, Reduce Motion: false, text normal/,
        /This opening: ready in \d+ ms/, /Snow: not running/, /Storage: [\d.]+ MB used of \d+, your save [\d.]+ KB, safe from being cleared: (yes|no), takes a save: yes/,
        /Drawing now: \d+ frames a second/, /Reminders: can have them: false, allowed: \w+, signed up: false, told the server this visit: false, server failed: /, /Friends tables: server answers/, /Went wrong: nothing noted/,
      ]) assert.match(await says(), line);
      assert.equal(await a.ev(() => { const b = $('profbody'); return b.scrollWidth <= b.clientWidth; }), true, 'nothing sticks out');
      await a.done();
    }
  });

  test('the check page names the iPhone, even once Safari stops saying which iOS it has', async () => {
    const a = await app.open(OFF);
    const named = (os, safari, anchors) => a.ev(([os, safari, anchors]) => {
      Object.defineProperty(navigator, 'userAgent', {configurable: true, value: `Mozilla/5.0 (iPhone; CPU iPhone OS ${os} like Mac OS X) AppleWebKit/605.1.15 ${safari} Mobile/15E148`});
      CSS.supports = () => anchors;
      return phoneSystem();
    }, [os, safari, anchors]);
    assert.equal(await named('17_4', '', false), 'iOS 17.4');
    assert.equal(await named('18_6', 'Version/18.6', false), 'iOS 18.6');
    assert.equal(await named('18_6', 'Version/26.1', true), 'iOS 26.1');
    assert.equal(await named('18_6', '', true), 'iOS 26 or later');
    await a.done();
  });

  test('what goes wrong is kept with its time, without what a player typed, and counts itself when it comes again', async () => {
    const a = await app.open(OFF);
    await a.ev(() => {
      window.dispatchEvent(new ErrorEvent('error', {error: new TypeError('no such thing')}));
      for (let i = 0; i < 3; i++) window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', {promise: Promise.resolve(), reason: new SyntaxError('Unexpected identifier "Dana" at /t/K7PQM')}));
      const file = document.createElement('img');
      file.src = 'data:image/png,no';
      document.body.append(file);
    });
    await a.until(() => wrongs.length === 3);
    const texts = await a.ev(() => wrongs.map(w => w.text));
    assert.match(texts[0], /^TypeError: no such thing/);
    assert.match(texts[1], /^SyntaxError: Unexpected identifier "…" at \/t\/…/);
    assert.match(texts[2], /^not loaded: data:image/);
    await alone(a);
    await a.ev(() => { Friends = null; return probeRun(); });
    assert.match(await a.ev(() => probe.report), /Friends tables: not loaded/);
    assert.match(await a.ev(() => probe.report), /Went wrong, newest first:\n\w{3} \d\d \d{4} [\d:]+ not loaded.*\n.*\(3 times\)\n.*no such thing/);
    assert.equal(await a.ev(() => wrongBefore().length), 3, 'still there at the next opening');
    assert.equal(await a.ev(() => { for (let i = 0; i < 20; i++) wentWrong(`n${i}`); return `${wrongs.length} ${wrongs.at(-1).text}`; }), '10 n19');
    await assert.rejects(a.ev(() => fetched('friends', () => Promise.reject(new Error('cut off')))));
    assert.match(await a.ev(() => wrongs.at(-1).text), /^friends not loaded: Error: cut off/);
    await a.ev(() => localStorage.setItem('casino_wrong', '{}'));
    assert.deepEqual(await a.ev(() => wrongBefore()), []);
    assert.match(await a.ev(() => { Storage.prototype.setItem = Storage.prototype.getItem = () => { throw new Error('blocked'); }; wentWrong('last'); return `${wrongs.at(-1).text} ${wrongBefore().length} ${phoneSaves()}`; }), /^last 0 no, Error$/);
    await a.done();
  });

  test('the snow line counts slow frames, but not the time the app was away', async () => {
    const a = await app.open(OFF);
    assert.equal(await a.ev(() => { for (const ms of [20, 20, 100, 5000]) frame(ms, 1.5); return phoneSnow(); }), 'Snow: 21 frames a second over 0 s, 1 of 3 slow, longest 100 ms, sharpness 1.5');
    await a.done();
  });

  test('the notes stop at 100 lines, and a full or blocked phone changes nothing', async () => {
    const a = await app.open(OFF);
    assert.equal(await a.ev(() => { for (let i = 0; i < 150; i++) note(`n${i}`); return `${noted.length} ${noted.at(-1).slice(9)}`; }), '100 n149');
    assert.deepEqual(await a.ev(() => { Storage.prototype.setItem = Storage.prototype.getItem = () => { throw new Error('blocked'); }; note('last'); return [noted.at(-1).slice(9), notedBefore()]; }), ['last', []]);
    await a.done();
  });
});
