# Coaching and casino tricks

## Coaching

![Move colours, the floor manager's faces and the three play modes](../images/coaching.webp)

- Play modes: Coach shows hints and mistake checks, Score counts right moves silently, Clean shows nothing.
- Hint detail (Short, Why, Maths) applies to both games. Short gives the answer, Why adds the reason, Maths adds the numbers.
- Stake advice is about 5% of the pot a spin or hand; the coach warns above 10% and, in Coach mode, asks with the big-bet panel.

## Tricks

The app copies casino tricks on purpose, so players learn to recognise them. Keep them within these limits:

- Only practice chips are ever at stake. Nothing involves real money.
- Never state something false about the odds. A trick may imply luck but must not claim it. Example: tipping the dealer starts a "Feeling lucky" glow on the Play table for the next hand or spin, and the odds don't change.
- Always offer a way out. The notifications popup has Skip next to Continue, and the phone's own permission prompt is the real consent.
- Coaching must stay honest. The coach tells players the truth (zero is the house edge, streaks don't matter, keep stakes at about 5% of the pot) even when a trick nearby suggests otherwise.
- Don't tell the player that a trick just happened: they are hidden on purpose (`docs/declined/naming-the-tricks.md`).
- Add new tricks only when asked, and list them here.

Current tricks: dealer tipping with "Feeling lucky" (offered after a win, and by tapping the spare-pence coins that sit before the chips; the chips shrink to 34px while they show), the "Continue" wording on the notifications popup, the Emoji boss manager that unlocks only while notifications are on, guilt nudges in ignored notifications, flash sales and coin expiry in the shop, and random events in Play and Practice (coin rain, scratch card, gold chip, bonus wheel, slot machine) that only happen with the coach off, only after a win or a right answer, and come more often the more you get in a row (`evPlay`, `evCheck`; see `docs/implemented/random-events.md`). Play prizes run from 25p to a rare £100 and never pay back more than 75% of what the house edge takes. The floor manager also nudges you to switch the coach off for bonuses (`coachAsk`: after 25 hands or spins in Coach, then every 100, three times at most, always with Stay in Coach). The daily spin stages a near miss (40% of prizes under £5 stop at the edge of a £10+ slice, "so close…") and offers a paid re-spin (£5, worth less on average, gives up the prize shown); it always has Skip. The floor manager's slot machine (a random event, `slotShow`) gives one free pull that always pays; 40% of pairs are staged as a near miss (two 7s, the third rolls slowly past the line and a winking manager face lands instead, "So close…"), and in Practice Pull again costs £5, is worth less on average and gives up the prize shown. A lost streak brings a guilt popup from the floor manager and a paid repair that doubles in price each use. Down £30 in a Play session brings the "Rough run · Win it back" popup (2× Practice coins for 10 minutes, with No thanks). Christmas crackers come with a blackjack or a winning number and pay 25p to £1. The Bullseye and Lucky dip badges reward luck, not skill, on purpose.
