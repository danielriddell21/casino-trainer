// Plays a hand on a running table server with two players, moves the table to roulette by a vote and plays a spin, then leaves. Run: node workers/tables/check.mjs https://…
import * as R from '../../packages/rules/rules.js';
const headers = { Origin: 'https://danielriddell21.github.io' };
const fail = why => { console.error('Failed: ' + String(why).replace(/[\r\n]+/g, ' ')); process.exit(1); };
// only our own server, or one on this computer
const base = /^(https:\/\/casino-trainer-tables\.[a-z0-9-]+\.workers\.dev|http:\/\/(127\.0\.0\.1|localhost):\d+)$/.exec(process.argv[2])?.[1];
if (!base) { fail('not a table server address'); }
setTimeout(() => fail('no answer after 60 seconds'), 60000);

const other = await fetch(base + '/t/new', { method: 'POST', headers: { Origin: 'https://example.com' } });
if (other.status !== 403) { fail('another site got in: ' + other.status); }
const made = await fetch(base + '/t/new', { method: 'POST', headers });
if (!made.ok) { fail('no table: ' + made.status); }
const { code: said, proto } = await made.json(), code = /^[A-Z2-9]{5}$/.exec(said)?.[0];
if (!code) { fail('a strange table code'); }
if (proto !== R.PROTO) { fail(`version ${proto}, not ${R.PROTO}`); }
const table = new URL('/t/' + encodeURIComponent(code), base.replace('http', 'ws'));

// what a player says to this view: a hand of blackjack, a yes to roulette, then one spin
function answer(v, p) {
  const h = v.turn && p.hands[v.turn.h], rl = v.game === 'rl';
  if (v.vote?.left) { return v.vote.said ? null : { k: 'vote', g: v.vote.v, v: true }; }
  if (v.phase === 'pay') { return !rl && v.me === v.host ? { k: 'game', v: 'rl' } : null; }
  if (v.can) { return { k: 'act', v: 'S', r: v.round, h: v.turn.h, c: h.cards.length }; }
  if (v.phase !== 'bet' || p.ready || v.players.length !== 3 || (!rl && v.round)) { return null; }
  if (Object.keys(p.bets).length) { return { k: 'ready' }; }
  // at blackjack each also bets behind the other
  return { k: 'bet', b: rl ? { red: 10 } : { main: 10, [`b${v.players.find(x => !x.bot && x.n !== v.me).n}.main`]: 10 } };
}
function player(id) {
  return new Promise(paid => {
    const w = new WebSocket(table, { headers }), say = m => w.send(JSON.stringify(m)), won = {};
    let last = '';
    w.onopen = () => say({ k: 'join', proto, id: id.repeat(32), name: 'Nova', pot: 100, bots: ['pro', '', '', ''] });
    w.onclose = e => { if (e.code !== 1000 && e.code !== 1005) { fail(`hung up: ${e.code} ${e.reason}`); } };
    w.onmessage = e => {
      const v = JSON.parse(e.data);
      if (v.no) { fail(v.no); }
      const p = v.players.find(x => x.n === v.me), m = answer(v, p), next = JSON.stringify([m, v.game, v.phase]);
      if (v.phase === 'pay') { won[v.game] = p.won; }
      if (won.rl !== undefined) { paid({ pot: p.pot, won: won.bj + won.rl, players: v.players.length }); say({ k: 'leave' }); return; }
      if (m && next !== last) { say(m); }
      last = next;
    };
  });
}
const ends = await Promise.all(['a', 'b'].map(player));
if (ends.some(p => p.pot !== 100 + p.won || p.players !== 3)) { fail(JSON.stringify(ends)); }
console.log('It works: two players and a bot played a hand, with bets behind each other, voted for roulette and played a spin, and both pots add up');
process.exit(0);
