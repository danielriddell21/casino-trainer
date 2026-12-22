# Random events

Shipped: Play bonuses in v1.5.3, Practice events in the daily loop, one shared system for both in v1.7.5.

| Event | Play | Practice |
|---|---|---|
| Coin rain | 4 coins of 25p | 14 coins, scaled by the streak |
| Scratch card, gold chip, bonus wheel | 25p to £10 | 25p to £50 (the daily spin's odds, `DWP`) |
| Slot machine | 25p to £10, one free pull | 25p to £25, paid re-pull (see `slot-machine.md`) |
| Golden hand (5× coins), hot streak (next 5 right pay double) | No | Yes, they boost Practice answers |

- One saved state (`EVP`, stored as `ct_ev`) for both, so closing the app loses nothing. The same event never comes twice in a row, across Play and Practice.
- Base chance 4% a hand, spin or right answer. A run of wins or right answers adds 2% each from the 2nd, up to 15% in all in Play and 10% in Practice. No minimum gap and no guarantee. Nothing fires until the day's warm-up is done.
- Pick-me-up, Play only: 5% more for each loss from the 3rd in a row, up to 15% more.
- Coach mode cuts the Play chance by a quarter, because its hints help you win. Practice ignores the play mode; there, an answer given after opening the lookup doesn't build the run.
- Play prizes don't change with the bet: 25p 45%, 50p 30%, £1 15%, £2 7%, £5 2.5%, £10 0.5% (`EVAMT`). They come out of a budget that grows by 75% of stake × house edge each round (`EVP.e`). The next prize is drawn and held (`EVP.pend`) until the budget covers it, so small bets see events less often and events never pay back more than the house takes. The coach's "zero is how the house wins" stays true.
- How often, in simulation: £10 blackjack every 24 hands in Coach mode (19 without), £10 roulette every 22 spins (16), £2 roulette about every 39. Practice every 27 answers at 60% right, 16 at 80%, 11 at 95%.
- The heading follows what happened: "Rough run?" only after 3+ losses in a row, "On a roll!" after 3+ wins, otherwise a neutral "One from the house".
- The scratch card hides its prize until scratched. The gold chip shows the equipped floor manager's face, flips over when tapped, and a second tap cashes it in.
- Coin rain (v1.7.3, landing fixed in v1.7.4): tap or swipe to grab; a finger grabs any coin within 30px, and coins land at the bottom of the screen. Each one vanishes half a second after it lands (v1.7.5).
- The daily spin, streak rewards (their wheel still pays £50 to £150) and flash sales are separate.
- A casino trick (comps that keep you playing): listed under the tricks in `AGENTS.md`. Only practice chips, and the odds of the games don't change.
