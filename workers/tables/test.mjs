// The shared table, without Cloudflare: the room's rules, then the Worker around it with stand-ins for its connections.
// Run: node --test workers/tables/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../packages/rules/rules.js';
import { Room, TIME, GUESTS } from './room.js';

const POT = 1e6, rnd = n => Math.floor(Math.random() * n), NONE = ['', '', '', ''];
const ask = (r, id, m, now = 0) => r.ask(id, m, now);
const table = (n, { game = 'bj', bots = NONE, pot = POT } = {}) => {
  const r = new Room(rnd);
  for (let i = 0; i < n; i++) { assert.equal(ask(r, 'p' + i, { k: 'join', name: R.NAMES[i], pot, bots }), ''); }
  assert.equal(ask(r, 'p0', { k: 'game', v: game }), '');
  for (let i = 1; i < n; i++) { if (r.vote) { assert.equal(ask(r, 'p' + i, { k: 'vote', g: game, v: true }), ''); } }
  assert.equal(r.game, game); return r;
};
const BET = { main: 10 };
const go = (r, ids, b = BET, now = 0) => ids.forEach(id => { if (b) { assert.equal(ask(r, id, { k: 'bet', b }, now), ''); } assert.equal(ask(r, id, { k: 'ready' }, now), ''); });
const act = (r, v, now = 0) => ask(r, r.at(r.turn.n).id, { k: 'act', v, r: r.round, h: r.turn.h, c: r.hand().cards.length }, now);
const names = r => r.players.map(p => p.name).join();
const cards = s => s.split(' ').map(x => ({ r: x.slice(0, -1), s: x.slice(-1) }));
const stack = (r, s) => { r.draw = (q => () => q.shift())(cards(s)); };

