// Reminders, and the Home Screen they need: asking once, turning them on and off, what is sent to the Worker, and what a tapped notification opens.
// The phone's push service is played by a stand-in. Run: node --test tests/reminders.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {day, start, STORE} from './app.mjs';
import {now} from './season.mjs';

const app = await start();
test.after(app.stop);

/* a Home Screen app with a push service. perm: what the player answers. on: already subscribed */
const phone = o => {
  const sub = {endpoint: 'https://push.test/1', toJSON: () => ({endpoint: 'https://push.test/1'}), unsubscribe: async () => { window.PU.sub = null; return true; }};
  window.PU = {sub: o.on ? sub : null, sent: [], sale: null, down: false, key: 0};
  Object.defineProperty(navigator, 'standalone', {value: true});
  window.Notification = {permission: o.asked ? o.perm : 'default', requestPermission: async () => o.perm};
  window.PushManager = function () {};
  const reg = {pushManager: {getSubscription: async () => window.PU.sub, subscribe: async s => { window.PU.key = s.applicationServerKey.length; if (o.fail) throw new Error('no service');
    window.PU.sub = sub; return sub; }}};
  Object.defineProperty(navigator, 'serviceWorker', {value: Object.assign(new EventTarget(), {ready: Promise.resolve(reg), register: async () => reg})});
  const real = window.fetch;
  window.fetch = async (u, x) => {
    if (!String(u).includes('casino-trainer-push')) return real(u, x);
    if (!x) return new Response('Casino Trainer notifications');
    window.PU.sent.push([new URL(u).pathname, JSON.parse(x.body)]);
    return new Response(JSON.stringify({sale: window.PU.sale}), {status: window.PU.down ? 500 : 200});
  };
};
const settings = a => a.ev(() => { $('wal').click(); setFlip(true); renderSet(); });

