// The front of the player card: streak stamps, badges, trophies, career mode staying secret, and every size fitting. Run: node --test tests/card.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {now} from './season.mjs';
import pw from './pw.mjs';
import {chunk, page} from './serve.mjs';
import {phone} from './app.mjs';

const browser = await pw.chromium.launch();
test.after(() => browser.close());

const DAY0 = 864e5, today = () => { const d = new Date(now()); return Math.floor((d - d.getTimezoneOffset() * 60000) / DAY0); };
const streak = (n, x = {}) => ({last: today(), streak: n, best: Math.max(n, 9), goal: 20, cnt: 12, cd: today(), wu: today(), ask: today(), dw: today(), dbl: 0, ms: {3: 1}, hist: Array.from({length: n}, (_, i) => today() - i), ...x});
const career = n => ({on: true, P: Array.from({length: 7}, (_, i) => i < n ? [3, 2, 3, 3] : [0, 0, 0, 0]), let: Math.min(n, 6), seen: Math.min(n, 6), job: n > 7, sh: new Array(4).fill(n > 7 ? 1 : 0), got: Array.from({length: Math.min(n, 8)}, (_, i) => i), ...(n > 8 ? {sec: [0, 1, 2, 3, 4, 5]} : {})});
const CAREER = ['Pier pressure', 'Encore', 'Second opinion', 'Old money', 'Coup de grâce', 'Last one standing', 'End of the legend', 'Both sides of the table', 'Clean gloves', 'No earpiece', 'Quick exit'];
const STORE = {ct_noask: 1, ct_v2: 1, ct_pnask: 1, ct_shmig: 1, ct_w: 1245, ct_day: streak(5), ct_bdg: ['First steps', 'Bankroll', 'Week streak'], ct_set: {anim: 'off'}, ct_shop: {own: {'frame.diamond': 1}, eq: {frame: 'diamond'}}};
const CAREER_ON = {on: true, P: Array.from({length: 7}, () => [0, 0, 0, 0]), let: 0, seen: 0, job: false, sh: [0, 0, 0, 0], got: []};
async function open(store = {}, size = [393, 737]) {
  const {p, done} = await phone(browser, {size, context: {isMobile: false, reducedMotion: 'reduce'}, timeout: 9000, every: {...STORE, ...store}});
  if (store.ct_career) await p.waitForFunction(() => window.Career);
  await p.waitForTimeout(500);
  await p.evaluate(() => { XQ.length = 0; $('xmod').hidden = true; document.querySelectorAll('.dtoast').forEach(x => x.remove()); });
  const wal = async () => { await p.click('#wal'); await p.waitForTimeout(100); };
  await wal();
  const text = q => p.locator('#pfront ' + q).innerText();
  return {p, wal, text, done};
}