test('10,000 blackjack rounds: the money always adds up and no round sticks', () => {
  const r = table(5); let now = 0;
  for (let i = 0; i < 10000; i++) {
    const pots = r.players.map(p => p.pot), ids = r.players.map(p => p.id);
    const back = [...new Array(5).keys()].map(j => 'b' + r.players[(j + 1) % 5].n + '.');
    ids.forEach((id, j) => go(r, [id], i % 3 ? { main: 10 } : { main: 25, pp: 5, t3: 5, top: 10, [back[j] + 'main']: 15, [back[j] + 'pp']: 5 }, now));
    let g = 0;
    while (r.phase === 'act') { assert.ok(g++ < 200); const o = Object.keys(r.moves()); assert.equal(act(r, o[rnd(o.length)], ++now), ''); }
    assert.equal(r.phase, 'pay');
    r.players.forEach((p, j) => { assert.equal(p.pot, pots[j] + p.won); assert.ok(p.pot >= 0 && p.hands.length <= 4); });
    assert.ok(r.shoe.length > 0); now = r.due; assert.ok(r.tick(now));
  }
});
test('hands pay as in Play', () => {
  const r = table(2); stack(r, 'A♠ 8♠ 6♥ K♠ 8♥ 3♦ 5♣ 2♦ 9♣ 10♥ 10♦ 10♣');
  go(r, ['p0', 'p1']); // p0: blackjack. p1: 8,8 against 6, split: 8,3 and 8,2, both doubled
  assert.equal(r.turn.n, 2); assert.equal(act(r, 'P'), ''); assert.deepEqual(r.hand().cards.map(c => c.r).join(), '8,3');
  assert.equal(act(r, 'D'), ''); assert.equal(act(r, 'D'), ''); // 8,3,5 = 16 and 8,2,9 = 19; the dealer: 6,10,10
  assert.deepEqual([r.phase, r.get('p0').won, r.get('p1').won, r.dealer.length], ['pay', 15, 40, 3]);
});
test('side bets are paid on the deal, once', () => {
  const r = table(1); stack(r, '7♠ 9♦ 7♠ 10♦ 8♦'); go(r, ['p0'], { main: 10, pp: 5, t3: 5 });
  const p = r.get('p0'); assert.deepEqual(p.side, { pp: 'Perfect pair', t3: '' }); assert.equal(p.won, 120); assert.equal(p.pot, POT - 20 + 130);
  assert.equal(act(r, 'S'), ''); assert.equal(p.pot, POT + p.won);
});
test('bets behind follow the first hand, never double, and come back if that player sits out or leaves', () => {
  const back = { 'b1.main': 10, 'b1.pp': 5 };
  // p1 only bets behind p0, who doubles 11 and wins
  let r = table(2); stack(r, '6♠ 10♦ 6♠ 10♣ 8♦'); go(r, ['p1'], back); go(r, ['p0']); const p = r.get('p1');
  assert.deepEqual([p.hands.length, p.side, p.pot], [0, { 'b1.pp': 'Perfect pair' }, POT - 15 + 130]);
  assert.equal(act(r, 'S'), ''); assert.deepEqual([r.phase, p.won], ['pay', 125 - 10]);
  r = table(2); stack(r, '6♠ 10♦ 5♥ 10♣ 7♦'); go(r, ['p1'], back); go(r, ['p0']); assert.equal(act(r, 'D'), ''); assert.deepEqual([r.get('p0').won, r.get('p1').won], [20, 10 - 5]);
  // the player it was on sits out, or goes in the middle of the hand
  r = table(2, { bots: ['pro', '', '', ''] }); go(r, ['p1'], back); go(r, ['p0'], null); assert.deepEqual([r.get('p1').pot, r.get('p1').bets], [POT, {}]);
  r = table(3); stack(r, '6♠ 9♠ 10♦ 5♥ 9♥ 10♣ 7♦ 8♦'); go(r, ['p1'], { 'b1.main': 10 }); go(r, ['p2'], BET); go(r, ['p0']); assert.equal(ask(r, 'p0', { k: 'leave' }), ''); assert.equal(act(r, 'S'), ''); assert.equal(r.get('p1').pot, POT);
  r = table(2); for (const b of [{ 'b1.x': 10 }, { 'b.main': 10 }, { 'b1.main': -5 }, { b1: 10 }]) { assert.equal(ask(r, 'p1', { k: 'bet', b }), 'not a bet'); }
  assert.equal(ask(r, 'p1', { k: 'bet', b: { 'b2.main': 10, 'b9.pp': 5 } }), ''); assert.equal(ask(r, 'p1', { k: 'ready' }), ''); assert.equal(r.short(r.get('p1')), false); go(r, ['p0']); assert.equal(r.get('p1').pot, POT, 'nobody bets behind themselves or an empty seat');
});
test('pins are short names from a phone, three at most', () => {
  const r = table(1), of = v => { ask(r, 'p0', { k: 'pins', v }); return r.get('p0').pins; };
  assert.deepEqual(of(['bSharp', 't3', 'bChart 25%', 'bNatural']), ['bSharp', 't3', 'bChart 25%']); assert.deepEqual(of(['<img>', 'b<b>', 5, null]), []); assert.deepEqual(of('bSharp'), []);
});
test('roulette pays as in Play', () => {
  const r = table(3, { game: 'rl' }); r.rnd = () => 0; const b = { red: 10, n0: 2, 'm0-1-2': 3 };
  assert.equal(ask(r, 'p1', { k: 'bet', b }), ''); go(r, ['p0', 'p1', 'p2'], null); assert.equal(r.phase, 'spin'); assert.equal(r.get('p1').pot, POT - 15);
  r.tick(r.due); assert.equal(r.get('p1').won, R.retFor(b, 0, true) - 15); assert.equal(r.get('p1').won, 5 + 72 + 36 - 15); assert.deepEqual(r.spins, [0]);
  const s = table(1, { game: 'rl', bots: ['pro', 'avg', 'bad', ''] }), bets = () => JSON.stringify(s.players.filter(p => p.bot).map(p => p.bets)), was = bets();
  assert.ok(s.players.every(p => !p.bot || (Object.keys(p.bets).length && !s.short(p)))); ask(s, 'p1', { k: 'join', pot: 100 }); assert.equal(bets(), was, 'bots keep their bets when somebody sits down');
  go(s, ['p0', 'p1'], null); s.tick(s.due); for (const p of s.players) { assert.equal(p.won, R.retFor(p.bets, s.n, true) - Object.values(p.bets).reduce((m, a) => m + a, 0)); }
});
test('the host is first; friends take empty seats, then a bot\'s, and the bot comes back', () => {
  const r = table(1, { bots: ['pro', '', 'bad', ''] }); assert.equal(names(r), 'Ace,Rob,Priya');
  for (const [i, now] of [[1, 'Ace,Rob,Priya,Blaze'], [2, 'Ace,Rob,Priya,Blaze,Dice'], [3, 'Ace,Rob,Duke,Blaze,Dice'], [4, 'Ace,Flash,Duke,Blaze,Dice']]) { ask(r, 'p' + i, { k: 'join', name: R.NAMES[i], pot: 100 }); assert.equal(names(r), now); }
  assert.equal(r.players.length, GUESTS + 1); assert.equal(ask(r, 'x', { k: 'join' }), 'table full');
  ask(r, 'p3', { k: 'leave' }); assert.equal(names(r), 'Ace,Flash,Priya,Blaze,Dice');
  ask(r, 'p0', { k: 'leave' }); assert.equal(names(r), 'Blaze,Flash,Priya,Dice', 'the next host moves to the front');
  assert.equal(ask(r, 'p2', { k: 'bots', v: NONE }), 'only the host can do that'); assert.equal(ask(r, 'p1', { k: 'bots', v: ['', 'avg', '', 'x'] }), ''); assert.equal(names(r), 'Blaze,Flash,Priya,Dice', 'a list that is not bots changes nothing');
  assert.equal(ask(r, 'p1', { k: 'bots', v: ['avg', 'avg', '', ''] }), ''); assert.equal(names(r), 'Blaze,Flash,Dave,Sophie,Dice');
  ask(r, 'p1', { k: 'game', v: 'rl' }); for (const id of ['p2', 'p4']) { ask(r, id, { k: 'vote', g: 'rl', v: true }); } assert.equal(r.game, 'rl'); assert.equal(names(r), 'Blaze,Flash,Dave,Sophie,Dice', 'the same players at roulette');
});
test('the table wears the host\'s card backs, colour and felt; the rest stays each player\'s own', () => {
  const r = new Room(rnd), look = (felt, chips) => ({ cb: 'blue', felt, fd: 'plain', chips, evil: 'x', frame: '<b>' });
  ask(r, 'a', { k: 'join', name: 'Ace', pot: 100, c2: '#1f9aa0', look: look('navy', 'neon') }); ask(r, 'b', { k: 'join', name: 'Nova', pot: 100, c2: 'red', look: look('wine', 'noir') });
  const v = r.view('b', 0); assert.deepEqual(v.look, { cb: 'blue', felt: 'navy', fd: 'plain' });
  assert.deepEqual(v.players.map(p => [p.look.chips, p.look.frame, p.look.evil, p.c2]), [['neon', undefined, undefined, '#1f9aa0'], ['noir', undefined, undefined, '']]);
  ask(r, 'a', { k: 'leave' }); assert.equal(r.view('b', 0).look.felt, 'wine');
});
const say = (r, id, v, now = 0) => ask(r, id, { k: 'vote', g: r.vote?.v, v }, now), want = (r, now = 0, v = 'rl') => ask(r, 'p0', { k: 'game', v }, now);
test('changing game: more than half have to say yes, the host counts, bots do not', () => {
  const two = table(2, { bots: ['pro', 'avg', '', ''] }); go(two, ['p1']); assert.equal(want(two), ''); assert.equal(two.game, 'bj');
  assert.deepEqual(two.view('p1', 5000).vote, { v: 'rl', left: TIME.vote - 5000, yes: 1, all: 2, said: false }); assert.equal(two.view('p0', 0).vote.said, true);
  assert.equal(say(two, 'p1', true), ''); assert.deepEqual([two.game, two.vote, two.phase, two.get('p1').bets, two.get('p1').ready, two.get('p1').pot], ['rl', null, 'bet', {}, false, POT], 'bets come off');
  assert.ok(two.players.filter(p => p.bot).every(p => p.game === 'rl'));
  const four = table(4); want(four); say(four, 'p1', true); assert.equal(four.game, 'bj', 'half is not enough'); say(four, 'p1', true); assert.equal(four.game, 'bj', 'one answer each'); say(four, 'p2', false); assert.ok(four.vote); say(four, 'p3', true); assert.equal(four.game, 'rl');
  const no = table(4); want(no, 1000); say(no, 'p1', false, 1000); assert.ok(no.vote); say(no, 'p2', false, 2000); assert.deepEqual([no.game, no.vote], ['bj', null], 'it can no longer pass');
  assert.equal(want(no, 3000), 'they just said no'); assert.equal(want(no, 2000 + TIME.calm), ''); assert.ok(no.vote);
  const solo = table(1, { bots: ['pro', '', '', ''] }); want(solo); assert.equal(solo.game, 'rl', 'nobody to ask');
  assert.equal(ask(two, 'p1', { k: 'game', v: 'bj' }), 'only the host can do that'); assert.equal(want(two, 0, 'poker'), 'unknown');
});
test('no answer is a no, and the host can take the question back', () => {
  const r = table(2); want(r, 20000); assert.equal(r.wake, 20000 + TIME.vote); go(r, ['p0', 'p1'], BET, 21000); assert.equal(r.phase, 'bet', 'nothing is dealt while people decide');
  assert.equal(r.tick(r.wake - 1), false); const end = r.wake; assert.ok(r.tick(end)); assert.deepEqual([r.vote, r.game, r.phase === 'bet'], [null, 'bj', false], 'both were ready');
  const c = table(3); want(c, 1000); assert.equal(ask(c, 'p1', { k: 'stay' }, 1000), 'only the host can do that'); assert.equal(ask(c, 'p0', { k: 'stay' }, 2000), ''); assert.equal(c.vote, null); assert.equal(say(c, 'p1', true), 'the vote is over');
  assert.equal(want(c, 3000), '', 'they can ask again at once'); assert.equal(ask(c, 'p1', { k: 'vote', g: 'bj', v: true }), 'the vote is over', 'an answer to another question');
  ask(c, 'p0', { k: 'leave' }, 4000); assert.equal(c.vote, null, 'the question leaves with the host');
});
test('a vote asked for in a hand opens when the hand is over', () => {
  const r = table(2); go(r, ['p0', 'p1']); if (r.phase === 'act') { want(r); assert.deepEqual(r.view('p1', 0).vote, { v: 'rl', soon: true }); assert.equal(say(r, 'p1', true), 'the vote is over'); while (r.phase === 'act') { act(r, 'S'); } } else { want(r); }
  assert.equal(r.vote.end, 0); assert.equal(r.wake, r.due); const now = r.due; r.tick(now); assert.equal(r.phase, 'bet'); assert.equal(r.vote.end, now + TIME.vote); say(r, 'p1', true, now); assert.equal(r.game, 'rl');
});
test('people who are away have no say, but dropping off is never a yes', () => {
  const r = table(3); r.link('p2', false, 1000); const t = 1000 + TIME.grace; want(r, t); assert.equal(r.view('p1', t).vote.all, 2); say(r, 'p1', true, t); assert.equal(r.game, 'rl');
  const d = table(2); want(d, 1000); d.link('p1', false, 2000); assert.equal(d.game, 'bj'); d.tick(d.wake); assert.equal(d.game, 'bj');
  const j = table(2); j.link('p1', false, 1000); want(j, 2000); assert.equal(j.game, 'bj', 'only just dropped off');
});
test('the wheel spins by itself after the time to bet, and chips under the minimum come off', () => {
  const r = table(2, { game: 'rl' }); assert.equal(r.due, TIME.bet); ask(r, 'p0', { k: 'bet', b: { red: 5, n7: 2 } });
  r.tick(r.due); assert.equal(r.phase, 'spin'); assert.deepEqual([r.get('p0').bets, r.get('p1').bets, r.get('p0').pot], [{ n7: 2 }, {}, POT - 2]);
  let now = r.due; r.tick(now); assert.equal(r.phase, 'pay'); now = r.due; r.tick(now); assert.equal(r.due, now + TIME.bet); r.tick(r.due); assert.equal(r.round, 2, 'nobody bet, and it still spins');
  while (r.phase !== 'bet') { now = r.due; r.tick(now); } r.link('p0', false, now); r.link('p1', false, now); const n = r.round; r.tick(r.due); assert.equal(r.round, n, 'not to an empty room');
  const one = table(1); assert.equal(one.due, TIME.bet, 'a shared table keeps its own time, even before friends arrive');
});
test('sitting out: the others play on without you', () => {
  const r = table(2); assert.equal(ask(r, 'p0', { k: 'ready' }), ''); go(r, ['p1']);
  while (r.phase === 'act') { act(r, 'S'); } assert.deepEqual([r.phase, r.get('p0').hands.length, r.get('p0').pot], ['pay', 0, POT]);
  const s = table(1); go(s, ['p0'], null); assert.equal(s.phase, 'bet', 'nobody to watch');
  const b = table(1, { bots: ['pro', '', '', ''] }); go(b, ['p0'], null); assert.ok(b.round === 1 && b.at(-1).hands.length > 0);
});
test('the table waits a moment for someone who has just dropped off, but only once', () => {
  const r = table(3); go(r, ['p0'], BET, 1000); r.link('p1', false, 2000);
  assert.equal(r.phase, 'bet'); assert.equal(r.due, TIME.bet, 'p2 is here and still betting');
  go(r, ['p2'], BET, 3000); assert.equal(r.phase, 'bet'); assert.equal(r.due, 2000 + TIME.grace);
  r.link('p1', true, 5000); assert.equal(r.due, TIME.bet, 'back in time: the full time to bet again');
  go(r, ['p1'], BET, 6000); assert.equal(r.phase, 'act'); assert.equal(r.at(2).bets.main, 10);
  // gone for good: one wait, then the table plays on
  const q = table(2); go(q, ['p0'], BET, 1000); q.link('p1', false, 2000); assert.equal(q.tick(2000 + TIME.grace - 1), false);
  assert.ok(q.tick(2000 + TIME.grace)); assert.notEqual(q.phase, 'bet');
  let now = 2000 + TIME.grace; while (q.phase !== 'bet') { now = q.due; q.tick(now); }
  go(q, ['p0'], BET, now + 500); assert.notEqual(q.phase, 'bet', 'no wait in the next round');
  // the wait never runs past the time to bet
  const e = table(2); go(e, ['p0'], BET, 1000); e.link('p1', false, TIME.bet - 1000); assert.equal(e.due, TIME.bet);
});

