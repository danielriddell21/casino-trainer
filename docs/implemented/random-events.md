# Random events

Shipped: Play bonuses in v1.5.3, one shared system for Play and Practice in v1.7.5, new chances and prizes in v1.7.7.

Designs: [random events](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-messages).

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
- Only a win in Play or a right answer in Practice can bring an event. The chance steps up with each one in a row: 1, 3, 6, 12, 24%, at the top from the 5th. A loss or wrong answer brings nothing and puts it back to 1%. In Practice an event also puts it back to 1%; in Play the run carries on.
- A push brings no event and keeps the run as it is. In Practice an answer given after opening the strategy card doesn't add to the run.
- Play and Practice have separate runs. Leaving the page for Practice, Play or History resets them; switching game in the same tab doesn't (`evTab`).
- Boost: at 24%, each win or right answer that brings no event adds 5% to the chance that the next prize moves up one size (`EVP.b`). An event or the end of the run clears it.
- Play prizes come out of a budget that grows by 75% of stake × house edge each round (`EVP.e`), so events never pay back more than the house takes and the coach's "zero is how the house wins" stays true. When the budget is short, the event pays the biggest prize it covers, and the wheel and slot only show prizes it can pay. Coin rain, the wheel and the slot need £1 in it, the gold chip 50p.
- How often, in simulation: every 62 hands at £10 blackjack and 52 spins at £10 roulette, paying back 61% and 30% of the house edge. Practice every 33 answers at 60% right, 14 at 80%, 8 at 95%.
- The same event never comes twice in a row. Nothing fires until the day's warm-up is done. State is saved in `ct_ev`.
- The heading says "On a roll!" after 3+ wins in a row, otherwise a neutral "One from the house".
- Tap to skip (v1.7.7, `fxRun`): while the wheel, slot or daily spin is moving, its button says "Tap to skip"; tapping that or the wheel or machine eases it to its result in a quarter second. The first 400ms ignore taps, and the result buttons ignore taps for a moment after a skip, so a double tap can't collect or pay £5 by accident. The scratch card's button reveals it. Coin rain ends once no coin is left.
- The scratch card hides its prize until scratched or revealed. The gold chip shows the equipped floor manager's face, flips over when tapped, and a second tap cashes it in.
- Coin rain (v1.7.3): 4 to 10 coins that add up to the prize (`EVRN`). Tap or swipe to grab; a finger grabs any coin within 30px. Each coin vanishes half a second after it lands (v1.7.5).
- The daily spin, streak rewards (their wheel still pays £50 to £150) and flash sales are separate.
- A casino trick (comps that keep you playing): listed under the tricks in `docs/conventions/coaching-and-tricks.md`. Only practice chips, and the odds of the games don't change.
