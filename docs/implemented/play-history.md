# Play history

Shipped: v1.9.0.

- History is a page in the bottom bar. Rounds is described here; Progress holds the totals, weak spots and trends that used to be in the Guide.
- Top: a bar for each of the last 7 days. Tap a day to see only that day, tap it again for the week; the arrows go back through the 30 days kept. The game switch in the header picks the game for the whole page; a second filter below it was dropped because it repeated the switch.
- Middle: sessions, each with its net and a small running line. A new session starts after a 30-minute gap or at midnight. Open one for the best round, worst round and mistakes with their cost (house edge when it was only roulette).
- Inside: every hand and spin. Tap one for the cards, each move against the best one, side bets, or each roulette bet and what it returned.
- Only Play is saved, not Practice or career mode. Clean mode still saves the grades but hides them.
- Rounds live in `ct_hist` (shape described above `HS` in `index.html`), newest first, 30 days or 3,000 rounds, whichever is less. Nothing from before this version can be shown: only totals were kept. Reset stats clears it; Move my progress carries it.
- In landscape the days sit on the left and the sessions on the right.
