# Cut the Deck

Shipped: v2.5.0.

Designs: [the other games](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniOthers).

An arcade machine in After hours, opened by 15 right in one Sudden death. Hands or numbers fly up, and one swipe can cut several.

- **Blackjack:** the dealer's card stays on top. Slice the hands to hit, and let the ones to stand on fall. Hands the coach would double or split never come up, nor do those too close to call.
- **Roulette:** slice the numbers the bet covers. The bets are the dozens, the columns and the even-money ones. Zero turns up often, as none of them covers it.
- **Three wrong end it:** a cut that should have fallen, or a fall that should have been cut. The line at the bottom gives the right answer.
- **Score:** 100 for each right one, cut or fallen. In one swipe the second is worth 200 and the third 300.
- **Pace:** one at a time for two questions, two for the next two, then three. Each right answer in a row speeds it up by 3%, up to 60%, and a wrong one sets it back to the start.
- **Forgiving:** one that should fall has to be hit near its middle, so brushing past it doesn't count.
- **Mistakes:** a wrong hand comes back like any other. A wrong number brings back the question on how often that bet wins (for black, what it pays). A right one leaves those questions alone, as it doesn't answer them.
- **Animations off:** one lies still at a time, and Slice and Let it fall answer it, or a swipe.

What flies up and what is right are in `apps/arcade/cut-the-deck/cut.ts`, which knows nothing of the page. Solo for now: racing friends is in [the After hours idea](../ideas/after-hours.md).
