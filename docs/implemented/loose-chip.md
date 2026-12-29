# Loose Chip

Shipped: v2.5.0. A machine in After hours, opened by 20 right in a row in Practice.

Designs: [the two runners](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniRunners).

- A chip rolls along on its own, seen from the side. Every answer is a move: jump to hit, jump twice to double, roll under to stand. With a pair a fork comes first: jump it to split, or roll past it to the card.
- Roulette proposes an answer, such as 17:1 for a split: jump for yes, roll under for no.
- Tap or swipe up jumps, swipe down rolls under, and the arrow keys do both. Doing nothing is a stand, or a no.
- Whenever the player decides, the chip dashes and meets the card at the top of the jump. Timing never makes a right answer wrong, and quick answers make a quick run.
- A question gives 3.6 seconds at first and 1.7 at the fastest. It shrinks only with right answers, and a mistake gives some of it back.
- A right hit turns the next card over and the same hand goes on. A bust says it was still the right move.
- Every 5 right in a row he loops a roulette wheel, for 200 points. A right answer is worth 100, and 10 more for each in a row up to 10.
- A mistake scatters every coin won in the run, and they bounce about for 4 seconds: only a jump catches them. A mistake with no coins left ends the run, but never before the first right answer.
- With Animations off nothing moves: one question at a time, answered with buttons, and a mistake costs half the coins. On Fast the loop and the split are shorter.
- Coins won, best scores, Mistakes and pausing are the arcade's, the same for every machine.
- `apps/arcade/loose-chip`: `dash.ts` holds the rules of the run, `scene.ts` paints it. Tests: `tests/loose-chip.mjs`.
