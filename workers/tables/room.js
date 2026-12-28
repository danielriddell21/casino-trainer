// Play mode at one shared table: friends sit in the seats bots fill, and bots keep the rest.
// No screen, no network and no clock of its own, so the same file runs in the Worker and in the tests.
// The room decides everything. A phone only asks: join, leave, bots, game, vote, stay, bet, ready, act.
// Each phone brings its own pot and stays in charge of it; the room only checks bets against it. Money is in pounds, as in the app.
import * as R from '../../packages/rules/rules.js';

export const GUESTS = 4; // the seats beside the host
// milliseconds. bet: the time to put chips down, at both games; then the cards or the wheel start by themselves. grace: how long the table waits for someone
// who has just dropped off, as a quick look at another app cuts the line. alone: with no friend at the table a turn has no hurry. vote: the time to answer when
// the host wants the other game. calm: how long before they can ask again after a no. late: what is left to bet once a vote has ended
export const TIME = {
  bet: 25000,
  turn: 20000,
  away: 4000,
  grace: 10000,
  bot: 1100,
  pay: 7000,
  spin: 6500,
  look: 4000,
  vote: 15000,
  calm: 20000,
  late: 10000,
  seat: 180000,
  alone: 1800000,
  empty: 3600000,
};
// the app's default table
const TABLE = { ...R.HOUSE_RULES, partage: true };
const SIDES = Object.keys(R.SIDE_NAMES);
const KINDS = new Set(['', ...Object.keys(R.BOTN)]);
// what a player wears. The table itself (TLOOK) is the host's for everyone; the rest stays each player's own
const TLOOK = ['cb', 'felt', 'fd'];
const LOOK = [...TLOOK, 'chips', 'ce', 'art', 'frame', 'title', 'fm'];

const sum = b => Object.values(b).reduce((m, a) => m + a, 0);
const pounds = a => Number.isSafeInteger(a) && a > 0;
function numbers(k) {
  const n = k.slice(1).split('-');
  return (
    n.every(x => /^\d{1,2}$/.test(x) && Number(x) <= 36) &&
    new Set(n.map(Number)).size === n.length &&
    (k[0] === 'n' ? n.length === 1 : [2, 3, 4, 6].includes(n.length))
  );
}
// a bet behind another player is a key too: b2.main or b-1.pp, with their number (n)
const BEHIND = /^b(-?\d{1,9})\.(main|pp|top|t3)$/;
const behind = k => {
  const m = BEHIND.exec(k);
  return m ? { n: Number(m[1]), k: m[2] } : null;
};
const spot = (k, game) =>
  game === 'bj' ? k === 'main' || SIDES.includes(k) || BEHIND.test(k) : Object.hasOwn(R.PAY, k) || (R.isInside(k) && numbers(k));
const least = (k, game) => {
  if (game === 'bj') return k.endsWith('main') ? 10 : 5;
  return R.leastBet(k);
};
// badges and trophies pinned to their player card. Phones look the names up, so one they don't know is never shown
const pins = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && /^[bt][\w ,%.-]{1,30}$/.test(x)).slice(0, 3) : []);
const pick = (o, keys) => Object.fromEntries(keys.filter(k => typeof o?.[k] === 'string' && /^[a-z0-9]{1,16}$/.test(o[k])).map(k => [k, o[k]]));

// rnd(n) gives a fair whole number from 0 to n-1
export class Room {
  constructor(rnd, saved) {
    this.rnd = rnd;
    Object.assign(
      this,
      saved || {
        game: 'bj',
        phase: 'lobby',
        due: 0,
        end: 0,
        round: 0,
        seq: 0,
        host: 0,
        bots: ['', '', '', ''],
        look: {},
        players: [],
        dealer: [],
        shoe: [],
        turn: null,
        spins: [],
        n: null,
        vote: null,
        calm: 0,
      },
    );
    this.end ||= this.due; // a table saved before this was kept
  }
  save() {
    const { rnd, ...s } = this;
    return s;
  }
  // id is the phone's secret, n the number everyone may see
  get(id) {
    return this.players.find(p => p.id === id);
  }
  at(n) {
    return this.players.find(p => p.n === n);
  }
  people() {
    return this.players.filter(p => !p.bot);
  }
  hosting(p) {
    return p.n === this.host;
  }
  // when tick should be called next
  get wake() {
    return this.vote?.end ? Math.min(this.due, this.vote.end) : this.due;
  }

