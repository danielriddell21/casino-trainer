# Play history

Shipped: v2.0.0.

Designs: [play history](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-history).

- History is a page in the bottom bar with two tabs, Rounds and Over time. Both count Play only.
- Rounds: a week bar stays at the top. Swipe it or use its arrows to go back 4 weeks; a dot shows if each day was up or down, and a gold dot marks days that counted for your practice streak. Tap a day to see only that day, and again for the week. The oldest week also lists the 2 days before it, so all 30 days can be reached.
- Over time: always 30 days. Net as a bar a day, then right moves (house edge a spin at roulette, which has no right moves), then the best and worst day. Tap either to open it in Rounds. Clean mode hides right moves.
- Before v2 (v2.0.0): the old app saved only daily totals (`ct_dh`), so days before `ct_h0` fill right moves (Play and Practice together, the two were never split) and house edge a spin with hollow dots on a dashed line, marked "Estimate". Rounds and net were not saved: those days show empty outlines and hollow marks with "recorded from" and the date, never £0. From `ct_h0` on, only rounds count, so no day counts twice.
- Under the week bar: sessions, each with its net and a small running line. A new session starts after a 30-minute gap or at midnight. Open one for the best round, worst round and mistakes with their cost (house edge when it was only roulette).
- The game switch in the header picks the game for the whole page; a second filter was dropped because it repeated the switch, and a Progress tab because it was not wanted.
- Inside: every hand and spin. Tap one for the cards, each move against the best one, side bets, or each roulette bet and what it returned.
- Only Play is saved, not Practice or career mode. Clean mode still saves the grades but hides them.
- Rounds live in `ct_hist` (shape described above `HS` in `apps/history/history.ts`), newest first, 30 days or 3,000 rounds, whichever is less. Nothing from before this version can be shown: only totals were kept. Reset stats clears it; Move my progress carries it.
- In landscape Rounds and Over time are a side menu on the left that slides up and down, and the page beside it is 680px wide at most (v2.0.1). The two graphs sit side by side when there is room (one above the other on the smallest phones), and a round opens in a floating box in the middle of the screen.
- Dropped on the way: a 7 / 30 day switch, mistake cost over time, a days played box, and the 7-day trends, which mixed in practice.
- Swipe a round's details down to close them (v2.0.3). If they are long enough to scroll, the first swipe goes back to the top. The page behind stays still.
- The running lines sit in one column whatever the amount, and the page moves down with the header when iPhone reports its safe areas late on a cold start: before, the Rounds / Over time switch was hidden behind the header, with a strip of its gold showing through (v2.1.0).
