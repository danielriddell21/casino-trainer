# Floor manager as the app's mascot

Make the floor manager a recurring character, the way Duolingo uses its owl.

## Today

He is a round yellow face with a top hat, drawn in `FMM` with four moods: happy, sad, smug and wow. He appears in the intro and notifications popup, the streak envelope, the "stops by" tip visit, the golden-hand and coin-rain toasts, the streak-lost popup and the tip thank-you.

## Redesign

Turn the emoji face into a person, keeping the top hat:

- White skin, ears, hair at the sides of the hat, eyebrows, eyes, nose and mouth.
- A collar and bow tie so he reads as casino staff.
- Same four moods, plus any new ones below, drawn on the same face so he stays recognisable.
- Still an inline SVG in `FMM`, sized by `fm(mood, px)`.

## Ideas

1. **Face on coaching.** A small avatar on Coach tips and panels whose mood matches the move: a nod for a right move, a raised eyebrow for "Are you sure?", a wince for a bust. Shown in Score mode only for the grade, never in Clean mode.
2. **Host of the daily loop.** He presents the warm-up ("Morning. Ten hands, three payouts"), the evening risk banner (checking his watch), the streak-lost popup and streak milestones (handing over a badge).
3. **Voice of the notifications.** Push texts written in his voice and signed by him. Web push on iPhone can't show a picture, so he appears once the notification is opened.
4. **The honest one.** After a trick lands (the "Feeling lucky" glow, a flash sale) he comes back later with a wink: "Tipping didn't change your odds. Nice of you though." Fits the honest-coaching rule.
5. **Promotions.** Play-mode level-ups become a short scene ("You're off the beginners' table") and he pins on your title.
6. **Empty states.** He points to Practice when the pot is too low, and holds the deck on the tap-to-start screen.
7. **Mood in the header.** The 💡 play-mode icon becomes his face and reacts to your last move. Closest to Duolingo, but adds to a full header.
8. **Guilt nudges.** Duolingo-style "These reminders don't seem to be working…". This is a dark pattern in itself: if built, list it under the tricks in `AGENTS.md`.

## Open questions

- Which ideas to build, and in what order.
- How many expressions the redesign needs (one per idea above, at most).
