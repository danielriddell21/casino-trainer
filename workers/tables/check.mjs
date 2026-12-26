// Plays one round on a running table server with two players, then leaves. Run: node workers/tables/check.mjs https://…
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
    let last = '';
    w.onopen = () => say({ k: 'join', proto, id: id.repeat(32), name: 'Nova', pot: 100, bots: ['pro', '', '', ''] });
    w.onclose = e => { if (e.code !== 1000 && e.code !== 1005) { fail(`hung up: ${e.code} ${e.reason}`); } };
    w.onmessage = e => {
      const v = JSON.parse(e.data), p = v.players?.find(x => x.n === v.me), h = v.turn && p?.hands[v.turn.h], now = [v.phase, p?.ready, p?.bets.main, v.can, h?.cards.length].join();
      if (v.no) { fail(v.no); }
      if (now === last) { return; }
      last = now;
      if (v.phase === 'pay') { paid({ name: p.name, pot: p.pot, won: p.won, players: v.players.length }); say({ k: 'leave' }); }
      else if (v.phase === 'bet' && v.players.length === 3 && !p.ready) { say(p.bets.main ? { k: 'ready' } : { k: 'bet', b: { main: 10 } }); }
      else if (v.can) { say({ k: 'act', v: 'S', r: v.round, h: v.turn.h, c: h.cards.length }); }
    };
  });
}
const ends = await Promise.all(['a', 'b'].map(player));
if (ends.some(p => p.pot !== 100 + p.won || p.players !== 3)) { fail(JSON.stringify(ends)); }
console.log('It works: two players and a bot played a round, and both pots add up');
process.exit(0);
