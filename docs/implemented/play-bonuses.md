# Play bonuses

Shipped: v1.5.3.

- After a hand or spin in Play, a bonus may appear: a scratch card, a gold chip or coin rain (25p a coin, up to £3.50). The scratch card hides its prize until scratched; the gold chip shows the equipped floor manager's face (no hat or clothes) with gold glints, and flips over when tapped, then a second tap cashes it in.
- Scratch card and gold chip amounts follow a curve (`EVAMT`): 25p 28.5%, 50p 22%, £1 16%, £2 11%, £5 7.5%, £10 5%, £25 3.5%, £50 2.5%, £100 1.8%, £250 1.2%, £500 1%. About £13.40 on average before the cap below.
- Base chance 3%. It rises after 3+ losses in a row, 3+ wins in a row, an up-and-down run (win, loss, win, loss) or a big win (at least £25 and 3× the stake), capped at 35%. At most one every 7 rounds, and not in the first 3.
- Bonuses never pay back more than 40% of what the house edge has taken in Play (`EVP.e` grows by 40% of stake × edge each round; a bonus spends it, and a prize too big for it steps down the curve). Playing still costs on average, so the coach's "zero is how the house wins" stays true.
- The heading follows what happened: "Rough run?" only after 3+ losses in a row, otherwise a neutral "One from the house" (or the win streak, up-and-down or big-win line).
- A casino trick (comps that keep you playing): listed under the tricks in `AGENTS.md`. Only practice chips, and the odds of the games don't change.
- Practice random events (coin rain, golden hand, hot streak, floor manager's slot machine) get more likely after wrong answers.
- Coin rain (v1.7.3, landing fixed in v1.7.4): tap or swipe to grab; a finger grabs any coin within 30px, and coins land at the bottom of the screen and pile up for about 2 seconds before fading.
