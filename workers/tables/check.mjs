// Plays a hand on a running table server with two players, moves the table to roulette by a vote and plays a spin, then leaves. Run: node workers/tables/check.mjs https://…
import '../../rules.js';
const R = globalThis.Rules, headers = { Origin: 'https://danielriddell21.github.io' };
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

function player(id) {
  return new Promise(paid => {
    const w = new WebSocket(table, { headers }), say = m => w.send(JSON.stringify(m));
    let last = '', hand = null;
    w.onopen = () => say({ k: 'join', proto, id: id.repeat(32), name: 'Nova', pot: 100, bots: ['pro', '', '', ''] });
    w.onclose = e => { if (e.code !== 1000 && e.code !== 1005) { fail(`hung up: ${e.code} ${e.reason}`); } };
    w.onmessage = e => {
      const v = JSON.parse(e.data), p = v.players?.find(x => x.n === v.me), h = v.turn && p?.hands[v.turn.h], rl = v.game === 'rl', bet = rl ? { red: 10 } : { main: 10 }, now = [v.game, v.phase, p?.ready, JSON.stringify(p?.bets), v.can, h?.cards.length, !!v.vote?.left, v.vote?.said].join();
      if (v.no) { fail(v.no); }
      if (now === last) { return; }
      last = now;
      if (v.phase === 'pay' && !rl) { hand = p.won; if (v.me === v.host) { say({ k: 'game', v: 'rl' }); } }
      else if (v.vote?.left) { if (!v.vote.said) { say({ k: 'vote', g: v.vote.v, v: true }); } }
      else if (v.phase === 'bet' && hand !== null && !rl) { /* the vote is about to open */ }
      else if (v.phase === 'pay') { paid({ name: p.name, pot: p.pot, won: hand + p.won, players: v.players.length }); say({ k: 'leave' }); }
      else if (v.phase === 'bet' && v.players.length === 3 && !p.ready) { say(Object.keys(p.bets).length ? { k: 'ready' } : { k: 'bet', b: bet }); }
      else if (v.can) { say({ k: 'act', v: 'S', r: v.round, h: v.turn.h, c: h.cards.length }); }
    };
  });
}
const ends = await Promise.all(['a', 'b'].map(player));
if (ends.some(p => p.pot !== 100 + p.won || p.players !== 3)) { fail(JSON.stringify(ends)); }
console.log('It works: two players and a bot played a hand, voted for roulette and played a spin, and both pots add up');
process.exit(0);
