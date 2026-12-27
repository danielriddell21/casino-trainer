# Rules file and shared tables

## `rules.js`

`packages/rules/rules.js` holds everything both games are decided by: the shoe, the strategy engine, which moves are open, what bots do, when the dealer stops, and what every hand, side bet and roulette bet pays, the smallest bet, the wheel's order and what a table's code looks like. No page, no pot, no saving. The app, career mode, the tests and the table server all read it (`Rules`), so a rule lives there once. Raise `Rules.PROTO` when a change would make an older app disagree with the table server. Its loops are plain on purpose: opening the app runs thousands of hands through it.

## Shared tables

Both Cloudflare Workers live in `workers/`: `push` sends the reminders, `tables` runs a table for several players: Play mode with friends in the bots' seats, nothing more. The app reaches it through `apps/shell/friends/friends.ts`, loaded for everyone. It turns what the server says into `G`, or `RB` and `RBB` at roulette, and calls the normal `render()` and `renderR()`; the rest of the app goes through `frOn()` and `Friends`. A shared table runs by itself (25 seconds to bet); without one, nothing ever deals or spins by itself. Only the host can change game, by a vote. `ct_fr` is the seat: never move it to another phone. Rules to keep: the host is always first; everyone sees the host's card backs, table colour and felt design, and the rest stays each player's own; in a £2 colour clash the host wins and bots always differ; no phone is ever sent the shoe or another player's `id`; a friend's pin shows only if this phone knows it (`pinOf`: a trophy only once you have won it too), so career mode stays a secret, and their pot never shows on their card. See `workers/tables/README.md`.