  // Answers '' when done, or why not. Then nothing has changed.
  ask(id, m, now) {
    const f = typeof m?.k === 'string' && Object.hasOwn(ASKS, m.k) && ASKS[m.k];
    const p = this.get(id);
    if (!f) return 'unknown';
    return p || m.k === 'join' ? f(this, p, m, now, id) : 'not at this table';
  }

  setBots(v) {
    if (Array.isArray(v) && v.length === GUESTS && v.every(x => KINDS.has(x))) {
      this.bots = [...v];
    }
  }

  // ---------- seats. The host is always first, then the four seats from left to right. at: the seat's number, -1 for the host
  seat() {
    const who = this.people();
    const free = () => [0, 1, 2, 3].filter(i => !who.some(p => p.at === i));
    for (const p of who) {
      if (this.hosting(p)) {
        p.at = -1;
      }
    }
    for (const p of who.filter(x => x.at === null)) {
      p.at = free().find(i => !this.bots[i]) ?? free()[0];
    }
    const bots = free()
      .filter(i => this.bots[i])
      .map(i => this.players.find(p => p.at === i && p.bot === this.bots[i] && p.game === this.game) || this.bot(i, this.bots[i]));
    this.players = [...who, ...bots].sort((a, b) => R.SEATS.indexOf(a.at) - R.SEATS.indexOf(b.at));
    this.look = pick(this.at(this.host).look, TLOOK);
  }
  // game: what its bets are for, so a new game brings new ones
  bot(i, bot) {
    const bets = this.game === 'rl' ? R.botSpin(bot, this.spins[0], this.rnd) : { main: 10 };
    return {
      n: -1 - i,
      at: i,
      bot,
      game: this.game,
      name: R.BOTN[bot][i],
      c2: '',
      look: {},
      pins: [],
      bets,
      hands: [],
      ready: true,
      on: true,
      won: 0,
    };
  }
  leave(p, now) {
    this.players = this.players.filter(x => x !== p);
    if (this.hosting(p)) {
      this.newHost();
    }
    if (!this.people().length) {
      this.close(now);
      return;
    }
    if (this.phase === 'bet') {
      this.seat();
      this.count(now);
      this.hurry(now);
    }
    if (this.phase === 'act' && this.turn.n === p.n) {
      this.next(now);
    }
  }
  // whoever has been here longest. Their look and their place at the front follow between rounds
  newHost() {
    const p = this.people().sort((a, b) => a.n - b.n)[0];
    this.host = p ? p.n : 0;
    this.vote = null;
  }
  close(now) {
    Object.assign(this, { phase: 'lobby', players: [], host: 0, turn: null, vote: null, due: now + TIME.empty });
  }
  // The connection dropped or came back. The seat is kept for TIME.seat.
  link(id, on, now) {
    const p = this.get(id);
    if (!p || p.on === on) return;
    p.on = on;
    p.left = on ? 0 : now;
    if (this.phase === 'act' && this.turn.n === p.n) {
      this.due = now + this.think(p, now);
    }
    // back while bets are open: the time they had left to bet is theirs again
    if (this.phase === 'bet' && on) {
      this.due = this.end;
    }
    this.hurry(now);
  }
  think(p, now) {
    if (p.bot) return TIME.bot;
    if (!p.on) return Math.max(TIME.away, p.left + TIME.grace - now);
    return this.people().length > 1 ? TIME.turn : TIME.alone;
  }

  // ---------- betting
  open(now) {
    const stay = p => p.on || now - p.left < TIME.seat;
    this.players = this.people().filter(stay);
    if (!this.people().some(p => this.hosting(p))) {
      this.newHost();
    }
    if (!this.players.length) {
      this.close(now);
      return;
    }
    for (const p of this.players) {
      Object.assign(p, { bets: {}, hands: [], ready: false, won: 0 });
    }
    this.seat();
    Object.assign(this, { phase: 'bet', dealer: [], turn: null, n: null, due: now + this.wait() });
    this.end = this.due;
    this.poll(now);
  }
  wait() {
    return this.people().some(p => p.on) ? TIME.bet : TIME.seat;
  }

