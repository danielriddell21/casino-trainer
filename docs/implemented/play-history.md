# Play history

Shipped: v2.0.0.

- History is a page in the bottom bar. It has two tabs: Rounds lists every session kept, and Over time has the net per day a week at a time and the 7-day trends. Tapping a day opens its latest session in Rounds.
- Over time: a bar for each of the last 7 days; the arrows go back through the 30 days kept. Right moves (or quiz accuracy) and mistake cost (or edge cost) over the last 7 days sit under it.
- Rounds: sessions, each with its net and a small running line. A new session starts after a 30-minute gap or at midnight. Open one for the best round, worst round and mistakes with their cost (house edge when it was only roulette).
- The game switch in the header picks the game for the whole page; a second filter was dropped because it repeated the switch, and a Progress tab because it was not wanted.
- Inside: every hand and spin. Tap one for the cards, each move against the best one, side bets, or each roulette bet and what it returned.
- Only Play is saved, not Practice or career mode. Clean mode still saves the grades but hides them.
- Rounds live in `ct_hist` (shape described above `HS` in `index.html`), newest first, 30 days or 3,000 rounds, whichever is less. Nothing from before this version can be shown: only totals were kept. Reset stats clears it; Move my progress carries it.
- In landscape Over time puts the days on the left and the trends on the right.