test('a dropped phone never holds up the table, and gets its seat back', () => {
  const r = table(3); stack(r, '10♠ 10♥ 9♠ 6♥ 2♠ 2♥ 3♠ 10♣ 10♦ 10♠ 10♥'); go(r, ['p0', 'p1', 'p2']); assert.equal(act(r, 'S'), '');
  r.link('p1', false, 100); assert.equal(r.due, 100 + TIME.grace); assert.equal(r.tick(200), false); assert.ok(r.tick(r.due)); assert.equal(r.turn.n, 3);
  ask(r, 'p1', { k: 'join' }, 5000); assert.equal(r.get('p1').on, true); assert.equal(r.players.length, 3);
  r.link('p1', false, 6000); act(r, 'S', 6000); assert.equal(r.phase, 'pay'); r.tick(r.due); assert.equal(r.players.length, 3, 'the seat is kept');
  r.link('p0', false, 7000); r.link('p2', false, 7000); let g = 0; while (!r.over()) { assert.ok(++g < 20); r.tick(r.due); } assert.equal(r.players.length, 0, 'and given up in the end');
});
test('cheating and double taps are refused, and nobody sees the shoe or an ID', () => {
  const r = table(2, { pot: 100 }); assert.equal(ask(r, 'p1', { k: 'game', v: 'rl' }), 'only the host can do that'); assert.equal(ask(r, 'zz', { k: 'ready' }), 'not at this table');
  for (const b of [{ main: -10 }, { main: 1.5 }, { main: '10' }, { main: Number.NaN }, { red: 10 }, { constructor: 10 }, { main: 1e30 }]) { assert.equal(ask(r, 'p0', { k: 'bet', b }), 'not a bet'); }
  assert.equal(ask(r, 'p0', { k: 'bet', b: { main: 105 } }), 'not enough chips'); assert.equal(ask(r, 'p0', { k: 'bet', b: { pp: 5 } }), ''); assert.equal(ask(r, 'p0', { k: 'ready' }), 'below the minimum');
  for (const m of [null, {}, { k: 'constructor' }, { k: 5 }, { k: 'open' }]) { assert.equal(ask(r, 'p0', m), 'unknown'); }
  stack(r, '10♠ 2♠ 5♠ 2♥ 2♦ 3♦ 4♦ 10♦ 10♣'); go(r, ['p0', 'p1']);
  assert.equal(ask(r, 'p1', { k: 'act', v: 'H', r: 1, h: 0, c: 2 }), 'not your turn'); assert.equal(act(r, 'x'), 'not allowed'); assert.equal(act(r, 'constructor'), 'not allowed');
  const m = { k: 'act', v: 'H', r: 1, h: 0, c: 2 }; assert.equal(ask(r, 'p0', m), ''); assert.equal(ask(r, 'p0', m), 'too late');
  assert.doesNotMatch(JSON.stringify(r.view('p1', 0)), /shoe|"id"|p0/);
  const s = table(1, { game: 'rl' }); for (const k of ['n37', 'n-1', 'm1-1', 'm1-2-3-4-5', 'toString', 'main', 'n']) { assert.equal(ask(s, 'p0', { k: 'bet', b: { [k]: 10 } }), 'not a bet', k); }
});
test('names come from the list, and two the same are told apart', () => {
  const r = new Room(rnd); for (const [i, n] of ['Nova', 'Nova', '<img>', 'Nova'].entries()) { ask(r, 'p' + i, { k: 'join', name: n, pot: 1 }); } assert.equal(names(r), 'Nova,Nova 3,Nova 2,Player');
});
test('300 rounds with four bots play out on the clock, saved and loaded each time', () => {
  let r = table(1, { bots: ['pro', 'avg', 'bad', 'avg'] }), now = 0;
  for (let i = 0; i < 300; i++) {
    go(r, ['p0'], { main: 10 }, now); r = new Room(rnd, structuredClone(r.save()));
    while (r.phase === 'act') { if (r.turn.n > 0) { act(r, 'S', now); } else { now = r.due; r.tick(now); } }
    assert.equal(r.phase, 'pay'); now = r.due; r.tick(now);
  }
});