test.describe('reminders', {concurrency: 2}, () => {
  test('asks once, after the welcome: Skip or Continue', async () => {
    let a = await app.open({ct_pnask: null, ct_noask: null}, {before: phone, arg: {perm: 'granted'}});
    assert.match(await a.popup(), /Stay in the game[\s\S]*streak, last practice, coins, shop items and time zone[\s\S]*Skip/);
    await a.tap('introskip');
    assert.deepEqual([await a.saved('ct_pnask'), await a.ev(() => PU.sub)], [1, null]);
    await a.done();
    a = await app.open({ct_pnask: null, ct_noask: null}, {before: phone, arg: {perm: 'granted'}});
    await a.tap('introon');
    await a.until(() => PU.sent.some(s => s[0] === '/sync'));
    assert.deepEqual(await a.ev(() => [PSUB, PU.key]), [true, 65]);
    await a.done();
    a = await app.open({ct_noask: 1}, {before: phone, arg: {perm: 'granted'}});
    for (const v of ['introskip', 'introon']) {
      await a.ev(() => { DAY.wu = 0; introShow('new'); });
      await a.tap(v);
      assert.equal(await a.ev(() => { const on = !!WARM; globalThis.WARM = null; return on; }), true, 'a new player goes on to the warm-up');
    }
    await a.done();
  });

  test('a player in a browser tab is asked after a few rounds to use the Home Screen, and can take their progress', async () => {
    const tab = o => {
      Object.defineProperty(navigator, 'standalone', {value: o.home ?? false});
      Object.defineProperty(navigator, 'maxTouchPoints', {value: o.touch ?? 5});
      Object.defineProperty(navigator, 'clipboard', {value: {writeText: async t => { if (window.full) throw new Error('no');
        window.copied = t; }}});
    };
    const rounds = (a, hands, spins) => a.ev(([hands, spins]) => { GS.hands += hands; RS.spins += spins; render(); }, [hands, spins]);
    let a = await app.open({}, {before: tab, arg: {}});
    await rounds(a, 2, 2);
    await a.p.waitForTimeout(3300);
    assert.equal(await a.ev(() => $('xmod').hidden), true, 'not before a few rounds');
    await a.ev(() => { G.phase = 'busy'; });
    await rounds(a, 0, 1);
    await a.p.waitForTimeout(3300);
    assert.equal(await a.ev(() => $('xmod').hidden), true, 'a hand is never interrupted');
    await a.ev(() => { G.phase = 'bet'; });
    await a.until(() => !$('xmod').hidden);
    assert.match(await a.popup(), /Keep your game safe[\s\S]*Copy your progress[\s\S]*Add to Home Screen[\s\S]*Paste[\s\S]*Not now/);
    await a.ev(() => { window.full = true; });
    await a.tap('homecopy');
    await a.p.locator('#xmod [role=alert]', {hasText: 'Move my progress'}).waitFor();
    await a.ev(() => { window.full = false; });
    await a.tap('homecopy');
    await a.p.locator('#xmod', {hasText: 'Copied ✓'}).waitFor();
    assert.equal(await a.p.locator('#xmod [role=alert]').isVisible(), false);
    assert.match(await a.ev(() => copied), /^CT1\./);
    await a.tap('xclose');
    assert.equal(await a.saved('ct_hsask'), day());
    await a.done();
    const later = async (store, arg) => {
      const a = await app.open(store, {before: tab, arg});
      await rounds(a, 5, 0);
      await a.p.waitForTimeout(3300);
      const came = await a.ev(() => !$('xmod').hidden);
      await a.done();
      return came;
    };
    assert.equal(await later({ct_hsask: day(29)}, {}), false, 'asked this month');
    assert.equal(await later({ct_hsask: day(30)}, {}), true, 'asked a month ago');
    assert.equal(await later({}, {home: true}), false, 'on the Home Screen');
    assert.equal(await later({}, {touch: 0}), false, 'on a Mac');
  });

  test('the switch in Settings turns them on and off', async () => {
    const old = (id, days) => ({id, a: 1, x: 40, y: 40, ts: now() - days * 864e5});
    const a = await app.open({ct_coins: [old('a', 1), old('b', 3), old('c', 9)], ct_bdg: ['First steps'], ct_shop: {own: {'felt.blue': 1, 'felt.none': 0}}}, {before: phone, arg: {perm: 'granted'}});
    await settings(a);
    await a.p.locator('.nset [data-k=pkon]').waitFor();
    await a.ev(() => document.querySelector('.nset [data-k=pkon]').click());
    await a.p.locator('.nset [data-k=pkoff]').waitFor();
    const body = await a.ev(() => PU.sent.find(s => s[0] === '/sync')[1]);
    assert.deepEqual([body.streak, body.last, body.sub.endpoint], [1, day(), 'https://push.test/1']);
    assert.deepEqual(body.own, ['felt.blue']);
    assert.ok(body.open.length > 0, 'the items a sale may name');
    assert.ok(Math.abs(body.coinExp - now() - 4 * 864e5) < 6e4, 'the coin that goes first');
    await a.ev(() => document.querySelector('.nset [data-k=pkoff]').click());
    await a.p.locator('.nset [data-k=pkon]').waitFor();
    assert.deepEqual(await a.ev(() => [PU.sub, PU.sent.at(-1)[0]]), [null, '/unsubscribe']);
    await a.done();
  });

  test('the debug screen says how they are, without the address they go to', async () => {
    const a = await app.open({}, {before: phone, arg: {perm: 'granted', asked: true, on: true}});
    await a.until(() => PU.sent.length);
    await a.until(() => PLAST);
    assert.deepEqual(await a.ev(() => pushReport()), [['Can have them', 'yes'], ['Allowed', 'granted'], ['Signed up', 'yes'], ['Told the server this visit', 'yes'], ['Server', 'status 200']]);
    await a.done();
  });

  test('says why when they cannot be turned on', async () => {
    let a = await app.open({}, {before: phone, arg: {perm: 'denied'}});
    await a.ev(() => pushOn());
    await a.toast(/need notifications allowed/);
    await a.done();
    a = await app.open({}, {before: phone, arg: {perm: 'granted', fail: 1}});
    await a.ev(() => pushOn());
    await a.toast(/Could not turn on/);
    await a.done();
    a = await app.open(); // in the browser, not on the Home Screen
    await a.ev(() => pushOn());
    await settings(a);
    assert.match(await a.p.locator('.nset').innerText(), /Open the Home Screen app/);
    assert.equal(await a.ev(async () => await pushState()), null);
    await a.done();
  });

  test('sends only what changed, tries again after a failure, and takes a sale only if it is a real one', async () => {
    const a = await app.open({ct_bdg: ['First steps']}, {before: phone, arg: {perm: 'granted', on: 1}});
    const n = () => a.ev(() => PU.sent.length);
    await a.ev(() => pushSync(true));
    await a.p.waitForTimeout(2200);
    const was = await n();
    await a.ev(() => pushSync());
    await a.p.waitForTimeout(100);
    assert.equal(await n(), was, 'nothing new to send');
    await a.ev(() => { PU.down = true; DAY.streak = 5; saveDay(); });
    await a.p.waitForTimeout(1900);
    assert.deepEqual([await n(), await a.ev(() => PLAST)], [was + 1, null]);
    await a.ev(() => { PU.down = false; PU.sale = {c: 'felt', id: 'blue', pct: 40, until: Date.now() + 36e5}; shOpen(); pushSync(); });
    await a.until(() => saleGet());
    assert.equal(await a.ev(() => saleGet().id), 'blue');
    const bad = await a.ev(() => {
      const t = Date.now() + 36e5, tries = [null, {c: 'x'}, {c: 'felt', id: 'blue', pct: 90, until: t}, {c: 'felt', id: 'blue', pct: 40, until: 1}, {c: 'felt', id: 'nope', pct: 40, until: t}, {c: 'felt', id: 'green', pct: 40, until: t}, {c: 'felt', id: 'gold', pct: 40, until: t}];
      return tries.map(s => { localStorage.removeItem('ct_sale'); saleSet(s); return saleGet(); });
    });
    assert.deepEqual(bad, new Array(7).fill(null));
    await a.ev(() => document.dispatchEvent(new Event('visibilitychange')));
    await a.p.waitForTimeout(200);
    assert.ok(await n() > was + 2, 'coming back to the app sends again');
    await a.done();
  });

  test('a tapped notification opens the matching page', async () => {
    for (const [n, sees] of [['shop', () => !$('shop').hidden], ['coins', () => NAV.v === 'prac'], ['milestone', () => PSC.y > 0 || !$('psheet').hidden], ['warmup', () => /Daily warm-up/.test($('xmod').innerText)], ['streak', () => /Daily warm-up/.test($('xmod').innerText)]]) {
      const a = await app.open({ct_noask: null, ct_day: {...STORE.ct_day, wu: /warm|streak/.test(n) ? 0 : day()}}, {query: '?n=' + n, wait: 1300});
      await a.until(sees);
      assert.equal(new URL(a.p.url()).search, '', 'the address is tidied');
      await a.done();
    }
    const a = await app.open({}, {before: phone, arg: {perm: 'granted', on: 1}, query: '?n=nonsense'});
    await a.ev(() => { const m = d => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', {data: d})); m({n: 'nonsense'}); m({n: 'shop'}); });
    await a.until(() => !$('shop').hidden);
    await a.done();
  });

  test('the evening warning shows from 6pm only while a streak is at risk, and leads to Practice', async () => {
    const a = await app.open({ct_day: {...STORE.ct_day, last: day(1), streak: 4, cnt: 3, cd: day()}});
    const show = (h, f) => a.ev(([h, f]) => { const g = Date.prototype.getHours; Date.prototype.getHours = () => h; if (f) DAY.last = today();
      riskBanner(); Date.prototype.getHours = g; return !!document.querySelector('.rbn'); }, [h, f]);
    assert.equal(await show(17), false);
    assert.equal(await show(19), true);
    assert.match(await a.text('.rbn'), /4-day streak[\s\S]*17 right answers/);
    await a.p.waitForTimeout(7600);
    assert.equal(await a.p.locator('.rbn').count(), 0, 'goes by itself');
    await show(20);
    await a.tap('riskgo');
    assert.equal(await a.ev(() => NAV.v), 'prac');
    assert.equal(await show(20, true), false, 'already played today');
    await a.ev(() => { DAY.last = today() - 1; DAY.wu = 0; });
    await show(20);
    await a.tap('riskgo');
    assert.equal(await a.ev(() => !!WARM), true);
    await a.done();
  });

  test('nudges: near the goal and near a badge, once each a day', async () => {
    const a = await app.open({ct_day: {...STORE.ct_day, cnt: 17, cd: day()}, ct_t: {c: 8, n: 9, st: 0, cost: 0}});
    await a.ev(() => { document.querySelectorAll('.dtoast').forEach(e => e.remove()); nudge(); });
    await a.toast(/3 more for today/);
    await a.ev(() => { nudge(); });
    await a.toast(/2 to go for .*First steps/);
    await a.ev(() => { DAY.cnt = 19; nudge(); });
    await a.toast(/1 more for today/);
    assert.equal(await a.ev(() => { document.querySelectorAll('.dtoast').forEach(e => e.remove()); nudge(); return document.querySelectorAll('.dtoast').length; }), 0);
    await a.done();
  });

  test('reaching the daily goal keeps the streak and says so', async () => {
    const a = await app.open({ct_day: {...STORE.ct_day, last: day(1), streak: 4, cnt: 19, cd: day()}});
    await a.ev(() => goalTick());
    await a.toast(/Daily goal hit!.*5 days/);
    assert.deepEqual(await a.ev(() => [DAY.streak, DAY.best, DAY.last === today()]), [5, 5, true]);
    await a.p.waitForTimeout(2800);
    assert.equal(await a.p.locator('.dtoast', {hasText: 'Daily goal'}).count(), 0);
    await a.done();
    const b = await app.open({ct_day: {...STORE.ct_day, last: day(4), streak: 4, cnt: 19, cd: day()}, ct_set: {...STORE.ct_set, anim: 'fast'}});
    assert.equal(await b.ev(() => { creditDay('goal'); return DAY.streak; }), 1, 'a missed day starts again');
    await b.ev(() => { DAY.last = today() - 1; DAY.streak = 2; WARM = {i: 0, day: today(), p: []}; creditDay('goal'); });
    await b.p.waitForTimeout(900);
    assert.equal(await b.ev(() => WARMQ.length), 1, 'the reward waits for the warm-up');
    await b.ev(() => { warmDone(); xclose(); });
    await b.until(() => /3-day streak/.test($('xmod').innerText));
    await b.done();
  });

  test('a new day while the app is open starts afresh', async () => {
    const a = await app.open({ct_day: {...STORE.ct_day, last: day(1), wu: day(1), ask: day(1), streak: 1}});
    await a.ev(() => { globalThis.BDAY--; document.dispatchEvent(new Event('visibilitychange')); });
    await a.until(() => /Daily warm-up/.test($('xmod').innerText));
    await a.done();
  });

  test('a push service that fails leaves reminders off, with no error', async () => {
    const a = await app.open({}, {before: phone, arg: {perm: 'granted', asked: 1, on: 1}});
    await a.ev(async () => { PU.sub.unsubscribe = async () => { throw new Error('no service'); }; window.fetch = async () => { throw new Error('offline'); }; await pushOff(); });
    assert.equal(await a.ev(() => PSUB), false);
    assert.equal(await a.ev(() => { navigator.serviceWorker.ready = Promise.reject(new Error('gone')); return pushState(); }), null);
    await a.done();
  });
});