test.describe('player card', {concurrency: 4}, () => {
  test('the front shows the pot, title, streak and badges, and each opens on the card', async () => {
    const {p, wal, text, done} = await open();
    assert.match(await text('.pch'), /Diamond card/); assert.equal(await text('.pcf b'), '£1,245'); assert.equal(await text('.pcf>span'), 'Rookie');
    assert.match(await text('[data-v=s]'), /5 days in a row\s*gift in 2 days/);
    assert.equal(await p.locator('#pfront .stp .on').count(), 5);
    assert.match(await text('[data-v=p]'), /3 of 34/); assert.equal(await p.locator('#pfront .row .pin.got').count(), 3);
    await p.click('#pfront [data-v=s]');
    assert.equal(await p.locator('#pfront .pcg button').count(), 30); assert.match(await text('.pct'), /Day 7: a surprise\s*2 days to go/);
    await p.click('#pfront [data-k=pcp][data-v="3"]'); assert.match(await text('.pct'), /Day 3: Scratch card/);
    await p.click('#pfront [data-k=pcp][data-v="2"]'); assert.match(await text('.pct'), /best streak is 9 days/);
    await p.click('.pcbk'); await p.click('#pfront [data-v=p]');
    assert.equal(await p.locator('#pfront .pcg button').count(), 34);
    await p.click('#pfront [aria-label="High roller"]'); assert.match(await text('.pct'), /£1,245\sof\s£5,000/);
    await p.click('#pfront [aria-label="Bankroll, earned"]'); assert.match(await text('.pct'), /Bankroll ✓/);
    await p.evaluate(() => cardsShut()); await wal(); assert.equal(await p.locator('.pcf').count(), 1, 'it opens on its front again');
    await done();
  });

  test('stamps start a new card after 30 days, and start again after a missed one', async () => {
    let c = await open({ct_day: streak(34, {ms: {3: 1, 7: 1, 14: 1, 30: 1}})});
    assert.match(await c.text('[data-v=s]'), /gift in 26 days/);
    await c.p.click('#pfront [data-v=s]'); assert.equal(await c.p.locator('.pcg button').first().getAttribute('data-v'), '31'); assert.match(await c.text('.pct'), /Day 60: a surprise/); await c.done();
    c = await open({ct_day: streak(5, {last: today() - 3})});
    assert.match(await c.text('[data-v=s]'), /Start a streak\s*gift in 3 days/); assert.equal(await c.p.locator('.stp .on').count(), 0); await c.done();
  });

  test('career mode shows only once unlocked, and never what is still to come', async () => {
    let c = await open();
    assert.equal(await c.p.locator('.pcar').count(), 0); assert.doesNotMatch(await c.text('.pfc'), /career|troph/i); await c.done();
    c = await open({ct_career: career(0)});
    assert.match(await c.text('.pcar'), /Your invitation/); assert.equal(await c.p.locator('.tsh').count(), 0, 'no empty shelf'); await c.done();
    c = await open({ct_career: career(2)});
    assert.equal(await c.p.locator('.tsh i').count(), 2); assert.equal(await c.text('.tsh span'), '?');
    await c.p.click('.tsh'); assert.equal(await c.text('.pch b'), '2 trophies'); assert.match(await c.text('.pct'), /Stage microphone\s*Won from Sonny Mills in Manchester/);
    await c.p.click('.tcase [data-v="0"]'); assert.match(await c.text('.pct'), /Stick of rock/);
    assert.doesNotMatch(await c.p.locator('#pfront').innerHTML(), /Thistle brooch|Pocket watch|Ashby/);
    await c.p.click('.cgc'); await c.p.waitForTimeout(200); assert.equal(await c.p.evaluate(() => PSC.y), 1); await c.done();
    c = await open({ct_career: career(8)}); assert.equal(await c.p.locator('.tsh i').count(), 8); assert.equal(await c.text('.tsh span'), '?', 'secret ones are left'); await c.done();
    c = await open({ct_career: career(9), ct_bdg: CAREER}); assert.equal(await c.p.locator('.tsh i').count(), 11); assert.equal(await c.p.locator('.tsh span').count(), 0, 'all won'); await c.done();
  });

  test('secret badges and trophies stand greyed out with a clue once career mode is unlocked', async () => {
    const pins = c => c.p.locator('.pcg [aria-label]').evaluateAll(l => l.map(e => e.getAttribute('aria-label')));
    const badges = c => c.p.click('#pfront .pbx[data-v=p]');
    let c = await open(); await badges(c);
    assert.ok(!(await pins(c)).some(n => /Clean gloves|No earpiece|Quick exit/.test(n)), 'a secret before the invitation'); await c.done();

    const x = {nc: [5, 0, 0, 0, 0, 0, 0], cl: [1, 2, 0, 0, 0, 0, 0], cr: ['a', 'a', 'kit', '', '', '', ''], n: 0, w: ''};
    c = await open({ct_career: {...career(2), x}}); await badges(c);
    const clue = async (sel, says, bar) => {
      await c.p.click(sel); assert.match((await c.text('.pct')).replace(/\s+/g, ' '), says);
      assert.equal(await c.p.locator('.pct .pcbar i').evaluateAll(l => l.map(e => e.style.width).join()), bar);
      assert.equal(await c.p.locator('.pcpn').count(), 0, 'nothing to pin yet');
    };
    await clue('[aria-label="Clean gloves"]', /^Clean gloves Be spotless .* 3 of 4$/, '75%');
    await clue('[aria-label="No earpiece"]', /^No earpiece Beat a casino without the strategy card · 2 of 4$/, '50%');
    await clue('[aria-label="Quick exit"]', /^Quick exit Clean out a boss before they’ve warmed up$/, '');
    await c.p.click('.pcbk'); await c.p.click('.tsh');
    assert.equal(await c.p.locator('.tcase .left').count(), 3); assert.equal(await c.p.locator('.tcase span').count(), 1);
    await clue('.tcase [data-v="8"]', /^Not a scratch Get through .* 2 of 4$/, '50%');
    await clue('.tcase [data-v="9"]', /^Same crew Bring the same face to every boss · 2 so far$/, '');
    await clue('.tcase [data-v="10"]', /^Gambler Mastermind The whole story .*without the strategy card$/, '');
    await c.done();
  });

  test('up to three badges and trophies can be pinned to the front', async () => {
    const {p, wal, text, done} = await open({ct_career: career(2), ct_bdg: ['First steps', 'Bankroll', 'Week streak', 'Pier pressure', 'Encore']});
    const pins = () => p.locator('.pnr button').evaluateAll(l => l.map(e => e.getAttribute('aria-label').replace(', pinned', '')));
    const badge = async n => { await p.click('#pfront .pbx[data-v=p]'); await p.click(`#pfront [aria-label="${n}, earned"]`); await p.click('.pcpn'); await p.click('.pcbk'); };
    assert.equal(await p.locator('.pnr').count(), 0, 'nothing pinned, nothing shown');
    await p.click('#pfront .pbx[data-v=p]'); await p.click('#pfront [aria-label="High roller"]'); assert.equal(await p.locator('.pcpn').count(), 0, 'only earned ones'); await p.click('.pcbk');
    await badge('Encore'); await badge('First steps');
    await p.click('.tsh'); await p.click('.tcase [data-v="0"]'); await p.click('.pcpn'); assert.equal(await text('.pcpn'), 'Unpin'); await p.click('.pcbk');
    assert.deepEqual(await pins(), ['Encore', 'First steps', 'Stick of rock']);
    await badge('Bankroll'); assert.deepEqual(await pins(), ['First steps', 'Stick of rock', 'Bankroll'], 'the oldest makes way');
    await p.click('.pnr [aria-label^="Stick"]'); assert.match(await text('.pct'), /Stick of rock/); await p.click('.pcpn'); await p.click('.pcbk');
    assert.deepEqual(await pins(), ['First steps', 'Bankroll']);
    await p.reload(); await p.waitForFunction(() => window.Career); await p.waitForTimeout(500);
    await p.evaluate(() => { XQ.length = 0; $('xmod').hidden = true; }); await wal();
    assert.deepEqual(await pins(), ['First steps', 'Bankroll'], 'kept after a reload'); await done();
  });

  test('career mode that arrives late shows up on the open card, and in the open shop', async () => {
    for (const where of ['card', 'shop']) {
      const {p, done} = await phone(browser, {context: {isMobile: false, reducedMotion: 'reduce'}, every: {...STORE, ct_career: CAREER_ON}, load: false});
      let go; const wait = new Promise(r => { go = r; });
      await p.route('**/*' + chunk('career') + '*', async r => { await wait; await r.continue(); });
      await p.goto(page); await p.waitForTimeout(500); await p.evaluate(() => { XQ.length = 0; $('xmod').hidden = true; });
      await p.click('#wal'); if (where === 'shop') { await p.waitForTimeout(400); await p.locator('[data-k=shop]:visible').first().click(); }
      assert.equal(await p.evaluate(() => !!window.Career), false);
      go(); await p.waitForFunction(() => window.Career);
      if (where === 'card') await p.locator('#pfront .cgc').waitFor(); else assert.equal(await p.evaluate(() => $('shop').hidden), false);
      await done();
    }
  });

  test('a design from the shop stays on the card once it is open', async () => {
    const {p, done} = await open({ct_shop: {own: {'frame.diamond': 1, 'art.wheel': 1}, eq: {frame: 'diamond', art: 'wheel'}}});
    const shot = () => p.screenshot({clip: {x: 30, y: 80, width: 330, height: 180}}), on = await shot();
    await p.evaluate(() => $('psheet').style.setProperty('--ao', 0));
    assert.ok(!on.equals(await shot()), 'the design shows on a card at rest'); await done();
  });

  test('History marks practice days', async () => {
    const {p, done} = await open();
    await p.evaluate(() => { cardsShut(); NAV.v = 'hist'; show(); });
    assert.equal(await p.locator('#hwks .p').count(), 5); await done();
  });

  test('nothing scrolls or spills at any size', async () => {
    const SIZES = [[320, 568], [375, 548], [375, 667], [393, 737], [430, 932], [568, 320], [667, 375], [852, 393], [1180, 820], [1920, 1080]], bad = [];
    const SHOTS = process.env.SHOTS;
    await Promise.all(SIZES.map(async size => {
      for (const [name, n, pot] of [['locked', -1, 1245], ['two', 2, 1245], ['all', 8, 1234567.5], ['secret', 9, 1234567.5]]) {
        const {p, done} = await open({ct_w: pot, ...(n < 0 ? {} : {ct_career: career(n)}), ...(name === 'secret' ? {ct_pin: ['bQuick exit', 't3', 't10'], ct_bdg: [...STORE.ct_bdg, ...CAREER]} : {})}, size);
        for (const [part, pick] of [[''], ['s'], ['p'], ...(n < 0 ? [] : [['p', 'No earpiece']]), ...(n > 0 ? [['t'], ['t', 10]] : [])]) { // the two longest clues too
          await p.evaluate(([v, pick]) => { globalThis.PCS = v; globalThis.PCP = v === 'p' && pick ? BADGES.findIndex(b => b[1] === pick) : pick ?? null; pcDraw(); }, [part, pick]);
          const r = await p.evaluate(() => {
            const F = $('pfront').getBoundingClientRect(), out = [];
            document.querySelectorAll('#pfront :is(button,.tsh>*,.pcf b,.pcf>span,.pct p,.pcar,.pcbar,.nx,.pch b)').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && (b.left < F.left - 1 || b.right > F.right + 1 || b.top < F.top - 1 || b.bottom > F.bottom + 1)) out.push('out:' + e.className + e.tagName); });
            const K = [...document.querySelectorAll('#pfront :is(.pch,.pcf b,.pcf>span,.pnr,.pcar,.pbx,.pcg,.tcase,.pct)')].map(e => { const g = document.createRange(); g.selectNodeContents(e); return [e.className || e.tagName, (e.matches('.pcf>*') ? g : e).getBoundingClientRect()]; }); // the pot and title by their words, not the empty line beside them
            K.forEach(([a, x], i) => K.slice(i + 1).forEach(([c, y]) => { if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) out.push(a + ' over ' + c); }));
            return [...new Set(out)];
          });
          if (r.length) bad.push([size.join('x'), name, part || 'front', pick ?? '', ...r].join(' '));
          if (SHOTS) await p.screenshot({path: `${SHOTS}/${size.join('x')}-${name}-${part || 'front'}${pick ? '-clue' : ''}.png`});
        }
        await done();
      }
    }));
    assert.deepEqual(bad, []);
  });
});