// ---------- the Worker, with stand-ins for Cloudflare
globalThis.WebSocketRequestResponsePair = class {};
class Sock { got = []; att = null; send(x) { this.got.push(JSON.parse(x)); } close(c) { this.bye ??= c; } serializeAttachment(a) { this.att = a; } deserializeAttachment() { return this.att; } get last() { return this.got.at(-1); } }
const { Table, default: worker } = await import('./worker.js');
async function server() {
  const kv = new Map(), socks = [], state = { setWebSocketAutoResponse() {}, blockConcurrencyWhile: f => f(), getWebSockets: () => socks.filter(s => !s.bye), storage: { alarms: 0, get: async k => structuredClone(kv.get(k)), put: async (k, v) => { kv.set(k, structuredClone(v)); }, setAlarm: async () => { state.storage.alarms++; }, deleteAll: async () => kv.clear() } };
  const t = new Table(state), join = async (i, x = {}) => { const s = new Sock(); socks.push(s); await t.webSocketMessage(s, JSON.stringify({ k: 'join', proto: R.PROTO, id: String(i).repeat(32), name: 'Nova', pot: 100, ...x })); return s; };
  return { t, kv, state, join };
}
test('an old app is told to update, a full or missing table says so, and a second screen takes over', async () => {
  const { t, join, state } = await server(); assert.equal((await join(1)).bye, 4004);
  assert.equal((await t.fetch(new Request('https://table/make'))).status, 200); assert.equal((await t.fetch(new Request('https://table/make'))).status, 409);
  assert.equal((await join(1, { proto: R.PROTO - 1 })).bye, 4002); assert.equal((await join(1, { id: 'short' })).bye, 4001);
  const a = await join(1), b = await join(2); assert.equal(a.last.players.length, 2); assert.deepEqual([a.last.me, b.last.me, b.last.host], [1, 2, 1]);
  const a2 = await join(1); assert.equal(a.bye, 4000); await t.webSocketClose(a); assert.equal(a2.last.players[0].on, true, 'the old screen closing does not mark them away');
  const s = new Sock(); await t.webSocketMessage(s, '{"k":"ready"}'); assert.equal(s.last.no, 'join first'); await t.webSocketMessage(b, 'x'); assert.equal(b.last.no, 'unknown');
  const n = state.storage.alarms; await t.webSocketMessage(a2, '{"k":"bet","b":{"main":10}}'); assert.equal(state.storage.alarms, n, 'a bet does not touch the timer');
  await t.webSocketMessage(b, '{"k":"leave"}'); assert.equal(b.bye, 1000); assert.equal(a2.last.players.length, 1);
});
test('a table wakes up where it was, and an empty one is wiped', async () => {
  const { t, kv, state, join } = await server(); await t.fetch(new Request('https://table/make')); const a = await join(1); const again = new Table(state); await Promise.resolve();
  await again.webSocketMessage(a, '{"k":"bet","b":{"main":10}}'); assert.equal(a.last.players[0].bets.main, 10);
  await again.webSocketMessage(a, '{"k":"leave"}'); again.room.due = 1; await again.alarm(); assert.equal(kv.size, 0);
});
test('a message that changes nothing is not saved or passed on, and nobody can flood a table', async () => {
  const { t, state, join } = await server(); await t.fetch(new Request('https://table/make')); const a = await join(1), b = await join(2);
  let saves = 0; const put = state.storage.put; state.storage.put = (...x) => { saves++; return put(...x); };
  const say = (s, m) => t.webSocketMessage(s, JSON.stringify(m)), clock = Date.now; let now = clock(); Date.now = () => now;
  try {
    await say(a, { k: 'bet', b: { main: 10 } }); assert.equal(saves, 1);
    const heard = b.got.length; await say(a, { k: 'bet', b: { main: 10 } });
    assert.deepEqual([saves, b.got.length, a.last.players[0].bets.main], [1, heard, 10], 'only the one who asked hears back');
    now += 200000;
    for (let i = 0; i < 500; i++) { await say(a, { k: 'bet', b: { main: 10 + 5 * (i % 2) } }); }
    assert.deepEqual([a.last.no, saves], ['slow down', 200]);
    await say(b, { k: 'bet', b: { main: 20 } }); assert.equal(b.last.players.find(p => p.n === 2).bets.main, 20, 'one player never slows another');
    const again = await join(1); await say(again, { k: 'bet', b: { main: 30 } }); assert.equal(again.last.no, 'slow down', 'connecting again does not help');
    now += 1000; await say(again, { k: 'bet', b: { main: 30 } }); assert.equal(again.last.players[0].bets.main, 30, 'one more each second');
    await say(again, { k: 'ready' }); assert.equal(again.last.players[0].ready, true, 'being ready always gets through');
  } finally { Date.now = clock; }
});
test('only the app\'s own address gets in', async () => {
  const seen = [], keys = [], env = { MAKES: { limit: async ({ key }) => ({ success: keys.push(key) < 3 }) }, TABLES: { idFromName: c => c, get: c => ({ fetch: async q => { seen.push(c, new URL(q.url).pathname); return new Response(''); } }) } };
  const call = (p, o = {}, method = 'GET') => worker.fetch(new Request('https://t.example' + p, { method, headers: { Origin: 'https://danielriddell21.github.io', ...o } }), env);
  assert.equal((await call('/t/new', { Origin: 'https://evil.example' }, 'POST')).status, 403); assert.equal((await call('/t/new')).status, 405); assert.equal((await call('/make')).status, 404);
  const r = await (await call('/t/new', {}, 'POST')).json(); assert.match(r.code, /^[B-Z2-9]{5}$/); assert.deepEqual(seen, [r.code, '/make']);
  assert.equal((await call('/t/new', { 'CF-Connecting-IP': '192.0.2.1' }, 'POST')).status, 200); const many = await call('/t/new', {}, 'POST'); assert.equal(many.status, 429); assert.ok(many.headers.get('Access-Control-Allow-Origin'), 'so the app can read it'); assert.equal(keys[1], '192.0.2.1');
  assert.equal((await call('/t/ABCDE', { Upgrade: 'websocket' })).status, 400); assert.equal((await call('/t/' + r.code)).status, 400);
});
test('a real connection: accepted, refused when the table is full, closed when it does not exist', async () => {
  const { t, state, join } = await server(), taken = [], pair = globalThis.WebSocketPair, Res = globalThis.Response;
  globalThis.WebSocketPair = class { constructor() { this[0] = new Sock(); this[1] = new Sock(); } };
  globalThis.Response = class extends Res { constructor(b, o = {}) { super(b, { ...o, status: o.status === 101 ? 200 : o.status }); this.real = o.status; } }; // Node has no 101
  try {
    state.acceptWebSocket = s => taken.push(s); const connect = () => t.fetch(new Request('https://table/K7PQM'));
    assert.equal((await connect()).real, 101); assert.equal(taken[0].bye, 4004);
    await t.fetch(new Request('https://table/make')); await connect(); assert.equal(taken[1].bye, undefined);
    state.getWebSockets = () => new Array(12).fill(new Sock()); assert.equal((await connect()).real, 429);
  } finally { globalThis.WebSocketPair = pair; globalThis.Response = Res; }
  assert.ok(join);
});
test('a broken line marks the player away, a sixth friend is turned down, and closing tells who is left', async () => {
  const { t, join } = await server(); await t.alarm(); await t.fetch(new Request('https://table/make'));
  const L = []; for (let i = 1; i <= 5; i++) { L.push(await join(i)); }
  assert.equal((await join(6)).bye, 4001);
  await t.webSocketError(L[1]); assert.equal(L[0].last.players.find(p => p.n === 2).on, false);
  await t.webSocketClose(new Sock()); // somebody who never joined
  L[0].send = () => { throw new Error('closing'); }; await t.webSocketMessage(L[2], '{"k":"bet","b":{"main":10}}'); assert.equal(L[2].last.players.find(p => p.n === 3).bets.main, 10, 'one dead line does not stop the rest');
  t.room.over = () => true; t.room.due = 0; await t.alarm(); assert.equal(L[2].bye, 4004);
});
test('codes: five tries, then it gives up; joining goes to the table with that code', async () => {
  let made = 0, went = ''; const env = { MAKES: { limit: async () => ({ success: true }) }, TABLES: { idFromName: c => c, get: c => ({ fetch: async q => { if (q.url.endsWith('/make')) { made++; return new Response('', { status: 409 }); } went = c; return new Response('in'); } }) } };
  const call = (p, o, method = 'GET') => worker.fetch(new Request('https://t.example' + p, { method, headers: { Origin: 'https://danielriddell21.github.io', ...o } }), env);
  assert.equal((await call('/t/new', {}, 'POST')).status, 503); assert.equal(made, 5);
  assert.equal(await (await call('/t/K7PQM', { Upgrade: 'websocket' })).text(), 'in'); assert.equal(went, 'K7PQM');
});
test('side bets come off with a hand under the minimum, and the bots wait for the round', () => {
  const r = table(2); assert.equal(ask(r, 'p0', { k: 'bet', b: { main: 2, pp: 5 } }), ''); assert.equal(ask(r, 'p1', { k: 'bet', b: { main: 10 } }), '');
  r.trim(r.get('p0')); assert.deepEqual(r.get('p0').bets, {}); assert.deepEqual(r.moves(), {});
  assert.equal(ask(r, 'p0', { k: 'bet' }), ''); go(r, ['p0', 'p1']); if (r.phase !== 'bet') { assert.equal(ask(r, 'p0', { k: 'bots', v: NONE }), 'finish this round first'); }
});