  // ---------- the host wants the other game: more than half of the people here have to say yes, the host included.
  // vote: v the game, end when it closes (0 until this round is over), at when it opened, yes and no the numbers of who answered
  poll(now) {
    if (this.phase !== 'bet' || !this.vote || this.vote.end) return;
    Object.assign(this.vote, { at: now, end: now + TIME.vote });
    this.due = this.end = Math.max(this.end, this.vote.end); // nothing is dealt while people decide
    this.count(now);
  }
  // Those who were away when it opened have no say. Dropping off after that is not a yes, or a bad line could decide it
  voters() {
    return this.people().filter(p => p.on || p.left > this.vote.at - TIME.grace);
  }
  count(now) {
    if (!this.vote?.end) return;
    const who = this.voters();
    const of = l => who.filter(p => l.includes(p.n)).length;
    const yes = of(this.vote.yes);
    if (yes * 2 > who.length) {
      this.game = this.vote.v;
      this.vote = null;
      this.open(now);
    } else if ((who.length - of(this.vote.no)) * 2 <= who.length) {
      this.stay(now);
      this.calm = now + TIME.calm;
    }
  }
  // the game stays as it is, with time left to bet
  stay(now) {
    const open = this.vote.end;
    this.vote = null;
    if (open) {
      this.due = this.end = Math.max(this.end, now + TIME.late);
      this.hurry(now);
    }
  }
  // Everyone here is ready: no need to wait for the clock, only for those who dropped off a moment ago
  hurry(now) {
    const who = this.people();
    const late = who.filter(p => !p.ready);
    if (this.phase !== 'bet' || this.vote || late.length === who.length || late.some(p => p.on)) return;
    const until = Math.max(0, ...late.map(p => p.left + TIME.grace));
    if (until > now) {
      this.due = Math.min(this.end, until);
    } else {
      this.deal(now);
    }
  }
  short(p) {
    return Object.entries(p.bets).some(([k, a]) => a < least(k, this.game)) || (this.game === 'bj' && !p.bets.main && SIDES.some(k => p.bets[k]));
  }
  // bets under the minimum come off; side bets go with the hand they were on
  trim(p) {
    p.bets = Object.fromEntries(Object.entries(p.bets).filter(([k, a]) => a >= least(k, this.game)));
    if (this.game === 'bj' && !p.bets.main) {
      SIDES.forEach(k => {
        delete p.bets[k];
      });
    }
  }
  // a bet behind somebody who has left or sits this one out comes back
  follow(p) {
    p.bets = Object.fromEntries(
      Object.entries(p.bets).filter(([k]) => {
        const b = behind(k);
        return !b || (b.n !== p.n && this.at(b.n)?.bets.main);
      }),
    );
  }
  deal(now) {
    const who = this.people();
    for (const p of who) {
      if (this.short(p)) {
        this.trim(p);
      }
    }
    if (this.game === 'bj') {
      for (const p of who) {
        this.follow(p);
      }
    }
    // the wheel spins by itself while somebody is here. A hand that nobody bet on is dealt only if somebody chose to sit out and there is something to watch
    const watch = this.game === 'rl' ? who.some(p => p.on) : who.some(p => p.ready) && this.players.some(x => x.bot);
    if (!who.some(p => sum(p.bets)) && !watch) {
      this.open(now);
      return;
    }
    this.round++;
    for (const p of who) {
      p.pot -= sum(p.bets);
    }
    if (this.game === 'rl') {
      Object.assign(this, { phase: 'spin', n: this.rnd(37), due: now + TIME.spin });
      return;
    }
    const inn = this.players.filter(p => p.bets.main);
    this.shoe = R.shoeOf(TABLE.decks, this.rnd).slice(-150); // more than any round can use
    for (const p of inn) {
      p.hands = [{ cards: [this.draw()], bet: p.bets.main }];
    }
    this.dealer = [this.draw()];
    for (const p of inn) {
      p.hands[0].cards.push(this.draw());
    }
    for (const p of who) {
      this.sides(p);
    }
    this.phase = 'act';
    this.next(now);
  }
  draw() {
    return this.shoe.pop();
  }
  sides(p) {
    p.side = {};
    for (const [k, stake] of Object.entries(p.bets).filter(x => !x[0].endsWith('main'))) {
      const on = behind(k) || { n: p.n, k };
      const [a, b] = this.at(on.n).hands[0].cards;
      const win = R.sideRes(on.k, a, b, this.dealer[0]);
      p.side[k] = win ? win[0] : '';
      this.pay(p, win ? stake * (win[1] + 1) : 0, stake);
    }
  }

