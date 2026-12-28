# Player sheet

Shipped: v2.2.0. Tests: `tests/seats.mjs`, `tests/friends-joining.mjs`.

Designs: [player sheet](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-players).

Tap a player at the table to see who they are and to bet behind them. It joined two things: friends had pinned badges nobody could see, and betting behind was a page of text with rows of +£5 buttons.

- Their card on top. A friend's wears their own colour, design, floor manager and title, with their pinned badges: tap a pin to read what it was for. A bot's is the same card, put together from the Shop's items and badges to show its experience (`BOTW`): platinum, The Professor and three hard badges for a Pro; silver, Card Shark and two for a Casual; the black house card, Rookie and one lucky badge for a Hunch player. It says House player, how it plays, and has Remove between hands. Backstories and quotes for bots were tried and dropped, as players have none.
- The felt under it: Pairs, Top 3, 21+3 and Behind. Pick a chip and tap a spot, as with your own bets. Undo and Clear only touch the bets on this player.
- While a hand is played it shows their cards, the dealer's, and what your bets on them did.
- Each seat has a Behind spot between hands. Before, nothing on the table said you could.
- At a shared table everyone can bet behind everyone, friends and bots. At roulette there is only the card.

## What betting behind costs

A bet behind follows the first hand only and never doubles or splits, so it costs more than the same money on your own hand, even behind a perfect player. The app used to say the odds were the same. On average, for £10 at the default rules, from 13 million simulated hands or more each (`BHC`):

| Behind | Costs |
|---|---|
| Pro | 23p |
| Casual | £1.02 |
| Hunch player | £1.48 |
| Your own hand, played perfectly | 6p |

Matching doubles and splits was considered, which would make Pro cost the same as your own hand. Left out, as a bet would grow in the middle of a hand without you choosing it.

## What stays private

- The pot is not on a friend's card.
- A pin shows only if the phone looking at it knows it. A career trophy shows only to somebody who has won it too, so nothing hints at career mode or spoils what comes next.
