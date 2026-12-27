# Floor manager as the app's mascot

Make the floor manager a recurring character, the way Duolingo uses its owl.

## Done in v1.3.0

The redesign shipped: eleven managers with nine moods, unlocked and bought in the shop (`docs/implemented/floor-manager.md`). Ideas 3 (his voice in notifications) and 8 (guilt nudges, as three levels) shipped in v1.3.1. Idea 1 (his face on Coach tips and panels) and the risk-banner part of idea 2 shipped in v1.5.4 (`docs/implemented/in-game-messages.md`). The rest are about where he appears; the moods they need (wink, doubt, wince, watch, proud) already exist.

## Ideas

1. ~~**Face on coaching.**~~ Shipped in v1.5.4. A small avatar on Coach tips and panels whose mood matches the move: a nod for a right move, a raised eyebrow for "Are you sure?", a wince for a bust. Shown in Score mode only for the grade, never in Clean mode.
2. **Host of the daily loop.** He presents the warm-up ("Morning. Ten hands, three payouts"), the evening risk banner (checking his watch), the streak-lost popup and streak milestones (handing over a badge).
3. **Voice of the notifications.** Push texts written in his voice and signed by him. Web push on iPhone can't show a picture, so he appears once the notification is opened.
4. **The honest one.** After a trick lands (the "Feeling lucky" glow, a flash sale) he comes back later with a wink: "Tipping didn't change your odds. Nice of you though." Fits the honest-coaching rule.
5. **Promotions.** Play-mode level-ups become a short scene ("You're off the beginners' table") and he pins on your title.
6. **Empty states.** He points to Practice when the pot is too low, and holds the deck on the tap-to-start screen.
7. **Mood in the header.** The strategy card's button becomes his face and reacts to your last move. Closest to Duolingo, but adds to a full header.
8. **Guilt nudges.** Duolingo-style "These reminders don't seem to be working…". This is a dark pattern in itself: if built, list it under the tricks in `docs/conventions/coaching-and-tricks.md`.

## Open questions

- Which ideas to build, and in what order.
