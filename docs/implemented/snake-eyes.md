# Snake Eyes

Shipped: v2.5.0.

Designs: [the other games](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniOthers).

A machine in After hours (`apps/arcade/snake-eyes/`). The player is a chip that pulls a tail of chips round a felt of 9 by 12 squares. Fixing 10 mistakes opens it. It is solo only: everyone goes at their own pace, so there is nothing to race.

- **Blackjack:** eat cards to exactly 21. 21 pays and deals a new hand. Going over costs two chips off the tail and deals a new hand too. Aces count as at the table.
- **Roulette:** eat the numbers clockwise in wheel order. A wrong one costs two chips off the tail, the coach says which was next, and it is still the one to find.
- **What lies on the felt:** six different things. A right number is always there, and so is a card that makes 21 whenever one card can. Decoys at roulette are often numbers that come up soon.
- **The end:** the edge, the snake's own tail, or a mistake with no chips left to lose. It starts with four.
- **Pace:** 0.33 seconds a square, a little quicker with each right answer in a row, never under 0.15. A mistake slows it down again.
- **Points:** 10 for a card that keeps the hand alive and 100 for 21. Numbers give 10, then 20, up to 100 each while they are right in a row.
- **Coins:** each 21 and each right number pays like a right answer in Practice.
- **Mistakes:** a wrong number counts as a wrong answer to Neighbours, the quiz question about the same thing. Only that question clears it. A bust isn't saved, as there is no dealer's card and so no square on the chart.
- **Starting:** nothing moves until the first swipe, nor after a pause.
- **Sideways** the felt lies on its side, with the question on the left. The run carries on if the phone is turned.
- **Animations off:** the same six things are buttons and the tail is a number. There is no felt to cross, so only mistakes end the run.

`snake.ts` holds the rules with nothing drawn, and `view.ts` says where everything goes. `tests/snake-eyes.mjs` checks the rules, then plays the machine with the arrow keys.
