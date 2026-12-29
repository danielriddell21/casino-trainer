# Stack 21

Shipped: v2.5.0. A machine in [After hours](../ideas/after-hours.md), opened by practising on 21 different days.

Designs: [the other games](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniOthers).

- Cards fall into five columns. Drag one to a column and tap to drop it, or use the arrow keys, with Down or Space to drop. The next two show at the top.
- Blackjack: exactly 21 clears the column. An ace is 1 or 11, and both totals show while it can be either. The cards come from a fair 8-deck shoe.
- Roulette: chips fall, and each column is a win to build to the pound, such as £5 on a six line, £25. The panel says the sum for the column you're over. A finished column takes a new bet. The chips are chosen so that one always fits somewhere, and they are your own set.
- Going over locks the column. So does a pile that reaches the red line: 5 cards or 9 chips fit under it. Five locked columns end the run.
- A cleared column is 100 points, and 20 more for each one in a row, up to 200. It pays like a right answer in Practice.
- A piece takes 7 seconds to fall. Each column cleared in a row makes it 6% quicker, down to 2 seconds, and a locked one puts it back to 7.
- A win built too high counts as a mistake on that payout, so it comes back in roulette Mistakes. Going over 21 doesn't: a column has no dealer's card, so it isn't a question the strategy chart answers.
- With Animations off nothing falls: the piece waits until you drop it.
- One player only: everyone would go at their own pace, so there is nothing to race.

The rules are in `apps/arcade/stack-21/stack.ts`, with no screen or clock in them, and `look.ts` works out the sizes for any box.
