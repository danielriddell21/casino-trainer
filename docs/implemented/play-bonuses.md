# Play bonuses

Shipped: v1.7.0.

- After a hand or spin in Play, a bonus may appear: a scratch card, a gold chip or coin rain (25p a coin, up to £3.50).
- Scratch card and gold chip amounts follow a curve (`EVAMT`): 25p 30%, 50p 25%, £1 20%, £2 12%, £5 8%, £10 4%, £25 1%. About £1.70 on average, roughly one bonus every 22–24 hands or spins.
- In Coach mode, collecting one adds a coach tip: comps keep you at the table and never cover the house edge (`bonusNote`).
- Base chance 3%. It rises after 3+ losses in a row, 3+ wins in a row, an up-and-down run (win, loss, win, loss) or a big win (at least £25 and 3× the stake), capped at 35%. At most one every 7 rounds, and not in the first 3.
- A casino trick (comps that keep you playing): listed under the tricks in `AGENTS.md`. Only practice chips, and the odds of the games don't change.
- Practice random events (coin rain, golden hand, hot streak, floor manager tip) get more likely after wrong answers.
