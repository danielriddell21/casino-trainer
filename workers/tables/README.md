# Table server

Runs a table that several people play at: Play mode with friends in the seats bots fill. The app reaches it through `friends.js`.

- `room.js`: the table itself. It deals, takes bets, keeps the turn clock and pays, all from `rules.js`, so it always agrees with the app. No Cloudflare in it.
- `worker.js`: the Cloudflare side. One Durable Object a table, asleep between messages, with one timer.
- `test.mjs`: `node --test workers/tables/test.mjs`.

## The rules of a table

- The host is always first, then the four seats from left to right (`SEATS`: 3, 1, 2, 4). A friend takes an empty seat, then a bot's; the bot comes back when they leave. If the host leaves, whoever has been there longest becomes host.
- Everyone sees the host's card backs, table colour and felt design (`look`). Everything else someone wears stays their own.
- Each player sends the £2 colour they would like (`c2`). Phones share the colours out with `c2Deal`: the host first, then by `n`, then bots.
- The host can ask for the other game. It changes between rounds if more than half of the people there say yes, the host included, within 15 seconds; no answer is a no, and the host can take it back. The same seats, bots included, stay, and bots bet as in the app.
- 25 seconds to bet at both games (`TIME.bet`), then the cards or the wheel start by themselves; the wheel spins even if nobody bet, while somebody is there. 20 seconds a turn. If a phone drops off, the table waits 10 seconds for it to come back, then plays on; after that its turns take 4 seconds. A dropped phone keeps its seat for 3 minutes. Alone with bots there is no hurry on a turn.
- The default table rules, whatever each player's own settings say. Side bets and betting behind are in; Aces are not yet.
- A bet behind somebody follows their first hand and never doubles or splits. It comes back if they sit out, or leave in the middle of the hand.
- Each phone keeps its own pot. The table only checks bets against what the phone says it has.

## Messages

`POST /t/new` answers `{code, proto}`. Open a WebSocket to `/t/CODE` and send, first:

`{k: 'join', proto, id, name, pot, c2, look, pins, bots}`: `id` and `name` from `ct_me`, `pins` as in the message below, `bots` only from the player who made the table.

Then `bet` (`b`: all their bets, such as `{main: 10, pp: 5}`; a bet behind another player has their number in its key, as in `b2.main` or `b-1.pp`), `ready` (with no bets: sit out), `act` (`v`: H, S, D or P; `r`, `h`, `c`: the round, hand and number of cards they were looking at), `leave`, `pins` (`v`: what is pinned to their player card, three at most), `vote` (`g`: the game asked for, `v`: true for yes), and from the host `bots`, `game` and `stay` (cancels the vote). While a vote is open the table carries `vote`: `{v, left, yes, all, said}`, or `{v, soon: true}` until the round is over. Every change comes back as the whole table, without the shoe or anyone's `id`; a refusal as `{no: why}`. `ping` answers `pong`.

The server hangs up with 4000 (opened on another screen), 4001 (refused, with why), 4002 (the app is too old: `Rules.PROTO` differs) or 4004 (no such table).

## Limits

One address can open 5 tables a minute (`ratelimits` in `wrangler.jsonc`), then gets a 429. Cloudflare counts it in each of its locations, so it is a brake, not an exact count.

One player can send 200 messages in a row, then one a second (`BURST` and `EVERY` in `worker.js`); more is refused with `slow down`, and the app sends the bets again a moment later. `act`, `ready` and `leave` always get through. A message that changes nothing is answered only to its sender, and not saved.

## Deploying

Actions → Deploy tables → Run workflow, from `trunk` only. It puts the server at `casino-trainer-tables.<your subdomain>.workers.dev`, a Worker of its own beside the reminders one, then plays a round on it with two players (`check.mjs`). It uses `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, as Deploy push does. If the server is deleted, Set up Cloudflare makes it again: see [`workers/setup`](../setup/README.md).

To run it on your own computer: `npx wrangler dev` in this folder, then `node check.mjs http://127.0.0.1:8787`.

It fits the free plan: a hand with four players takes at most about 34 of its 100,000 daily storage writes, so at least 2,900 hands a day.
