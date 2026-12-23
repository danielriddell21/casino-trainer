# Random events

Shipped: Play bonuses in v1.5.3, one shared system for Play and Practice in v1.7.5, new chances and prizes in v1.7.7.

Coach off only: Coach mode has no random events, in Play or Practice, and builds no chance.

| Prize | Coin rain | Gold chip | Scratch card | Bonus wheel | Slot machine |
|---|---|---|---|---|---|
| 25p | | | 15% | 14% | 12% |
| 50p | | 22% | 20% | 18% | 15% |
| £1 | 65% | 42% | 35% | 34% | 35% |
| £2 | 22% | 20% | 16% | 18% | 25% |
| £5 | 10% | 11% | 9% | 10% | 9.5% |
| £10 | 3% | 4% | 3% | 4% | 3% |
| £25 | | 1% | 1.3% | 1.5% | 0.5% |
| £50 | | | 0.5% | 0.5% | |
| £100 | | | 0.2% | | |
| Most in Practice (`EVCAP`) | £5 | £10 | £50 | £25 | £10 |

- Practice uses the same odds, with the top prizes cut to half the Play maximum (£12.50 rounds down to £10). It also has golden hand (5× coins) and hot streak (next 5 right pay double).
- Chance per hand, spin or right answer: 1%. In Play, 3, 6, 9 and 12 losses in a row make it 3, 6, 12 and 24%. Wins in Play and right answers in Practice make it 5, 10 and 15% at 5, 10 and 15 in a row. Ending the run puts it back to 1%. An event doesn't end the run.
- A push keeps the run as it is. In Practice a wrong answer ends the run and builds nothing, and an answer given after opening the lookup doesn't add to it.
- Play and Practice have separate runs. Leaving the tab for Practice, Play or Guide resets them; switching game in the same tab doesn't (`evTab`).
- Boost: past 15 in a row the chance stays at 15%, but at 20, 25, 30 and 35 there is a 3, 6, 12 and 24% chance that the prize moves up one size.
- Play prizes come out of a budget that grows by 75% of stake × house edge each round (`EVP.e`), so events never pay back more than the house takes and the coach's "zero is how the house wins" stays true. When the budget is short, the event pays the biggest prize it covers, and the wheel and slot only show prizes it can pay. Coin rain, the wheel and the slot need £1 in it, the gold chip 50p.
- How often, in simulation: every 68 hands at £10 blackjack and 69 spins at £10 roulette, paying back 58% and 23% of the house edge. Practice every 107 answers at 60% right, 36 at 80%, 11 at 95%.
- The same event never comes twice in a row. Nothing fires until the day's warm-up is done. State is saved in `ct_ev`.
- The heading follows what happened: "Rough run?" only after 3+ losses in a row, "On a roll!" after 3+ wins, otherwise a neutral "One from the house".
- Tap to skip (v1.7.7, `fxRun`): while the wheel, slot or daily spin is moving, its button says "Tap to skip"; tapping that or the wheel or machine eases it to its result in a quarter second. The first 400ms ignore taps, and the result buttons ignore taps for a moment after a skip, so a double tap can't collect or pay £5 by accident. The scratch card's button reveals it. Coin rain ends once no coin is left.
- The scratch card hides its prize until scratched or revealed. The gold chip shows the equipped floor manager's face, flips over when tapped, and a second tap cashes it in.
- Coin rain (v1.7.3): 4 to 10 coins that add up to the prize (`EVRN`). Tap or swipe to grab; a finger grabs any coin within 30px. Each coin vanishes half a second after it lands (v1.7.5).
- The daily spin, streak rewards (their wheel still pays £50 to £150) and flash sales are separate.
- A casino trick (comps that keep you playing): listed under the tricks in `AGENTS.md`. Only practice chips, and the odds of the games don't change.
