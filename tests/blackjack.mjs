// Blackjack in Play, with the cards stacked: what the coach says, side bets, the hidden card, panels, and the table's own rules.
// Run: node --test tests/blackjack.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {start, STORE} from './app.mjs';

const app = await start();
test.after(app.stop);
const COACH = {...STORE.ct_set, anim: 'off', level: 'coach', bots: ['', '', '', '']};
/* a blackjack table where the next cards are known: 'T♠9♥…' in the order they are dealt */
async function table(set = {}, store = {}, o = {}) {
  const a = await app.open({ct_set: {...COACH, ...set}, ...store}, o);
  await a.ev(() => { NAV.g = 'bj'; NAV.v = 'play'; show(); globalThis.evPick = () => false; });
  a.stack = cards => a.ev(cards => { const c = hDeck(cards).map(x => ({r: x.r, s: x.s})); globalThis.newShoe = () => { globalThis.SHOE = new Array(60).fill(0).map(() => ({r: '10', s: '♣'})).concat(c.slice().reverse()); globalThis.CUT = 5; globalThis.SHOEDK = RULES.decks; }; }, cards);
  a.bet = (chip, ...spots) => a.ev(([chip, spots]) => { G.bet = 0; for (const s of spots) { globalThis.CHIPB = chip; document.querySelector(`#mine [data-k=spot][data-v=${s}]`).click(); } }, [chip, spots]);
  a.play = v => a.ev(v => document.querySelector(`${G.phase === 'act' ? '#ctl' : '#tpan'} [data-k=in][data-v="${v}"]`).click(), v);
  a.phase = p => a.until(p => G.phase === p, p);
  a.coach = () => a.ev(() => (G.coach ? G.coach.html : '').replace(/<[^<>]*>/g, ''));
  return a;
}