  // ---------- blackjack turns
  hand() {
    return this.at(this.turn?.n)?.hands[this.turn.h];
  }
  // the moves open now with what each is worth, as in Play
  moves() {
    const p = this.at(this.turn?.n);
    const h = this.hand();
    if (!h) return {};
    const rich = p.bot || p.pot >= h.bet;
    return R.legalMoves(h.cards, R.rv(this.dealer[0].r), TABLE, {
      dbl: rich && h.cards.length === 2,
      split: rich && !h.aces && p.hands.length < 4 && R.isPair(h.cards),
    });
  }
  // the next hand that needs a decision, or the end of the round
  next(now) {
    for (const p of this.players) {
      const h = p.hands.findIndex(x => this.waits(x));
      if (h >= 0) {
        this.turn = { n: p.n, h };
        this.due = now + this.think(p, now);
        return;
      }
    }
    this.settle(now);
  }
  waits(h) {
    if (h.cards.length === 1) {
      h.cards.push(this.draw());
      h.done = !!h.aces;
    }
    h.done ||= R.info(h.cards).t >= 21;
    return !h.done;
  }
  play(v, now) {
    const p = this.at(this.turn.n);
    const h = this.hand();
    if (!p.bot && (v === 'D' || v === 'P')) {
      p.pot -= h.bet;
    }
    if (v === 'D') {
      h.bet *= 2;
      h.dbl = true;
    }
    if (v === 'P') {
      const c = h.cards.pop();
      const aces = c.r === 'A';
      Object.assign(h, { split: true, aces });
      p.hands.splice(this.turn.h + 1, 0, { cards: [c], bet: h.bet, split: true, aces });
    }
    if (v === 'H' || v === 'D') {
      h.cards.push(this.draw());
    }
    if (v === 'S' || v === 'D') {
      h.done = true;
    }
    this.next(now);
  }
  settle(now) {
    this.dealer.push(this.draw());
    // the dealer only draws on if a hand is still waiting on them
    if (this.players.some(p => p.hands.some(h => R.info(h.cards).t <= 21 && !(R.natural(h.cards) && !h.split)))) {
      for (let d = R.info(this.dealer); !R.dealerStops(d.t, d.soft, TABLE.h17); d = R.info(this.dealer)) {
        this.dealer.push(this.draw());
      }
    }
    for (const p of this.players) {
      for (const h of p.hands) {
        h.w = R.outcome(h.cards, this.dealer, h.split);
        this.pay(p, h.bet * (1 + h.w), h.bet);
      }
    }
    // bets behind follow the first hand only, and never double or split. If that player left in the middle, they come back
    for (const p of this.people()) {
      for (const [k, a] of Object.entries(p.bets).filter(x => x[0].startsWith('b') && x[0].endsWith('.main'))) {
        this.pay(p, a * (1 + (this.at(behind(k).n)?.hands[0]?.w ?? 0)), a);
      }
    }
    this.paid(now);
  }
  pay(p, back, stake) {
    if (!p.bot) {
      p.pot += back;
    }
    p.won += back - stake;
  }
  paid(now) {
    Object.assign(this, { phase: 'pay', turn: null, due: now + (this.game === 'rl' ? TIME.look : TIME.pay) });
  }

  // ---------- the clock: call when due has passed. It is the only timer a room needs. false: too early
  tick(now) {
    if (this.vote?.end && now >= this.vote.end) {
      this.stay(now);
      this.calm = now + TIME.calm;
      return true;
    }
    if (now < this.due) return false;
    if (this.phase === 'bet') {
      this.deal(now);
    } else if (this.phase === 'act') {
      this.play(this.late(), now);
    } else if (this.phase === 'spin') {
      for (const p of this.players) {
        this.pay(p, R.retFor(p.bets, this.n, TABLE.partage), sum(p.bets));
      }
      this.spins = [this.n, ...this.spins].slice(0, 20);
      this.paid(now);
    } else if (this.phase === 'pay') {
      this.open(now);
    }
    return true;
  }
  // time is up: a bot plays its move, a person stands
  late() {
    const p = this.at(this.turn.n);
    return p.bot ? R.botPlay(p.bot, this.hand().cards, this.moves(), () => this.rnd(1000) / 1000) : 'S';
  }
  over() {
    return this.phase === 'lobby';
  }

  ballot(me, now) {
    const { v, end, yes, no } = this.vote;
    if (!end) return { v, soon: true };
    const who = this.voters();
    const said = l => l.includes(me?.n);
    return { v, left: Math.max(0, end - now), yes: who.filter(p => yes.includes(p.n)).length, all: who.length, said: said(yes) || said(no) };
  }

