# Practice

Shipped: v0.1.0, reworked in v1.2.0 to v1.2.4 and v2.0.0.

Designs: [practice](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-practice).

- Hub (v2.0.0): Practice opens on a menu, not the table. One suggested set on top, then Learn, Drill and Challenge. In a set the hub gives way to the table with a slim bar: name, one mark an answer, daily goal and ✕. Before this, a dropdown of 12, four stats boxes and a small Unit button sat above the table.
- Blackjack drills: Smart mix, Real mix, Hard, Soft, Pairs, No peek (hidden while the table peeks), Dealer card (every hand against one card) and Mistakes. Spaced repetition brings weak hands back.
- Roulette drills: Mixed quiz, Payouts, Odds, Croupier, Call bets and Mistakes.
- Mistakes (v2.0.0) replaces My weak spots and Review my mistakes: hands you got wrong come back until right on two different days, roulette questions until right 3 times running. Tricky hands went, because Smart mix covers it.
- Challenges: Storm (3 minutes) and Sudden death (3 lives), in both games since v2.0.0, each with its own best.
- [After hours](after-hours.md) (v2.5.0): secret games, from the row at the foot of the hub.
- Right answers pay into the Play pot (v0.4.0). Practice is the main way to refill it.
- Timed prizes: the prize drops 25% of its full value every 5 seconds and halves if you open the strategy card, never below 25p, in 25p steps. A bar at the top of the table shows it (v1.2.0).
- Tap to start: the clock waits behind "Tap when you're ready" ("Resume" mid-set) when you leave a set and come back; answer buttons are greyed until then. The warm-up popup skips it (v1.2.1). Everything on the table stays hidden until the tap, and the answer time counts from it (v1.2.3, v1.2.4).
- Money prizes: 25p and 50p bronze, £1 silver, £2 gold, £5/£10/£25/£50 notes with a coloured band. Scattered to tap one by one when Practice coins is on (default since v1.2.1), otherwise flown to the pot.
- After a set: the score, coins and mistakes left to fix, with Back to Practice and Go again.
- The set of 10 is saved, so closing the app mid-set picks up where you left off (`ct_setc`, v1.5.3), one set for each game since v2.0.0.