test.describe('blackjack', {concurrency: 2}, () => {
  test('every hand has a reason, at every detail and every table rule', async () => {
    const a = await table();
    const r = await a.ev(() => {
      const bad = [], seen = new Set(), C = v => ({r: v === 1 ? 'A' : String(v), s: '♠'});
      for (const rules of [{}, {peek: true}, {h17: true, das: false}, {decks: 1, dbl: '9-11'}]) {
        Object.assign(RULES, {decks: 8, peek: false, h17: false, dbl: 'any', das: true}, rules);
        for (let up = 1; up <= 10; up++) for (let x = 1; x <= 10; x++) for (let y = x; y <= 10; y++) for (const extra of [0, 2, 5]) {
          const cards = [C(x), C(y)].concat(extra ? [C(extra)] : []);
          if (info(cards).t > 20) continue;
          const o = Engine(up, RULES, RULES.peek, cards.map(c => rv(c.r))).options(cards.map(c => rv(c.r))), b = bestAct(o);
          for (const d of ['short', 'why', 'maths']) {
            SET.detail = d; const t = why(cards, up, b, o); seen.add(explain(cards, up, b, o).s);
            if (!t || /undefined|NaN/.test(t) || (d === 'maths') !== /busts about \d+%/.test(t)) bad.push([x, y, up, d, t].join(' '));
          }
          if (extra === 0 && o.P !== undefined) { const no = {...o}; delete no.P; delete no.D; const b2 = bestAct(no); why(cards, up, b2, no); explain(cards, up, b2, no); }
        }
      }
      // the close calls and odd questions real cards can bring
      const ask = (cs, up, b, o) => { const e = explain(cs.map(C), up, b, o); seen.add(e.s); if (!e.w) bad.push(cs + b); };
      for (const up of [5, 10]) for (const cs of [[10, 6], [8, 8], [5, 5], [4, 4], [9, 9], [1, 1], [1, 7], [10, 2]]) for (const b of ['S', 'H', 'D']) { ask(cs, up, b, {S: 0, H: 0, P: 0}); ask(cs, up, b, {S: 0, H: 0}); }
      Object.assign(RULES, {decks: 8, peek: false, h17: false, dbl: 'any', das: true}); SET.detail = 'maths';
      return {bad: bad.slice(0, 5), n: seen.size, list: evList({S: -.5, H: -.4, P: .1}, 'P', 10, 'S').replace(/<[^<>]*>/g, '|'), short: chartBest([C(9), C(2), C(3)], 6), none: chartBest([], 6), odd: exPair({pv: 6, bst: 'H'})};
    });
    assert.deepEqual(r.bad, []);
    assert.ok(r.n > 30, `${r.n} different reasons`);
    assert.match(r.list, /Stand \(you\)[\s\S]*-£5\.00[\s\S]*Split[\s\S]*\+£1\.00/);
    assert.deepEqual([r.short, r.odd], ['S', null]);
    await a.done();
  });

  test('side bets can come off again, the chart opens on one column, and a tap puts messages and sheets away', async () => {
    const a = await table({}, {ct_w: 500});
    const shut = i => a.ev(i => $(i).hidden, i);
    await a.bet(50, 'main', 'pp', 't3');
    await a.ev(() => { globalThis.BSTK = [['spot', 'main', 50], ['spot', 'pp', 50], ['spot', 't3', 50]]; });
    await a.tap('deal'); await a.p.locator('[data-k=blow]:visible').click();
    assert.match(await a.coach(), /Side bets and bets behind keep it over 10%/);
    await a.ev(() => $('bdrop').click()); assert.equal(await a.ev(() => G.coach), null, 'a tap on what the coach said puts it away');
    const before = await a.ev(() => { BSTK = [['spot', 'pp', 50], ['spot', 't3', 50]]; return SIDE.t3; });
    await a.p.locator('[data-k=bundo]:visible').click(); assert.deepEqual([before, await a.ev(() => [SIDE.pp, SIDE.t3])], [50, [50, 0]], 'Undo takes the last side bet back');
    await a.tap('seatadd'); assert.equal(await shut('seatpop'), false);
    await a.p.mouse.click(5, 5); assert.equal(await shut('seatpop'), true, 'a tap beside the sheet closes it');
    await a.p.locator('#scard').click(); await a.p.waitForTimeout(700);
    const col = a.p.locator('#chart th[data-k=chcol][data-v="6"]');
    await col.click(); assert.equal(await a.ev(() => CHCOL), 6); await col.click(); assert.equal(await a.ev(() => CHCOL), 0);
    await a.p.keyboard.press('Escape'); await a.p.waitForTimeout(400);
    await a.ev(() => { NAV.g = 'rl'; show(); rCoach('A note'); }); assert.equal(await shut('rmsg'), false);
    await a.p.locator('#rmsg').click(); assert.equal(await shut('rmsg'), true);
    await a.ev(() => { globalThis.RSPIN = true; NAV.g = 'bj'; NAV.v = 'prac'; show(); }); assert.deepEqual(await a.ev(() => [NAV.g, NAV.v]), ['rl', 'play'], 'the wheel stays on screen until it stops');
    await a.done();
  });

  test('a wrong move asks first, and says what it costs', async () => {
    const a = await table({detail: 'maths'});
    await a.stack('T♠7♥6♣4♣T♦');
    await a.bet(10, 'main');
    await a.tap('deal');
    await a.phase('act');
    await a.play('S');
    await a.phase('confirm');
    assert.match(await a.text('#tpan'), /Basic strategy says Hit[\s\S]*Stand costs you about £[\s\S]*Keep stand[\s\S]*Use hit/);
    assert.equal(await a.p.locator('#tpan .btn.pri').innerText(), 'Use hit');
    await a.play('H');
    await a.until(() => G.phase === 'act' && you().hands[0].cards.length === 3);
    await a.play('S');
    await a.phase('done');
    assert.deepEqual(await a.ev(() => [GS.dec, GS.ok, WALLET]), [2, 1, 510]);
    assert.match(await a.coach(), /1 mistake[\s\S]*best was Hit/);
    await a.done();
  });

  test('side bets: the coach warns, and each is paid or lost by the cards', async () => {
    // you 7♠, dealer 7♠, you 7♠: suited trips and a perfect pair
    let a = await table({detail: 'maths'});
    await a.stack('7♠7♠7♠T♦T♣');
    for (const [spot, says] of [['pp', /Perfect Pairs[\s\S]*about 4\.1% with 8 decks \(vs 0\.\d% for the main game/], ['top', /worst bet[\s\S]*1 hand in[\s\S]*about 9%/], ['t3', /21\+3[\s\S]*about 3\.7%/]]) { await a.bet(5, spot); assert.match(await a.coach(), says); }
    await a.bet(10, 'main');
    await a.ev(() => { SET.level = 'score'; });
    await a.tap('deal');
    await a.phase('act');
    assert.equal(await a.ev(() => G.sideNet), 5 * (25 + 270 + 100));
    await a.play('S');
    await a.phase('done');
    assert.match(await a.coach(), /side bet £5 \(costs ~/);
    await a.done();
    a = await table({level: 'score', anim: 'fast'});
    await a.stack('7♠8♥2♦T♦T♣');
    await a.bet(5, 'pp', 'top', 't3');
    await a.bet(10, 'main');
    await a.tap('deal');
    await a.phase('act');
    assert.equal(await a.ev(() => G.sideNet), -15);
    await a.done();
  });

  test('betting behind: paid with their hand, their side bets, and given back if they leave', async () => {
    const a = await table({level: 'score', bots: ['pro', '', '', ''], explain: 'off', anim: 'fast'});
    const name = await a.ev(() => others()[0].name), was = await a.ev(() => WALLET);
    // you 10♠, them 9♠, dealer 9♠, you 10♥, them 9♠ then dealer 7 and a ten: they win
    await a.stack('T♠9♠9♠T♥9♠7♦T♣');
    await a.ev(n => { globalThis.botAct = () => 'S'; showSeat(n); for (const k of ['pp', 'top', 't3', 'main']) { CHIPB = 10; bhTap('bhspot', k); } bhTap('bhdone'); }, name);
    await a.bet(10, 'main');
    await a.tap('deal');
    await a.phase('act');
    assert.equal(await a.ev(() => G.sideNet), 10 * (25 + 270 + 100));
    await a.play('S');
    await a.phase('done');
    assert.match(await a.coach(), new RegExp(String.raw`Behind ${name}: \+£10[\s\S]*Played behind ${name}`));
    await a.ev(n => showSeat(n), name);
    assert.match(await a.text('#seatpop'), /Perfect Pairs[\s\S]*Bet behind/);
    assert.ok(await a.ev(() => WALLET) > was);
    await a.ev(() => bhTap('bhnew'));
    await a.ev(n => { G.phase = 'bet'; globalThis.BEHIND = {[n]: 10}; globalThis.BEHSIDE = {[n]: {pp: 5}}; BSTK = [['behind', n, 10]]; SET.bots = ['', '', '', '']; bhPrune(); }, name);
    await a.toast(/£15 behind a player who left/);
    await a.done();
  });

  test('a peeking dealer: blackjack ends the hand at once, otherwise play goes on', async () => {
    for (const [cards, says] of [['T♠A♠9♥K♦', /has blackjack/], ['T♠A♠9♥7♦', null]]) {
      const a = await table({level: 'score'}, {ct_r: {decks: 8, peek: true, h17: false, dbl: 'any', das: true, csm: true}});
      await a.stack(cards);
      await a.bet(10, 'main');
      await a.tap('deal');
      if (says) { await a.phase('done'); assert.match(await a.coach(), says); } else { await a.phase('act'); assert.equal(await a.p.locator('#dcards .back').count(), 1); await a.play('S'); await a.phase('done'); }
      await a.done();
    }
  });

  test("turning the dealer's last card yourself", async () => {
    const a = await table({level: 'score', xrev: 'on', anim: 'fast'});
    await a.stack('T♠6♠9♥T♦2♣9♣');
    await a.bet(10, 'main');
    await a.tap('deal');
    await a.phase('act');
    await a.play('S');
    for (let i = 0; i < 3 && await a.ev(() => G.phase !== 'done'); i++) {
      await a.until(() => REVR || G.phase === 'done');
      await a.ev(() => { if (REVR) document.querySelector('[data-k=reveal]').click(); });
      await a.p.waitForTimeout(400);
    }
    await a.phase('done');
    await a.done();
  });

  test('the coach stops to explain the others, less often when asked', async () => {
    const a = await table({bots: ['bad', '', '', ''], explain: 'all'});
    await a.stack('T♠T♦6♠9♥6♣T♦5♣');
    await a.ev(() => { botAct = () => 'H'; });
    await a.bet(10, 'main');
    await a.tap('deal');
    await a.phase('act');
    await a.play('S');
    await a.phase('pause');
    assert.match(await a.coach(), /has 16 vs dealer 6 and hits[\s\S]*Mistake[\s\S]*Myth buster/);
    assert.match(await a.text('#tpan'), /Mistakes only/);
    await a.p.locator('#tpan [data-k=less]').click();
    await a.phase('done');
    assert.equal(await a.ev(() => SET.explain), 'mistakes');
    await a.done();
  });

  test('a big bet asks; Lower it takes chips off, Keep bet deals', async () => {
    const a = await table();
    await a.stack('T♠7♥9♣T♦4♣');
    await a.bet(100, 'main');
    await a.tap('deal');
    assert.match(await a.coach(), /over 10% of your pot/);
    await a.ev(() => document.querySelector('[data-k=blow]').click());
    assert.deepEqual([await a.ev(() => G.bet), await a.coach()], [50, 'Lowered to £50.']);
    await a.ev(() => { SIDE.pp = 25; G.bet = 100; document.querySelector('#ctl [data-k=deal]').click(); document.querySelector('[data-k=blow]').click(); });
    assert.equal(await a.ev(() => tbT()) <= 50 || /Take some off/.test(await a.coach()), true);
    await a.ev(() => { SIDE.pp = 0; G.bet = 100; render(); document.querySelector('#ctl [data-k=deal]').click(); document.querySelector('[data-k=bbigok]').click(); });
    await a.phase('act');
    await a.done();
  });

  test('tipping the dealer: the pence go, the table glows for one hand, the odds stay', async () => {
    const a = await table({level: 'score'}, {ct_w: 500.75});
    await a.tap('tipk');
    assert.match(await a.text('#tpan'), /Tip the dealer 75p\?[\s\S]*Keep it/);
    await a.tap('tipno');
    assert.equal(await a.ev(() => WALLET), 500.75);
    await a.tap('tipk');
    await a.tap('tip');
    assert.deepEqual(await a.ev(() => [WALLET, GS.tips, FAV, document.body.classList.contains('fav')]), [500, 1, 1, true]);
    assert.match(await a.coach(), /Thanks/);
    await a.ev(() => { tipDealer(); favNext(); favNext(); NAV.g = 'rl'; show(); globalThis.WALLET = 500.5; tipDealer(); });
    assert.match(await a.text('#rmsg'), /Thanks/);
    assert.equal(await a.ev(() => GS.tips), 2, 'no pence, no tip');
    await a.done();
  });

  test('a shoe that is dealt down: a new one is announced, and unplayable bets are refused', async () => {
    const a = await table({level: 'score'}, {ct_r: {decks: 2, peek: false, h17: false, dbl: 'any', das: true, csm: false}});
    await a.ev(() => { SHOE = []; window.said = []; const r = render; globalThis.render = () => { if (G.coach) said.push(G.coach.html);
      r(); }; });
    await a.bet(10, 'main');
    await a.tap('deal');
    await a.until(() => G.phase !== 'busy');
    assert.ok((await a.ev(() => said)).some(t => /New shoe: 2 decks/.test(t)));
    await a.done();
    const b = await table({level: 'score'}, {ct_w: 12});
    await b.bet(100, 'main');
    assert.equal(await b.ev(() => G.bet), 10, 'the biggest chip that fits');
    await b.bet(5, 'main', 'main', 'main');
    assert.match(await b.coach(), /Not enough in the pot for that/);
    await b.done();
  });

  test('a tip hides by itself, and a bet that no longer fits comes off', async () => {
    const a = await table({tiph: '2'});
    await a.bet(5, 'pp');
    await a.p.waitForTimeout(2300);
    assert.equal(await a.ev(() => G.coach), null);
    assert.deepEqual(await a.ev(() => { G.phase = 'done'; G.bet = 40; SIDE.pp = 5; WALLET = 42; bjKeep(); return [G.bet, SIDE.pp]; }), [40, 0]);
    assert.equal(await a.ev(() => { WALLET = 0; G.phase = 'broke'; render(); return document.querySelector('#ctl .pri').textContent; }), 'Practice');
    await a.ev(() => document.querySelector('[data-k=earn]').click());
    assert.equal(await a.ev(() => NAV.v), 'prac');
    await a.done();
  });

  test('a tap on the table hurries the deal, and one on a tip closes it', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'off', anim: 'on', explain: 'off', bots: ['pro', 'bad', '', '']}});
    await a.ev(() => { G.bet = 10; render(); round(); });
    await a.until(() => G.phase === 'busy' && WAITR);
    const t = Date.now();
    await a.ev(() => $('tbl').click());
    await a.until(() => G.phase === 'act' || G.phase === 'done');
    assert.ok(Date.now() - t < 1500);
    await a.ev(() => { G.phase = 'bet'; G.coach = {html: 'A tip'}; render(); });
    assert.match(await a.ev(() => $('bdrop').innerText), /Table[\s\S]*A tip/i);
    await a.ev(() => $('bdrop').click());
    assert.equal(await a.ev(() => G.coach), null);
    await a.done();
  });

  test('out of money: the table closes, and opens again when there is some', async () => {
    const a = await app.open();
    await a.ev(() => { G.bet = 10; SIDE.pp = 5; WALLET = 5; bjPot(); });
    assert.deepEqual(await a.ev(() => [G.phase, G.bet, SIDE.pp]), ['broke', 0, 0]);
    await a.ev(() => { WALLET = 20; bjPot(); });
    assert.equal(await a.ev(() => G.phase), 'bet');
    await a.done();
  });

  test('lost bets go to the dealer one after another, and the bets behind others go with them', async () => {
    const a = await app.open({ct_set: {level: 'score', snd: 'off', anim: 'fast', explain: 'off', ride: 'clear', bots: ['pro', 'bad', '', '']}});
    await a.ev(() => { const n = others().map(o => o.name); G.bet = 10; BEHIND = {[n[0]]: 10, [n[1]]: 10}; globalThis.draw = () => ({r: '10', s: '♠'}); render(); window.paths = 0; const f = offPlay; globalThis.offPlay = (L, ...r) => { if (L.length > 1 && L.every(o => o.who)) globalThis.paths++;
      return f(L, ...r); }; globalThis.userDecide = async () => 'S'; window.fin = finish; globalThis.finish = (was => () => { G.dealer = [{r: '10', s: '♠'}, {r: 'A', s: '♠'}]; return was(); })(finish); round(); });
    await a.until(() => G.phase === 'done' || G.phase === 'bet');
    await a.until(() => paths > 0);
    assert.equal(await a.ev(() => WALLET), 470);
    // one of them wins: that bet stays where it is, the other goes
    await a.ev(() => { SET.ride = 'ride'; G.phase = 'bet'; const n = others().map(o => o.name); G.bet = 10; BEHIND = {[n[0]]: 10, [n[1]]: 10}; finish = () => { G.dealer = [{r: '10', s: '♠'}, {r: '9', s: '♠'}]; G.seats.forEach((s, i) => { s.hands[0].cards = [{r: '10', s: '♠'}, {r: s.name === n[0] ? 'K' : '7', s: '♠'}]; }); return fin(); }; round(); });
    await a.until(() => G.phase === 'done' && GS.hands === 2);
    await a.p.waitForTimeout(500);
    await a.done();
  });

  test('a 16 of many cards against a 10 is a hit, on the chart and from the coach', async () => {
    const a = await table();
    await a.stack('4♠T♦4♥4♦4♣2♦');
    await a.bet(10, 'main'); await a.tap('deal');
    for (const n of [2, 3]) { await a.until(n => G.phase === 'act' && you().hands[0].cards.length === n, n); await a.play('H'); }
    await a.until(() => G.phase === 'act' && you().hands[0].cards.length === 4);
    assert.equal(await a.ev(() => G.best), 'H');
    await a.tap('scard');
    await a.p.waitForTimeout(400);
    assert.deepEqual(await a.ev(() => [document.querySelector('#csbody h4').innerText.replace(/\s+/g, ' '), document.querySelector('#chart td.me').innerText]), ['Your 16 vs 10 Hit', 'H']);
    await a.ev(() => cardsShut());
    await a.play('H');
    await a.until(() => G.phase !== 'busy');
    assert.notEqual(await a.ev(() => G.phase), 'confirm', 'no mistake to ask about');
    assert.equal(await a.ev(() => GS.ok === GS.dec), true);
    await a.done();
  });

  test('why the chart and the best move differ', async () => {
    const a = await app.open();
    const [many, poor, rare, same] = await a.ev(() => {
      const four = {hands: [1, 2, 3, 4]}, one = {hands: [1]}, y = you;
      globalThis.you = () => four; const many = mkHead('P', 'H', true); you = () => one; const poor = mkHead('D', 'H', true); you = y;
      return [many, poor, mkHead('H', 'S', false), mkHead('H', 'H', false)];
    });
    assert.match(many, /Best here is Hit[\s\S]*can’t split now: 4 hands is the limit/);
    assert.match(poor, /can’t double now: not enough in the pot/);
    assert.match(rare, /The chart says Hit; this is a rare exception/);
    assert.equal(same, '<b>Basic strategy says Hit.</b> ');
    await a.done();
  });

  test('the pot stays right in the rare corners of a hand', async () => {
    const a = await table({level: 'score', bots: ['pro', '', '', ''], explain: 'off', anim: 'fast'}, {ct_w: 40});
    const name = await a.ev(() => others()[0].name);
    // their side bet loses, and the hand leaves too little to play on
    await a.stack('T♠9♠9♦7♥5♣T♦');
    await a.ev(n => { botAct = () => 'S'; BEHSIDE = {[n]: {pp: 10}, Nobody: {pp: 0}}; G.bet = 30; render(); round(); }, name);
    await a.phase('act');
    assert.equal(await a.ev(() => G.sideNet), -10);
    await a.play('S');
    await a.phase('broke');
    assert.equal(await a.ev(() => WALLET), 0);
    // nothing is dealt that cannot be paid for, and a new number of decks brings a new shoe
    assert.deepEqual(await a.ev(async () => { G.phase = 'bet'; BEHSIDE = {}; G.bet = 10; await round(); return [G.phase, WALLET]; }), ['bet', 0]);
    await a.ev(() => { WALLET = 100; BEHIND = {}; G.bet = 10; RULES.decks = 2; RULES.csm = false; render(); round(); });
    await a.until(() => SHOEDK === 2 && WALLET === 90);
    await a.done();
  });

  test('a hand ends as a win, a loss, a push or a bust, and the pot follows', async () => {
    const a = await table({level: 'score', explain: 'off'});
    // you, dealer, you, then the next cards in the order they are drawn
    for (const [cards, play, res, pot] of [['T♠T♦T♥9♣', 'S', 'Win', 510], ['T♠T♦8♥9♣', 'S', 'Lose', 490], ['T♠T♦T♥T♣', 'S', 'Push', 500], ['T♠T♦6♥T♣', 'H', 'Bust', 490]]) {
      await a.stack(cards);
      await a.ev(() => { WALLET = 500; G.phase = 'bet'; G.bet = 10; G.res = 0; render(); round(); });
      await a.phase('act');
      await a.play(play);
      await a.phase('done');
      assert.deepEqual(await a.ev(() => [you().hands[0].res, WALLET]), [res, pot], cards);
      assert.equal(/This hand: push/.test(await a.coach()), res === 'Push', cards);
    }
    // no peek: the dealer turns over blackjack after you doubled, and takes both bets
    await a.stack('6♠T♦5♥T♣A♣');
    await a.ev(() => { WALLET = 500; G.phase = 'bet'; G.bet = 10; render(); round(); });
    await a.phase('act');
    await a.play('D');
    await a.phase('done');
    assert.equal(await a.ev(() => WALLET), 480);
    assert.match(await a.coach(), /no-peek rule took your double/);
    await a.done();
  });

  test('a peeking dealer with a ten looks for the ace', async () => {
    const a = await table({level: 'score'}, {ct_r: {decks: 8, peek: true, h17: false, dbl: 'any', das: true, csm: true}});
    await a.stack('T♠K♠9♥A♦');
    await a.bet(10, 'main');
    await a.tap('deal');
    await a.phase('done');
    assert.match(await a.coach(), /has blackjack/);
    await a.done();
  });
});
