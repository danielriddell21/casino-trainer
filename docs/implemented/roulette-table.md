# Roulette table

Shipped: v0.1.0, refined through v1.5.1.

Designs: [roulette bets](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-bets).

![Every bet, where it goes and what it pays](../images/roulette-bets.webp)

- European single zero, half back on zero for even-money bets by default.
- The layout fills the page inside a felt border (v0.2.0).
- Numbers are at least 24px tall on screens 737px tall and up. Shorter ones give the numbers all the felt there is: 19px at 667px, 16px at 568px, as the frame stays where blackjack has it (v2.4.5).
- Tap a number for a straight bet; long-press for the bet ring: slide to Split, Street, Corner or Six line and let go. Split then asks for the neighbouring number. Short taps go back to straight bets (v1.1.0).
- Drop the ball (a Feel setting): the ball keeps its speed until you tap; an early tap still drops it (v1.1.2). Smoother landing since v0.5.0.
- Spin button greys out until the bets are valid (v1.0.1). Longer spin history once the coach switch moved to the header (v1.1.0).
- Minimums £2 a number, £10 outside.
- Other players (the setting shared with blackjack) bet here too, each in their own £2 colour with no amount on the chip: a Pro one even-money bet, Casual a dozen and two numbers, the Hunch player the last number and five more. Losing chips are swept with yours, winning ones stay until the next bets go down, and the result says what each won or lost (v2.1.6).
- Your bets stay on the layout after a spin: Spin plays them again, Undo and Clear take them back (v1.5.1).
- Follows the After a hand or spin setting: Let it ride keeps only winning bets, Clear takes all off, Auto rebet keeps the whole layout (v1.5.5).
