// What a player does around the games: the keyboard, unit cards, coins on the table, sounds and celebrations, moving progress and starting again.
// Run: node --test tests/player.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {day, start, STORE} from './app.mjs';

const app = await start();
test.after(app.stop);

const page = (a, g, v) => a.ev(([g, v]) => { NAV.g = g; NAV.v = v; show(); }, [g, v]);

test.describe('player', {concurrency: 2}, () => {
  test('blackjack plays from the keyboard', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'off', anim: 'off', explain: 'off', bots: ['', '', '', '']}}), key = k => a.p.keyboard.press(k);
    await a.ev(() => { G.bet = 10; render(); window.said = []; const u = userDecide; globalThis.userDecide = (h, ...r) => u(h, ...r).then(m => { said.push(m); return m; }); globalThis.draw = () => ({r: '5', s: '♠'}); });
    await key('Enter');
    await a.until(() => document.querySelector('#s_bp [data-k=in][data-v=S]:not(:disabled)'));
    await key('h');
    await a.until(() => said.length === 1 && document.querySelector('#s_bp [data-k=in][data-v=S]:not(:disabled)'));
    await key('Control+s');
    assert.deepEqual(await a.ev(() => said), ['H'], 'shortcuts of the browser are left alone');
    await key('s');
    await a.until(() => G.phase === 'done' && said.length === 2);
    assert.deepEqual(await a.ev(() => said), ['H', 'S']);
    await a.done();
  });

  test('practice and roulette from the keyboard', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'off', anim: 'off'}}), key = k => a.p.keyboard.press(k);
    await a.ev(() => { NAV.g = 'bj'; NAV.v = 'prac'; show(); begin('bj', 'all'); });
    await a.p.locator('#s_bd [data-k=dr][data-v=S]:visible').waitFor();
    await key('s');
    assert.equal(await a.ev(() => DR.locked), true);
    await a.p.locator('#drnx:visible').waitFor();
    await key('Enter');
    await a.until(() => !DR.locked);

    await a.ev(() => { NAV.g = 'rl'; show(); begin('rl', 'mix'); });
    await a.until(() => { newQ(); return Q && !Q.kp && document.querySelector('#qopts [data-k=qa]'); });
    await key('1');
    assert.equal(await a.ev(() => Q.done), true);
    await a.p.locator('#qnx:visible').waitFor();
    await key(' ');
    await a.until(() => !Q.done);
    await a.ev(() => { begin('rl', 'croup'); });
    await a.until(() => { newQ(); return Q?.kp && document.querySelector('[data-k=qkey]'); });
    for (const k of ['1', '2', 'Backspace', '7']) await key(k);
    assert.equal(await a.ev(() => QKEY), '17');
    await key('Enter');
    assert.equal(await a.ev(() => Q.done), true);

    await a.ev(() => { runStop(); NAV.v = 'play'; show(); globalThis.RB = {red: 10}; globalThis.RSTK = [['red', 10]]; renderR(); });
    const before = await a.ev(() => GS.spins ?? HS.length);
    await key('Enter');
    await a.until(n => (GS.spins ?? HS.length) > n, before);
    await a.done();
  });

  test('Escape closes what is on top, one thing at a time', async () => {
    const a = await app.open(), key = k => a.p.keyboard.press(k);
    await a.ev(() => unitCard('bj', 0));
    await key('Enter');
    assert.equal(await a.ev(() => $('xmod').hidden && !!UNIT), true, 'Enter presses the main button');
    await a.ev(() => { runClear(); NAV.v = 'play'; show(); lockPick(); });
    await key('Escape');
    assert.equal(await a.ev(() => $('xmod').hidden), true);
    await a.ev(() => shOpen());
    await key('Escape');
    assert.equal(await a.ev(() => $('shop').hidden), true);
    await a.ev(() => { $('hround').hidden = false; });
    await key('Escape');
    assert.equal(await a.ev(() => $('hround').hidden), true);
    await a.ev(() => { SET.anim = 'off'; PSC.open(); setFlip(true); });
    assert.equal(await a.ev(() => PBACK), true);
    await key('Escape');
    assert.equal(await a.ev(() => PBACK), false, 'Settings turns back to the player card first');
    await key('Escape');
    await a.until(() => PSC.y >= 1);
    await a.done();
  });

  test('a popup takes the focus, keeps it, and gives it back', async () => {
    const a = await app.open(), key = k => a.p.keyboard.press(k);
    const on = () => a.ev(() => { const e = document.activeElement; return e.dataset.k || e.getAttribute('role') || e.tagName; });
    const name = () => a.ev(() => document.getElementById(document.querySelector('#xmod [role=dialog]').getAttribute('aria-labelledby')).textContent);
    await a.ev(() => { $('g_rl').focus(); lockPick(); });
    assert.deepEqual([await on(), await name()], ['dialog', await a.text('#xmod .xh')]);
    const stops = await a.ev(() => [...document.querySelectorAll('#xmod button')].map(b => b.dataset.k)), round = [];
    for (let i = 0; i <= stops.length; i++) { await key('Tab'); round.push(await on()); }
    assert.deepEqual(round, [...stops, stops[0]], 'Tab goes round inside it');
    await key('Shift+Tab'); assert.equal(await on(), stops.at(-1));
    await key('Escape');
    assert.equal(await a.ev(() => document.activeElement.id), 'g_rl', 'back where it was');

    await a.ev(() => { document.activeElement.blur(); DAY.wu = 0; warmAsk(true); });
    await key('Tab'); assert.equal(await on(), 'xclose');
    await key('Enter');
    assert.deepEqual(await a.ev(() => [$('xmod').hidden, !!WARM]), [true, false], 'Enter presses the button that has the focus, not the gold one');
    await a.done();
  });

  test('results, toasts and bonuses are said to a screen reader', async () => {
    const a = await app.open(), said = () => a.ev(() => [...document.querySelectorAll('[role=status]')].map(e => e.textContent).join(' '));
    await a.ev(() => { SET.anim = 'off'; G.coach = {hd: 'Result', html: 'Dealer 20. This hand: <b class="b">−£10</b>.'}; renderCoach(); });
    assert.match(await said(), /Result\. Dealer 20\. This hand: +−£10/);
    await a.ev(() => { rShow('The ball landed on <b>17</b>', '', 'Spin'); toast('Coins doubled'); panShow($('tbl'), 'Dealer', 'Tip the dealer 50p?', []); });
    assert.match(await said(), /Spin\. The ball landed on +17.*Dealer\. Tip the dealer 50p\?/);
    assert.match(await said(), /Coins doubled/);
    assert.equal(await a.ev(() => document.documentElement.scrollHeight > innerHeight), false, 'nothing makes the page taller');
    await a.done();
  });

  test('every unit of the path has a card with its rules', async () => {
    for (const peek of [false, true]) {
      const a = await app.open();
      const cards = await a.ev(peek => {
        RULES.peek = peek; rulesChanged();
        return ['bj', 'rl'].flatMap(g => pathOf(g).U.map((u, i) => {
          unitCard(g, i);
          if (u.k) u.k().forEach(k => { if (!/^[HSP]\d+(\|\d+)?$/.test(k)) throw new Error(k); });
          return [u.n, $('xmod').innerText];
        }));
      }, peek);
      for (const [n, t] of cards) { assert.ok(t.includes(n)); assert.doesNotMatch(t, /undefined|NaN/); }
      const say = n => cards.find(c => c[0] === n)[1];
      assert.match(say('Low totals & doubles'), /11: .*double/i);
      assert.match(say('Pairs'), /A,A/);
      assert.match(say('No-peek exceptions'), peek ? /This table peeks/ : /No hole card/);
      await a.done();
    }
  });

  test('passing the last unit finishes the path', async () => {
    const a = await app.open();
    const t = await a.ev(() => {
      const P = pathOf('bj').P, U = pathOf('bj').U;
      P.done = U.map((u, i) => i).slice(0, -1); P.u = U.length - 1;
      NAV.g = 'bj'; NAV.v = 'prac'; show();
      globalThis.UNIT = {g: 'bj', u: U.length - 1, n: 10, c: 10, i: 10, p: []};
      unitEnd();
      return $('xmod').innerText;
    });
    assert.match(t, /Path complete/);
    await a.done();
  });

  test('coins left on the table are taken one by one', async () => {
    const coin = (id, v) => ({id, a: v, x: 40, y: 40, ts: Date.now()});
    const a = await app.open({ct_coins: [coin('one', 1), coin('two', .5)]});
    await page(a, 'bj', 'prac');
    await a.ev(() => { begin('bj', 'all'); });
    await a.p.locator('[data-k=coin]').first().waitFor({state: 'attached'});
    await a.ev(() => { const b = document.querySelector('[data-k=coin][data-v=one]'); b.click(); takeCoin('one', b); });
    assert.deepEqual([await a.ev(() => WALLET), (await a.saved('ct_coins')).length], [501, 1], 'a coin is only paid once');
    await a.p.waitForTimeout(200);
    await a.done();
  });

  test('every sound plays, and none when they are off', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'on'}});
    await a.ev(() => clipsReady());
    const cards = await a.ev(() => {
      const start = AudioBufferSourceNode.prototype.start, long = [];
      AudioBufferSourceNode.prototype.start = function (...at) { long.push(this.buffer.duration - at[1]); return start.apply(this, at); };
      const takes = kind => Array.from({length: 40}, () => takeOf(kind));
      clipNames.forEach(n => sfx(n)); sfx('deal'); sfx('turn');
      AudioBufferSourceNode.prototype.start = start;
      return {long, all: clipNames.length, deal: takes('deal'), turn: takes('turn'), chip: takeOf('chip')};
    });
    assert.ok(cards.long.length === cards.all + 2 && cards.long.every(d => d > 0.05 && d < 0.6), 'each recording of a card plays: ' + cards.long);
    for (const [kind, takes] of [['deal', 4], ['turn', 3]]) {
      assert.equal(new Set(cards[kind]).size, takes, kind); assert.ok(cards[kind].every((t, i) => t !== cards[kind][i - 1]), kind + ': never the same twice in a row');
    }
    assert.equal(cards.chip, 'chip');
    const names = await a.ev(() => {
      const names = [...String(sfxDraw).matchAll(/case\s*['"](\w+)['"]/g)].map(m => m[1]), plain = AudioContext.prototype.createGain;
      window.notes = 0;
      AudioContext.prototype.createGain = function () { globalThis.notes++; return plain.call(this); };
      return {all: names.length, silent: names.filter(n => { const was = notes; sfx(n); return notes === was; })};
    });
    assert.ok(names.all > 10, 'the sounds were found');
    assert.deepEqual(names.silent, [], 'these made no sound');
    assert.ok(await a.ev(() => { rollStart(2); const rolls = !!ROLL; rollStop(); return rolls && !ROLL; }), 'the ball rolls and stops');
    assert.equal(await a.ev(() => { SET.snd = 'off'; const was = notes; sfx('win'); return notes - was; }), 0);
    await a.done();
  });

  test('a phone that cannot read the card recordings plays every other sound', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'on'}}, {before: () => { BaseAudioContext.prototype.decodeAudioData = () => Promise.reject(new Error('no')); }});
    await a.p.click('#g_rl');
    const heard = await a.ev(async () => {
      await clipsReady();
      const start = AudioBufferSourceNode.prototype.start, played = [];
      let now;
      AudioBufferSourceNode.prototype.start = function (...at) { played.push(now); return start.apply(this, at); };
      for (now of ['deal', 'turn', 'tick']) sfx(now);
      return played;
    });
    assert.deepEqual(heard, ['tick']);
    await a.done();
  });

  test('the game switch ticks once, for a tap or a drag', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'on'}});
    await a.ev(() => { window.heard = []; const real = sfx; window.sfx = k => { heard.push(k); real(k); }; });
    const heard = () => a.ev(() => heard.splice(0).filter(k => k === 'tick').length);
    await a.p.click('#g_rl'); assert.equal(await heard(), 1, 'a tap');
    await a.p.click('#g_rl'); assert.equal(await heard(), 0, 'the game that is already open');
    const touch = await a.ctx.newCDPSession(a.p);
    const send = (type, x) => touch.send('Input.dispatchTouchEvent', {type, touchPoints: x ? [{x, y: 30}] : []});
    for (const far of [47, 90]) {
      const from = await a.ev(() => NAV.g) === 'rl' ? 170 : 50, way = from === 170 ? -1 : 1;
      await send('touchStart', from);
      for (let i = 1; i <= 10; i++) await send('touchMove', from + way * far * i / 10);
      await send('touchEnd'); await a.p.waitForTimeout(700);
      assert.equal(await a.ev(() => NAV.g), way > 0 ? 'rl' : 'bj'); assert.equal(await heard(), 1, 'a drag of ' + far);
    }
    await a.done();
  });

  test('chips click, answers, unlocks and badges chime, and the bars tick once', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'on', swipe: 'on'}});
    await a.ev(() => { window.heard = []; const real = sfx; window.sfx = (k, f) => { heard.push(k); real(k, f); }; });
    const heard = () => a.ev(() => heard.splice(0));
    await a.p.click('#mine .spot.mn'); assert.deepEqual(await heard(), ['chip'], 'a chip on blackjack');
    await a.p.click('#g_rl'); await heard();
    await a.ev(() => placeR('red')); assert.deepEqual(await heard(), ['chip'], 'a chip on roulette');
    await a.ev(() => { window.RCHIP = 5000; window.WALLET = 1; placeR('red'); }); assert.deepEqual(await heard(), [], 'a chip you cannot afford');
    await a.p.click('#v_hist'); await a.p.waitForTimeout(700); assert.deepEqual(await heard(), ['tick'], 'the bar');
    await a.p.click('#v_hist'); assert.deepEqual(await heard(), [], 'the page that is already open');
    const [rounds, time] = [a.p.locator('#hsec button').first(), a.p.locator('#hsec button').last()];
    await time.click(); assert.deepEqual(await heard(), ['tick'], 'a switch');
    await time.click(); assert.deepEqual(await heard(), [], 'the side that is already on');
    const from = await time.boundingBox(), to = await rounds.boundingBox(), y = from.y + from.height / 2;
    await a.p.mouse.move(from.x + from.width / 2, y); await a.p.mouse.down(); await a.p.mouse.move(to.x + to.width / 2, y, {steps: 8}); await a.p.mouse.up();
    assert.deepEqual(await heard(), ['tick'], 'the same switch, dragged');
    await a.ev(() => { const s = document.querySelector('#hsec'), r = s.getBoundingClientRect(), at = (type, x) => (type === 'pointerdown' ? s : window).dispatchEvent(new PointerEvent(type, {pointerId: 9, isPrimary: true, bubbles: true, clientX: x, clientY: r.top + 5})); at('pointerdown', r.left + 20); at('pointermove', r.left + 55); at('pointerup', r.left + 55); });
    assert.deepEqual(await heard(), ['tick'], 'a short swipe moves it one');
    await a.ev(() => { window.BGOT = []; BADGES[0][3] = BADGES[1][3] = () => true; badgeCheck(); });
    assert.equal((await heard()).filter(k => k === 'win').length, 1, 'one chime, however many badges');
    for (const [ok, sound] of [[true, 'good'], [false, 'bad']]) {
      await a.ev(ok => { begin('rl', 'mix'); newQ(); qAnswer(ok ? Q.ans : 'no'); }, ok);
      await a.p.waitForTimeout(100);
      assert.ok((await heard()).includes(sound), 'an answer: ' + sound);
    }
    await a.done();
  });

  test('before the first tap nothing sounds, so nothing is heard late', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'on'}}, {before: () => {
      Object.defineProperty(navigator, 'userActivation', {value: {hasBeenActive: false}});
      window.made = 0;
      window.AudioContext = function () { window.made++; };
    }});
    assert.equal(await a.ev(() => { sfx('win'); return made; }), 0);
    await a.done();
  });

  test('every button has one iPhone switch, a tap on it counts once, and haptics off takes them away', async () => {
    const a = await app.open();
    const missing = () => a.ev(() => [...document.querySelectorAll('button[data-k]')].filter(b => b.querySelectorAll(':scope > .hpl').length !== 1).length);
    assert.equal(await missing(), 0);
    await a.ev(() => { window.clicks = 0; document.querySelector('#g_rl').addEventListener('click', () => { window.clicks++; }); });
    await a.p.click('#g_rl'); assert.deepEqual(await a.ev(() => [clicks, document.querySelector('#g_rl .hpi').checked]), [1, true]);
    await a.ev(() => setSel('s_hap', 'off')); assert.equal(await a.p.locator('.hpl').count(), 0);
    await a.ev(() => setSel('s_hap', 'on')); assert.equal(await missing(), 0);
    await a.done();
  });

  /* a phone that takes the sound away when the app is left may say all is well with it. So what the old one says doesn't matter: a new one takes over */
  const heard = () => app.open({ct_set: {level: 'score', snd: 'on'}}, {before: () => {
    const Real = window.AudioContext;
    window.made = [];
    window.AudioContext = class extends Real {
      constructor() { super(); made.push(this); }
    };
  }});
  const count = a => a.ev(() => { window.renewed = 0; hook('soundNew', () => { window.renewed++; }); });
  const leaves = {
    'the phone says so': () => document.dispatchEvent(new Event('visibilitychange')),
    'the page is shown again': () => window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true})),
    'the phone never says so': () => { const now = Date.now; Date.now = () => now() + 60000; },
    'the page still says it is hidden': () => {
      Object.defineProperty(document, 'hidden', {configurable: true, get: () => true});
      document.dispatchEvent(new Event('visibilitychange'));
    },
  };
  for (const [how, leave] of Object.entries(leaves)) {
    test('a new sound at the first tap after leaving the app: ' + how, async () => {
      const a = await heard();
      await a.p.click('#g_rl');
      await a.ev(() => { made.forEach(m => { m.old = true; }); });
      await count(a);
      await a.ev(leave);
      await a.p.click('#g_bj');
      assert.deepEqual(await a.ev(() => [AC.old, renewed, soundAway()]), [undefined, 1, false]);
      await a.until(() => AC.state === 'running' && made.filter(m => m.old).every(m => m.state === 'closed'));
      await a.p.click('#g_rl');
      assert.equal(await a.ev(() => renewed), 1, 'once is enough');
      await a.done();
    });
  }

  test('a sound the phone refuses to start or close still gives way to a new one', async () => {
    const a = await heard();
    await a.p.click('#g_rl');
    await count(a);
    await a.ev(() => {
      window.refusals = [];
      AC.old = true;
      Object.defineProperty(AC, 'state', {get: () => 'interrupted'});
      ['resume', 'close'].forEach(what => { AC[what] = () => { refusals.push(what); return Promise.reject(new Error('refused')); }; });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await a.p.click('#g_bj');
    assert.deepEqual(await a.ev(() => [AC.old, renewed, [...new Set(refusals)]]), [undefined, 1, ['resume', 'close']]);
    await a.until(() => AC.state === 'running');
    await a.done();
  });

  test('each new sound asks an iPhone again to play on silent, by asking for something else first', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'on'}}, {before: () => {
      window.asked = [];
      Object.defineProperty(navigator, 'audioSession', {value: {state: 'interrupted', set type(t) { asked.push(t); }}});
    }});
    await a.p.click('#g_rl');
    await a.ev(() => { asked.length = 0; document.dispatchEvent(new Event('visibilitychange')); });
    await a.p.click('#g_bj');
    assert.deepEqual(await a.ev(() => asked), ['ambient', 'playback']);
    assert.match(await a.ev(() => { navigator.audioSession.onstatechange(); return noted.at(-1); }), /session interrupted$/);
    await a.done();
  });

  test('the sound check says how the sound is, and each of its beeps starts a sound', async () => {
    const a = await heard();
    assert.match((await a.ev(() => soundReport())).at(-1)[1], /no sound yet/);
    await a.p.click('#g_rl');
    await a.until(() => AC.state === 'running');
    assert.match((await a.ev(() => soundReport())).at(-1)[1], /^running, \d+ Hz, clock/);
    await a.ev(() => {
      window.started = [];
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...when) { started.push(this.context); return start.apply(this, when); };
      soundBeeps.forEach(b => b.play());
    });
    await a.until(() => started.filter(s => s === AC).length === 6 && started.filter(s => s !== AC && s.state === 'closed').length === 4);
    await a.done();
  });

  /* an iPhone, where sounds are files once the app was left. Every play is noted: which player, what file, and the file's own bytes */
  const iphone = async (keys = {}, left = true) => {
    const a = await app.open({ct_set: {level: 'score', snd: 'on'}, ...keys}, {before: () => {
    Object.defineProperty(navigator, 'standalone', {value: true});
    Object.defineProperty(navigator, 'maxTouchPoints', {value: 5});
    Object.defineProperty(navigator, 'audioSession', {value: {type: 'auto', state: 'active'}});
    window.plays = [];
    window.files = {};
    const make = URL.createObjectURL.bind(URL);
    URL.createObjectURL = file => { const url = make(file); files[url] = file; return url; };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      plays.push({on: this, src: this.src});
      return window.refuse ? Promise.reject(Object.assign(new Error('no'), {name: refuse})) : play.call(this);
    };
  }});
    if (left) await a.ev(() => document.dispatchEvent(new Event('visibilitychange')));
    return a;
  };

  test('on an iPhone it is Web Audio, which starts sooner, until the app is left or interrupted, and files from then on', async () => {
    for (const leave of [() => document.dispatchEvent(new Event('visibilitychange')), () => { Object.defineProperty(AC, 'state', {get: () => 'interrupted'}); AC.dispatchEvent(new Event('statechange')); }, () => setSel('s_snd', 'on')]) {
      const a = await iphone({}, false);
      await a.p.click('#g_rl');
      await a.until(() => AC?.state === 'running');
      assert.deepEqual(await a.ev(() => { sfx('chip'); window.old = AC; return [onFiles(), plays.length]; }), [false, 0]);
      await a.ev(leave);
      await a.p.click('#g_bj');
      await a.until(() => plays.length > 0);
      assert.deepEqual(await a.ev(() => [onFiles(), AC]), [true, null]);
      await a.p.click('#g_rl');
      assert.equal(await a.ev(() => AC), null, 'no way back');
      await a.done();
    }
  });

  test('anywhere, files take over when Web Audio does not run after a tap', async () => {
    for (const broken of [() => Object.defineProperty(AudioContext.prototype, 'currentTime', {get: () => 1}), () => Object.defineProperty(BaseAudioContext.prototype, 'state', {get: () => 'suspended'})]) {
      const a = await heard();
      await a.p.click('#g_rl');
      await a.until(() => AC?.currentTime > 1.2); // the look after that tap is done
      assert.equal(await a.ev(() => onFiles()), false);
      await a.ev(broken);
      await a.p.click('#g_bj');
      await a.until(() => onFiles());
      await a.p.click('#g_rl');
      await a.until(() => players.some(p => p.currentTime > 0));
      assert.equal(await a.ev(() => AC), null);
      await a.done();
    }
  });

  test('on an iPhone every sound is a file that can be heard, drawn once, and Web Audio is never used', async () => {
    const a = await iphone();
    await a.ev(() => { window.webs = 0; const Real = AudioContext; window.AudioContext = class extends Real { constructor() { super(); webs++; } }; });
    assert.equal(await a.ev(() => { sfx('win'); return plays.length; }), 0, 'nothing before the first tap');
    await a.p.click('#g_rl');
    const quiet = await a.ev(async () => {
      const out = [];
      for (const kind of [...[...String(sfxDraw).matchAll(/case\s*['"](\w+)['"]/g)].map(m => m[1]), ...clipNames]) {
        plays.length = 0;
        sfx(kind); sfx(kind);
        while (plays.length < 2) await new Promise(r => setTimeout(r, 5));
        const file = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await files[plays[0].src].arrayBuffer());
        const top = Math.max(...file.getChannelData(0).map(Math.abs));
        if (top < 0.01 || top > 1 || file.duration < 0.25 || file.duration > 1.6 || plays[0].src !== plays[1].src || plays[0].on === plays[1].on) out.push([kind, top, file.duration]);
      }
      return out;
    });
    assert.deepEqual(quiet, []);
    assert.equal(await a.ev(async () => { plays.length = 0; sfx('no such sound'); await FILES.get('no such sound'); return plays.length; }), 0);
    assert.equal(await a.ev(async () => { for (let i = 0; i < 20; i++) sfx('big'); await FILES.get('big'); return new Set(plays.map(p => p.on)).size; }), 20, 'as many at once as there are players');
    const facts = Object.fromEntries(await a.ev(() => soundReport()));
    assert.deepEqual([facts.Session, facts['Refused by the phone']], ['playback, active', 'no']);
    assert.match(facts.Players, /^20, \d+ playing$/);
    assert.equal(await a.ev(() => { SET.snd = 'off'; plays.length = 0; sfx('win'); return plays.length; }), 0);
    assert.equal(await a.ev(() => webs), 0);
    await a.done();
  });

  test('on an iPhone the sounds of play wait loaded, and one plays where it is loaded', async () => {
    const a = await iphone();
    await a.p.click('#g_rl');
    await a.until(() => players.filter(p => p.readyState === 4).length >= READY.length);
    await a.p.waitForTimeout(500);
    const played = kind => a.ev(async k => { const file = await sfxDrawn(k), ready = players.filter(p => p.src === file && p.paused).length; plays.length = 0; sfx(k); await 0; await 0; await new Promise(r => setTimeout(r)); return [ready > 0, plays[0].src === file, plays[0].on.readyState, plays[0].on.currentTime < 0.1]; }, kind);
    for (const kind of ['chip', 'deal1', 'deal4', 'turn3', 'land']) assert.deepEqual(await played(kind), [true, true, 4, true], kind);
    await a.until(() => players.every(p => p.paused && p.currentTime === 0));
    await a.done();
  });

  test('on an iPhone the players are new after leaving the app, and after one was refused', async () => {
    const a = await iphone();
    const first = () => a.ev(() => { const was = window.had; window.had = tunePlayer()?.[0]; return was !== had; });
    await a.p.click('#g_rl'); assert.equal(await first(), true);
    await a.p.click('#g_bj'); assert.equal(await first(), false, 'the same while nothing happens');
    await a.ev(() => document.dispatchEvent(new Event('visibilitychange')));
    await a.p.click('#g_rl'); assert.equal(await first(), true);
    await a.ev(() => { window.refuse = 'AbortError'; sfx('win'); }); await a.until(() => plays.length > 0); await a.p.waitForTimeout(50);
    await a.p.click('#g_bj'); assert.equal(await first(), false, 'one sound cut off by another is no fault');
    await a.ev(() => { window.refuse = 'NotAllowedError'; sfx('win'); }); await a.until(() => filesRefused());
    await a.ev(() => { window.refuse = ''; });
    await a.p.click('#g_rl'); assert.equal(await first(), true);
    await a.done();
  });

  test('on an iPhone the ball rolls from a file until it lands', async () => {
    const a = await iphone();
    await a.p.click('#g_rl');
    await a.ev(() => { plays.length = 0; rollStart(3); });
    await a.until(() => rollPlayer().currentTime > 0 && plays.some(p => p.on === rollPlayer()));
    assert.deepEqual(await a.ev(() => { rollStop(); return [rollPlayer().paused, rollPlayer().hasAttribute('src')]; }), [true, false]);
    await a.ev(() => { plays.length = 0; window.was = rollLast; rollStart(3); rollStop(); });
    await a.until(() => rollLast !== was);
    assert.equal(await a.ev(() => plays.length), 0, 'it landed before the file was ready');
    await a.done();
  });

  test('switching Sounds off and on makes a new sound, and none is made while it is off', async () => {
    const a = await heard();
    await a.p.click('#g_rl');
    await count(a);
    await a.ev(() => { made.forEach(m => { m.old = true; }); setSel('s_snd', 'off'); document.dispatchEvent(new Event('visibilitychange')); });
    await a.p.click('#g_bj');
    assert.equal(await a.ev(() => renewed), 0);
    await a.ev(() => setSel('s_snd', 'on'));
    assert.deepEqual(await a.ev(() => [AC.old, renewed]), [undefined, 1]);
    await a.until(() => AC.state === 'running');
    await a.done();
  });

  test('every celebration plays and clears itself up', async () => {
    const a = await app.open();
    const n = await a.ev(async () => {
      const out = {};
      for (const [id] of SHOPI.cel.it) {
        SHOP.eq.cel = id; celebrate(true);
        await new Promise(r => setTimeout(r, 60));
        out[id] = document.querySelectorAll('.cfx').length;
        document.querySelectorAll('.cfx').forEach(e => e.remove());
        await new Promise(r => setTimeout(r, 750));
        document.querySelectorAll('.cfx').forEach(e => e.remove());
      }
      SHOP.eq.cel = 'confetti'; celebrate(true);
      return out;
    });
    for (const [id, k] of Object.entries(n)) assert.equal(k > 0, id !== 'none', id);
    await a.until(() => !document.querySelector('.cfx'));
    await a.done();
  });

  /* The page is about to load again: the load is stopped, so what it left behind can be read */
  const stay = a => a.p.route('**/*', r => r.request().isNavigationRequest() ? r.abort('aborted') : r.continue());

  test('a progress code replaces everything but who this phone is', async () => {
    const a = await app.open({ct_w: 1245, ct_bdg: ['First steps'], ct_me: {id: 'a'.repeat(32), name: ''}});
    const code = await a.ev(() => pxCode());
    await a.done();
    const b = await app.open({ct_w: 200, ct_me: {id: 'b'.repeat(32), name: ''}, ct_rq: {n: 5}});
    await b.ev(() => { SET.anim = 'off'; PSC.open(); setFlip(true); setAsk('paste'); });
    const load = v => b.ev(v => { $('pxt').value = v; pxLoad(); return $('pxe').hidden; }, v);
    assert.equal(await load('nonsense'), false);
    assert.equal(await load('CT1.' + btoa('{"ct_w":"5"}')), false, 'a code with no progress in it');
    assert.equal(await b.ev(() => WALLET), 200);
    await stay(b);
    await load(code);
    assert.deepEqual([await b.saved('ct_w'), (await b.saved('ct_bdg'))[0], (await b.saved('ct_me')).id[0], (await b.saved('ct_rq')).n], [1245, 'First steps', 'b', 0]);
    await b.done();
  });

  test('a progress code that does not fit leaves everything as it was', async () => {
    const a = await app.open({ct_w: 777, ct_bdg: ['First steps'], ct_day: {...STORE.ct_day, streak: 9}});
    await a.ev(() => { SET.anim = 'off'; PSC.open(); setFlip(true); setAsk('paste'); });
    const all = () => a.ev(() => JSON.stringify(Object.entries(localStorage).sort(([a], [b]) => a.localeCompare(b)))), before = await all();
    const says = await a.ev(() => {
      const o = {ct_day: '{"streak":5}', ct_bad: JSON.stringify('x'.repeat(6e6)), ct_w: '900'};
      $('pxt').value = 'nonsense'; pxLoad();
      const high = $('pxe').offsetHeight;
      $('pxt').value = 'CT1.' + btoa(JSON.stringify(o));
      pxLoad();
      return [$('pxe').hidden, $('pxe').textContent, $('pxe').offsetHeight - high]; // as tall as the usual message
    });
    assert.deepEqual(says, [false, 'Too big to save. Nothing changed. Copy it again.', 0]);
    assert.equal(await all(), before);
    await a.p.reload(); await a.p.waitForTimeout(600);
    assert.deepEqual(await a.ev(() => [WALLET, DAY.streak]), [777, 9]);
    await a.done();
  });

  test('a progress code from someone else cannot run anything', async () => {
    const a = await app.open({ct_w: 500}), bad = '<img src=x onerror="window.RAN=1">';
    await a.ev(() => { SET.anim = 'off'; G.bet = 10; document.querySelector('[data-k=deal]').click(); });
    await a.until(() => ['act', 'done'].includes(G.phase));
    // a hand still being played, its words swapped for a script, and a table it was never at
    const code = await a.ev(bad => {
      const o = JSON.parse(decodeURIComponent(escape(atob(pxCode().slice(4))))), t = {g: 'bj', a: 10, at: 'play', r: bjPack()};
      t.r.sideMsg = `Behind Ava: <b class="g">+£10</b>${bad}`; t.r.log = [{side: bad, amt: 5, edge: 0}]; t.r.behind = {[bad]: 10};
      return 'CT1.' + btoa(unescape(encodeURIComponent(JSON.stringify({...o, ct_stake: JSON.stringify(t).replace('<img', String.raw`\u003cimg`), ct_fr: '{"code":"ABCDE"}', ct_me: '{"id":"x"}'}))));
    }, bad);
    await a.done();
    const b = await app.open();
    await b.ev(() => { SET.anim = 'off'; PSC.open(); setFlip(true); setAsk('paste'); });
    await b.p.fill('#pxt', code);
    await Promise.all([b.p.waitForEvent('load'), b.p.locator('[data-k=pxload]').click()]);
    await b.until(() => G.sideMsg);
    assert.match(await b.ev(() => G.sideMsg), /^Behind Ava: <b class="g">\+£10<\/b>img /, 'the coach keeps his bold words');
    await b.ev(() => { finish(); });
    assert.match(await b.ev(() => document.getElementById('bdrop').textContent), /img src=x/);
    assert.deepEqual(await b.ev(() => [document.querySelectorAll('#bdrop img').length, window.RAN]), [0, undefined]);
    assert.equal(await b.saved('ct_fr'), null, 'it cannot sit you at a table');
    const kept = ['Yours: <b class="g">Pair +£50</b> · <span class="b">lost £5</span>', {n: 1.5, t: ['–', '£', '"', '\\\\']}, null, 0];
    assert.deepEqual(await b.ev(l => l.map(x => JSON.parse(pxClean(JSON.stringify(x)))), kept), kept, "a real player's save comes through as it was");
    assert.equal(await b.ev(() => pxClean('{not json')), 'null');
    await b.done();
  });

  test('starting again clears progress and keeps settings, goal and £2 colour', async () => {
    const a = await app.open({ct_w: 1245, ct_c2: '#2f8a3c', ct_bdg: ['First steps'], ct_day: {wu: day(), last: day(), streak: 9, goal: 40, dw: day(), ask: day()}});
    await a.ev(() => { SET.anim = 'off'; PSC.open(); setFlip(true); setAsk('reset'); });
    assert.match(await a.text('.nset .ask'), /Everything goes/);
    await stay(a);
    await a.ev(() => document.querySelector('.nset [data-k=resets]').click());
    assert.deepEqual([await a.saved('ct_w'), await a.saved('ct_bdg'), await a.saved('ct_c2'), await a.saved('ct_day')], [null, null, '#2f8a3c', {goal: 40}]);
    assert.equal((await a.saved('ct_set')).level, 'score');
    await a.p.waitForTimeout(1700);
    await a.done();
  });

  test('the strategy card explains any square, for the hand in practice too', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'off', detail: 'maths', anim: 'off'}});
    await page(a, 'bj', 'prac');
    await a.ev(() => { begin('bj', 'all'); CSC.open(); csRender(true); });
    assert.match(await a.text('#csbody'), /Your .* vs [\s\S]*Cost per £10/);
    await a.ev(() => { globalThis.CHSEC = 'H'; csRender(false); document.querySelector('#chart td[data-k=chc]').click(); });
    await a.until(() => /Hard/.test($('csbody').innerText));
    await page(a, 'rl', 'prac');
    await a.ev(() => { runStop(); begin('rl', 'mix'); csRender(true); globalThis.CSEL = 'red'; csRender(false); });
    assert.match(await a.text('#csbody'), /Red/);
    await a.done();
  });

  test('a player from an older version gets the new defaults once', async () => {
    const a = await app.open({ct_srmig: null, ct_swmig: null, ct_sndmig: null, ct_pmig: null, ct_c2: '#6b6b6b', ct_set: {level: 'score', snd: 'fallback', friends: 1, partage: false}, ct_wk: {'H12|2': [4, 2, 1], 'H16|10': [6, 0, 5]}});
    assert.deepEqual(await a.ev(() => [SET.snd, SET.swipe, SET.partage, SET.friends, $('s_c2').value]), ['on', 'on', true, undefined, '#8a8f98']);
    const sr = await a.saved('ct_sr');
    assert.deepEqual([sr['H12|2'].b, sr['H12|2'].d - day(), sr['H16|10'].b, sr['H16|10'].d - day()], [0, 0, 1, 1], 'a missed hand is due now, a known one tomorrow');
    await a.done();
  });

  test('the warm-up pays £10, and a day that is a milestone gets its own popup', async () => {
    const a = await app.open({ct_day: {wu: 0, last: day(1), streak: 2, goal: 20, dw: day(), ask: day()}});
    await a.ev(() => { globalThis.WARM = {i: 13, day: today(), p: []}; warmDone(); });
    await a.until(() => WALLET === 510);
    await a.until(() => /3-day streak|3 days/i.test($('xmod').innerText));
    assert.equal((await a.saved('ct_day')).streak, 3);
    await a.ev(() => { xclose(); DAY.last = today() - 1; DAY.streak = 2; DAY.ms = {}; $('xmod').hidden = true; creditDay('right'); });
    await a.until(() => !$('xmod').hidden && /3.day/i.test($('xmod').innerText));
    await a.done();
  });

  test('a random bonus shows itself a moment after the hand', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'off', anim: 'off'}});
    assert.equal(await a.ev(() => { Object.assign(EVP, {e: 20, b: 5}); globalThis.evOff = () => false; Math.random = () => 0; return evPick(); }), true);
    await a.until(() => !$('xmod').hidden || document.querySelector('.dtoast'));
    assert.ok(await a.ev(() => EVP.e) < 20, 'it comes out of what the player has lost');
    await a.done();
  });

  test('coin rain ends by itself and says what you caught', async () => {
    const a = await app.open();
    await a.ev(() => { coinRain(1, 3); RAIN.add(document.querySelector('.rcoin')); });
    await a.p.waitForTimeout(5400);
    await a.toast(/You grabbed £1/);
    assert.deepEqual(await a.ev(() => [WALLET, RAIN, document.querySelectorAll('.rainl').length]), [501, null, 0]);
    await a.done();
  });

  test('copying the progress code: the button says so, and without a clipboard the code is shown', async () => {
    const a = await app.open();
    await a.ev(() => { window.ok = true; Object.defineProperty(navigator, 'clipboard', {value: {writeText: async t => { window.copied = t; if (!ok) throw new Error('no'); }}}); SET.anim = 'off'; PSC.open(); setFlip(true); setAsk(''); pxOut(); });
    await a.until(() => document.querySelector('.nset [data-k=pxout]').textContent === 'Copied ✓');
    assert.match(await a.ev(() => copied), /^CT1\./);
    await a.until(() => document.querySelector('.nset [data-k=pxout]').textContent === 'Copy');
    await a.ev(() => { ok = false; pxOut(); });
    await a.until(() => $('pxt')?.value.startsWith('CT1.'));
    await a.done();
  });

  test('small things: haptics buzz when switched on, a reward floats up and goes, a new day asks for the warm-up', async () => {
    const a = await app.open();
    await a.ev(() => { window.buzz = []; globalThis.haptic = k => buzz.push(k); setSel('s_hap', 'on'); });
    await a.until(() => buzz.includes('good'));
    await a.ev(() => reward(2, 'Bonus'));
    assert.match(await a.text('.ftx'), /Bonus \+£2/);
    await a.until(() => !document.querySelector('.ftx'));
    await a.ev(() => { const q = getComputedStyle; getComputedStyle = e => e === document.documentElement ? {getPropertyValue: () => ''} : q(e); reward(0, '', $('s_bp')); getComputedStyle = q; });
    await a.until(() => !document.querySelector('.flyk'));
    assert.equal(await a.ev(() => WALLET), 502, 'a reward of nothing changes nothing');
    await a.ev(() => { globalThis.BDAY = today() - 1; DAY.wu = DAY.ask = 0; document.dispatchEvent(new Event('visibilitychange')); });
    await a.until(() => /Daily warm-up/.test($('xmod').innerText));
    await a.ev(() => { window.risk = 0; globalThis.riskBanner = () => { globalThis.risk++; }; xclose(); });
    await a.until(() => risk > 0);
    await a.done();
  });

  test('a save that is damaged or cannot be read counts as none', async () => {
    const a = await app.open({ct_hist: {}, ct_shop: [], ct_w: 'lots'});
    assert.deepEqual(await a.ev(() => [HS.length, WALLET, typeof SHOP.own]), [0, 200, 'object']);
    assert.deepEqual(await a.ev(() => { localStorage.setItem('ct_x', '{half'); const bad = ls('ct_x'); Storage.prototype.setItem = () => { throw new Error('full'); }; return [bad, ls('ct_x', 1)]; }), [null, null]);
    await a.done();
  });

  test('a phone that cannot save says so once, between hands, and is asked to keep the save', async () => {
    const a = await app.open({}, {before: () => { navigator.storage.persist = () => { window.kept = (window.kept || 0) + 1; return Promise.reject(new Error('no')); }; }});
    assert.equal(await a.ev(() => window.kept), 1);
    await a.ev(() => { G.phase = 'busy'; window.put = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); }; ls('ct_w', 1); ls('ct_w', 2); });
    await a.p.waitForTimeout(2300);
    assert.equal(await a.ev(() => $('xmod').hidden), true, 'a hand is never interrupted');
    await a.ev(() => { G.phase = 'bet'; });
    await a.until(() => !$('xmod').hidden);
    assert.match(await a.popup(), /can't save your game[\s\S]*Free some space/);
    await a.tap('xclose');
    await a.ev(() => { ls('ct_w', 3); });
    await a.p.waitForTimeout(2300);
    assert.equal(await a.ev(() => $('xmod').hidden), true, 'once is enough');
    await a.done();
  });

  test('settings that were never saved show their defaults', async () => {
    const a = await app.open({ct_setc: {bj: {m: 'nopeek'}}});
    const now = await a.ev(() => { for (const k of ['detail', 'tiph', 'ride', 'hap', 'snd', 'swipe', 'xdrop', 'xrev', 'xcol', 'xmas']) delete SET[k];
      syncUI(); return ['s_det', 's_tiph', 's_ride', 's_hap', 's_snd', 's_swp', 's_xdrop', 's_xrev', 's_xcol', 's_xmas'].map(i => $(i).value); });
    assert.deepEqual(now, ['why', '10', 'ride', 'on', 'on', 'off', 'off', 'off', 'on', 'on']);
    assert.equal(await a.ev(() => { SETS.bj = {m: 'nopeek'}; RULES.peek = true; rulesChanged(); return SETS.bj; }), null, 'no no-peek practice at a table that peeks');
    await a.done();
  });

  test('the roulette side of the strategy card, with and without half back on zero', async () => {
    const a = await app.open();
    await page(a, 'rl', 'play');
    for (const [half, says] of [[true, /you get £5 back/], [false, /Zero loses it/]]) {
      assert.match(await a.ev(half => { SET.partage = half; return csBet(RBETS.find(x => x[3] === 1)).html; }, half), half ? says : /Zero loses it|£10 wins/);
      assert.match(await a.ev(() => { const d = SET.detail; delete SET.detail; const t = csBet(RBETS.find(x => x[3] === 1)).html + qZero(0); csModes(); SET.detail = d; return t; }), half ? /half back/ : /every outside bet loses/);
    }
    await a.done();
  });

  test('big wins and losses are written like the pot, with a comma', async () => {
    const a = await app.open();
    assert.deepEqual(await a.ev(() => [sgn(1234.5), sgn(-1e6), sgn(0), sgn(10)]), ['+£1,234.50', '-£1,000,000.00', '£0.00', '+£10.00']);
    await a.done();
  });
});