  // What one phone may see: never the shoe or anyone's id. Times go out as time left, because phone clocks disagree.
  view(id, now) {
    const { shoe, rnd, due, end, seq, players, vote, calm, ...pub } = this;
    const me = this.get(id);
    return {
      ...pub,
      vote: vote && this.ballot(me, now),
      me: me?.n,
      left: Math.max(0, due - now),
      can: me && this.turn?.n === me.n ? Object.keys(this.moves()).join('') : '',
      players: players.map(({ id: _, left, ...p }) => p),
    };
  }
}

const ASKS = {
  join(r, p, m, now, id) {
    if (p) {
      p.pins = pins(m.pins);
      r.link(id, true, now);
      return '';
    }
    const who = r.people();
    if (who.length > GUESTS) return 'table full';
    const base = R.NAMES.includes(m.name) ? m.name : 'Player';
    let name = base;
    let i = 2;
    while (who.some(x => x.name === name)) {
      name = base + ' ' + i++;
    }
    // c2: the £2 colour they would like. Phones share the colours out with c2Deal: the host first, then in order of n
    r.players.push({
      id,
      n: ++r.seq,
      at: null,
      name,
      c2: /^#[0-9a-f]{6}$/.test(m.c2) ? m.c2 : '',
      look: pick(m.look, LOOK),
      pins: pins(m.pins),
      pot: Number.isFinite(m.pot) && m.pot >= 0 ? m.pot : 0,
      bets: {},
      hands: [],
      ready: false,
      on: true,
      left: 0,
      won: 0,
    });
    if (r.phase === 'lobby') {
      r.host = r.seq;
      r.setBots(m.bots);
      r.open(now);
    } else if (r.phase === 'bet') {
      r.seat();
      r.end = Math.min(r.end, now + TIME.bet);
      r.due = r.end;
    }
    return '';
  },
  leave(r, p, m, now) {
    r.leave(p, now);
    return '';
  },
  pins(r, p, m) {
    p.pins = pins(m.v);
    return '';
  },
  bots(r, p, m) {
    if (!r.hosting(p)) return 'only the host can do that';
    if (r.phase !== 'bet') return 'finish this round first';
    r.setBots(m.v);
    r.seat();
    return '';
  },
  // the host asks for the other game. It is put to everyone between rounds
  game(r, p, m, now) {
    if (!r.hosting(p)) return 'only the host can do that';
    if (m.v !== 'bj' && m.v !== 'rl') return 'unknown';
    if (m.v === r.game || r.vote) return '';
    if (now < r.calm) return 'they just said no';
    r.vote = { v: m.v, end: 0, at: 0, yes: [p.n], no: [] };
    r.poll(now);
    return '';
  },
  // an answer to the host's question: v is true for yes. The first answer counts
  vote(r, p, m, now) {
    const t = r.vote;
    if (!t?.end || m.g !== t.v) return 'the vote is over';
    if (t.yes.includes(p.n) || t.no.includes(p.n)) return '';
    t[m.v === true ? 'yes' : 'no'].push(p.n);
    r.count(now);
    return '';
  },
  // the host takes the question back
  stay(r, p, m, now) {
    if (!r.hosting(p)) return 'only the host can do that';
    if (r.vote) {
      r.stay(now);
    }
    return '';
  },
  // b: everything this player has on the table, such as {main: 10, pp: 5} or {red: 10, n17: 2}. {} takes it all back
  bet(r, p, m) {
    if (r.phase !== 'bet' || p.ready) return 'bets are closed';
    const b = Object.entries(m.b || {});
    if (b.length > 60 || !b.every(([k, a]) => spot(k, r.game) && pounds(a))) return 'not a bet';
    if (sum(m.b || {}) > p.pot) return 'not enough chips';
    p.bets = Object.fromEntries(b);
    return '';
  },
  // with nothing down, ready means sitting this one out
  ready(r, p, m, now) {
    if (r.phase !== 'bet') return 'bets are closed';
    if (r.short(p)) return 'below the minimum';
    p.ready = true;
    r.hurry(now);
    return '';
  },
  // r, h and c say which hand the player was looking at, so a late or repeated tap never plays the next one
  act(r, p, m, now) {
    if (r.phase !== 'act' || r.turn.n !== p.n) return 'not your turn';
    if (m.r !== r.round || m.h !== r.turn.h || m.c !== r.hand().cards.length) return 'too late';
    if (typeof m.v !== 'string' || !Object.hasOwn(r.moves(), m.v)) return 'not allowed';
    r.play(m.v, now);
    return '';
  },
};
