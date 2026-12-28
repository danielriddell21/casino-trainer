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
/* the debug screen asks our own servers too: none of these tests should reach them. What the table server says is in friends-joining.mjs */
const alone = async a => { await a.p.route('**/*.workers.dev/**', r => r.abort()); await a.until(() => window.Friends); await a.ev(() => { Friends.report = async () => [['Server', 'answers']]; }); };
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

  const row = (a, name) => a.p.locator('.prow').filter({has: a.p.getByText(name, {exact: true})});
  const press = (a, name) => row(a, name).locator('button').first().click();

  test('five taps on Settings open the debug screen, and turning the card over puts the list back', async () => {
    const a = await app.open(OFF, {context: {permissions: ['clipboard-read', 'clipboard-write']}});
    await alone(a);
    await a.ev(() => { $('wal').click(); setFlip(true); });
    const title = a.p.locator('#cbhead b');
    for (let i = 0; i < 4; i++) await title.click();
    assert.equal(await a.p.locator('.plist').count(), 0);
    await a.p.waitForTimeout(700);
    await title.click();
    assert.equal(await a.p.locator('.plist').count(), 0, 'a slow fifth starts over');
    for (let i = 0; i < 4; i++) await title.click();
    assert.equal(await a.text('.phead b'), 'Checking…');
    await a.until(() => probe.at);
    assert.equal(await title.innerText(), 'Debug');
    await title.click();
    assert.match(await a.text('.phead'), /^\d problems?\s+Checked at [\d:]{8}, build \d+$/);
    for (const gone of ['#cbtabs', '#cbsig']) assert.equal(await a.p.locator(gone).isVisible(), false);
    // no service worker in this test
    assert.match(await row(a, 'Updates').innerText(), /The updater isn’t running/);
    assert.equal(await a.p.locator('.pmore').count(), 0);
    await press(a, 'Updates');
    for (const line of [/Newest, from the updater\s*status 404/, /Page kept on the phone\s*none/, /Page on the site\s*status 200/, /Update message\s*not noticed/]) assert.match(await a.text('.pmore'), line);
    await press(a, 'Sound');
    assert.equal(await a.p.locator('.pmore').count(), 1, 'one at a time');
    for (const beep of ['A. As the app plays', 'B. A moment later', 'C. New Web Audio', 'D. Streamed']) await a.p.getByText(beep, {exact: true}).click();
    await a.until(() => ['A', 'B', 'C', 'D'].every(n => noted.some(l => l.endsWith('beep ' + n))));
    await a.p.getByText('Check again', {exact: true}).click();
    await a.until(() => !probe.busy && /beep C/.test(probeText()));
    await press(a, 'Log');
    assert.match(await a.text('.pmore'), /beep C[^]*--- opened v[\d.]+ build \d+, navigate/);
    await press(a, 'Log');
    assert.equal(await a.p.locator('.pmore').count(), 0);
    await a.p.getByText('Copy report', {exact: true}).click();
    await a.p.getByText('Copied', {exact: true}).waitFor();
    assert.equal(await a.ev(() => navigator.clipboard.readText()), await a.ev(() => probeText()));
    await a.ev(() => { update.ready = true; updateIgnored = true; window.fetch = () => Promise.reject(new Error('no connection')); window.dispatchEvent(new Event('pagehide')); });
    assert.equal(await a.p.locator('#cbupd').count(), 0);
    await a.p.getByText('Check again', {exact: true}).click();
    await a.until(() => /Page on the site: failed: Error: no connection/.test(probeText()));
    assert.match(await a.ev(() => probeText()), /Update message: a hand was played under it[^]*pagehide/);
    await a.p.getByText('Close', {exact: true}).click();
    await a.p.locator('.nset .grp').first().waitFor();
    assert.equal(await a.p.locator('#cbtabs').isVisible(), true);
    await a.ev(() => { probe.on = true; setFlip(false); });
    assert.equal(await a.ev(() => probe.on), false);
    await a.p.reload();
    await loaded(a);
    assert.ok(await a.ev(() => noted.filter(l => l.includes('--- opened')).length >= 2), 'the last opening is still there');
    await a.done();
  });

  test('the debug screen tells how each area is, and fits upright and sideways', async () => {
    for (const size of [[393, 737], [852, 393], [320, 568]]) {
      const a = await app.open(OFF, {size});
      await alone(a);
      await a.ev(() => { $('wal').click(); setFlip(true); probe.on = true; return probeRun(); });
      const says = await a.ev(() => probeText());
      for (const line of [
        /Phone: not an iPhone, browser tab\n/, /Online: yes/, /App: \d+ x \d+\n {2}Edges: 0 0 0 0\n {2}Animations: off\n {2}Reduce Motion: no\n {2}Text: normal/,
        /This opening: \d+ ms/, /Snow: not running/, /Used: [\d.]+ MB\n {2}Room: \d+ MB\n {2}Your save: [\d.]+ KB\n {2}Safe from clearing: (yes|no)\n {2}Takes a save: yes/,
        /Drawing now: \d+ frames a second/, /Reminders: Not available here\n {2}Can have them: no/, /Friends tables: Server answers/, /Went wrong: Nothing noted/,
      ]) assert.match(says, line);
      for (const name of ['Phone', 'Updates', 'Storage']) {
        await press(a, name);
        const out = await a.ev(() => {
          const card = $('psheet').getBoundingClientRect(), list = document.querySelector('.plist'), inside = e => { const r = e.getBoundingClientRect(); return r.left >= card.left && r.right <= card.right && r.bottom <= innerHeight; };
          return [list.scrollWidth <= list.clientWidth, list.clientHeight > 150, ...[...document.querySelectorAll('#pfoot button, #cbhead button, .phead')].map(inside)];
        });
        assert.ok(out.every(Boolean), `${size} ${name} ${out}`);
      }
      await a.done();
    }
  });

  test('the debug screen judges what each area says, and puts problems first', async () => {
    const a = await app.open(OFF);
    const judged = (name, said) => a.ev(([name, said]) => AREAS.find(x => x.name === name).judge(said).join('|'), [name, said]);
    const up = {'Updater in charge': 'activated', 'Newest, from the updater': '61 files, 0 new (3 ms)', 'New version noticed': 'no', 'Page on the site': 'status 200, x, 61 files, 0 new (9 ms)'};
    const push = {'Can have them': 'yes', Allowed: 'granted', 'Signed up': 'yes', Server: 'status 200'};
    const keeps = {Used: '3.1 MB', 'Safe from clearing': 'yes', 'Takes a save': 'yes'};
    const fast = {'This opening': '812 ms', 'Drawing now': '60 frames a second'};
    for (const [name, said, verdict] of [
      ['Updates', up, 'ok|On the newest version'],
      ['Updates', {...up, 'Newest, from the updater': 'status 404 (3 ms)'}, 'bad|The updater doesn’t answer'],
      ['Updates', {...up, 'New version noticed': 'yes'}, 'ok|A new version is ready'],
      ['Updates', {...up, 'Page on the site': 'failed: no'}, 'bad|The site doesn’t answer'],
      ['Updates', {...up, 'Page on the site': 'status 200, x, 61 files, 10 new (9 ms)'}, '|A newer version is on the site'],
      ['Reminders', push, 'ok|Allowed and signed up'],
      ['Reminders', {...push, 'Signed up': 'no'}, 'bad|Allowed, but not signed up'],
      ['Reminders', {...push, Server: 'failed: no'}, 'bad|The server doesn’t answer'],
      ['Reminders', {...push, Allowed: 'denied'}, '|Not allowed on this phone'],
      ['Reminders', {...push, Allowed: 'default'}, '|Never turned on'],
      ['Sound', {Setting: 'on', 'Refused by the phone': 'no'}, 'ok|Ready to play'],
      ['Sound', {Setting: 'on', 'Refused by the phone': 'yes'}, 'bad|The phone refused to play'],
      ['Sound', {Setting: 'off'}, '|Turned off in Settings'],
      ['Storage', keeps, 'ok|3.1 MB, safe from clearing'],
      ['Storage', {...keeps, 'Safe from clearing': 'no'}, '|3.1 MB, the phone may clear it'],
      ['Storage', {...keeps, 'Takes a save': 'no, QuotaExceededError'}, 'bad|Can’t keep your save'],
      ['Speed', fast, 'ok|Opened in 0.8 s, 60 frames a second'],
      ['Speed', {...fast, 'This opening': '4210 ms'}, 'bad|Opened in 4.2 s, 60 frames a second'],
      ['Speed', {...fast, 'Drawing now': '9 frames a second'}, 'bad|Opened in 0.8 s, 9 frames a second'],
      ['Friends tables', {Server: 'silent'}, 'bad|The server doesn’t answer'],
      ['Phone', {Online: 'no'}, 'bad|No connection'],
    ]) assert.equal(await judged(name, said), verdict);
    assert.deepEqual(await a.ev(async () => { const cut = await areaNow({name: 'Cut', ask: () => Promise.reject(new Error('cut off'))}); return [cut.state, cut.line, cut.facts[0][1]]; }), ['bad', 'Couldn’t be checked', 'failed: Error: cut off']);
    const wrong = back => a.ev(back => { wrongs.length = 0; wrongs.push({at: Date.now() - back, text: 'x', times: 1}); return areaWrongsJudge().join('|'); }, back);
    assert.match(await wrong(0), /^bad\|1 error, last at \d\d:\d\d$/);
    assert.match(await wrong(3 * 864e5), /^\|1 error, last on \w{3} \d\d at \d\d:\d\d$/, 'an old one is no problem of today');
    const verdict = states => a.ev(s => { probe.areas = s.map((state, i) => ({name: `${i}`, state, line: '', facts: []})); return probeVerdict(); }, states);
    assert.deepEqual([await verdict(['ok', '']), await verdict(['bad', 'ok']), await verdict(['bad', 'bad'])], ['No problems', '1 problem', '2 problems']);
    await alone(a);
    const states = await a.ev(async () => (await areasNow()).map(x => x.state === 'bad'));
    assert.deepEqual(states, states.toSorted((x, y) => y - x));
    assert.equal(states[0], true);
    await a.done();
  });

  test('the debug screen names the iPhone, even once Safari stops saying which iOS it has', async () => {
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
    assert.match(await a.ev(() => probeText()), /Server: not asked: the file isn’t loaded/);
    assert.match(await a.ev(() => probeText()), /Went wrong: PROBLEM: 3 errors, last at .*\n {2}\w{3} \d\d \d{4} [\d:]+: not loaded.*\n.*\(3 times\)\n.*no such thing/);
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
    assert.deepEqual(await a.ev(() => { for (const ms of [20, 20, 100, 5000]) frame(ms, 1.5); return phoneSnow().map(f => f[1]); }), ['21 frames a second over 0 s', '1 of 3, longest 100 ms', '1.5']);
    await a.done();
  });

  test('the notes stop at 100 lines, and a full or blocked phone changes nothing', async () => {
    const a = await app.open(OFF);
    assert.equal(await a.ev(() => { for (let i = 0; i < 150; i++) note(`n${i}`); return `${noted.length} ${noted.at(-1).slice(9)}`; }), '100 n149');
    assert.deepEqual(await a.ev(() => { Storage.prototype.setItem = Storage.prototype.getItem = () => { throw new Error('blocked'); }; note('last'); return [noted.at(-1).slice(9), notedBefore()]; }), ['last', []]);
    await a.done();
  });
});
