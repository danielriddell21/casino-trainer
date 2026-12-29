# Sounds and haptics

Shipped: haptics v0.4.0, sounds reworked in v1.1.2 and v1.2.0.

- Haptics on taps, wins and losses. An iPhone buzzes only when a finger taps a button, always with the same single tick, so what else matters there needs a sound. Setting text: "Feel the fun" (v1.1.1).
- That tick comes from a hidden iPhone switch in each button (`hapWatch` in `packages/state/core.ts`). Career mode and the Christmas popups have it too since v2.4.1.
- The sounds, by what they are for. They play on silent where the phone allows (v1.1.2):

| Sound | When |
|---|---|
| Card flick | A card dealt, and a bonus envelope opened |
| Card snap | A card turned over |
| Ball | Rolls, bounces, ticks past the last pockets and lands |
| Chip click | A chip put down in either game (v2.4.1), a win reaching the pot, the gold chip turned over, the slot machine pulled |
| Coin chime | Coins paid into the pot |
| Tick | The game switch, the chip bar, page swipes and the sliding switches as they reach another side, by tap or drag (v2.4.1). Also the bet ring, the week bar, the reels, and a prize wheel as each prize passes the pointer |
| Two notes | Right in Practice, or your turn at a shared table (v2.4.1) |
| Low note | Wrong in Practice (v2.4.1) |
| Kick, clap, hat and bass | The band in [Double Time](double-time.md) (v2.5.0). The bass is music, so it follows the Music switch too |
| Three notes | A badge, a shop item or a floor manager won. One chime, however many come at once (v2.4.1) |
| Fanfare | A career mission, boss or shift passed (v2.4.1) |

- The cards are recordings of real ones (v2.4.7, `packages/state/card-clips.ts`), as the drawn one was only a short hiss. They are by Kenney ([kenney.nl](https://kenney.nl), CC0, so free to use). Each has a few takes, and never the same one twice in a row. Every other sound is drawn by the app.
- Silent on purpose: losing, a push, clearing snow, scratching a card, and every other button and message.
- Nothing sounds before the first tap: a phone would hold it back and play it late.
- Sounds are on by default (v2.0.0). Before, they played only when the phone couldn't vibrate. Off stays off; the old default moved to On once (`ct_sndmig`). A plain switch since v2.4.1.
- Every sound and tune plays through Web Audio first, which starts soonest. When that fails, all of them fall back on sound files put together on the phone, until the app is closed (v2.4.7, `packages/state/sound-files.ts`). Anywhere, that is when Web Audio doesn't run after a tap. On iPhone and iPad it is also once the app was left or interrupted, or Sounds switched on again: there Web Audio can say it runs, with its clock moving, while nothing is heard, from new ones too, so nothing else tells.
- Coming back to the app brings the sound back (v2.4.1): the first tap after coming back makes everything that plays anew, and so does switching Sounds on (`packages/state/sound.ts`). It doesn't rely on iPhone saying the app was left. `soundNew` tells the music.
- The sounds of play are drawn as the app is left and loaded at the first tap after it. An iPhone still takes a moment to start a file, and the debug screen says how long. A new tune starts once what is drawn lasts longer than drawing the rest will take, and goes over to the whole tune at a bar line. The ball and the music stop at once, not with a fade: an iPhone doesn't let a page change how loud a file plays.
- Music plays in the [shop](shop.md) (v2.4.1) and in [career mode](career-mode.md) (v2.3.0). One switch, Music, turns both off, and so does turning Sounds off. A page asks for its tune with `tune()` (`packages/state/tune.ts`).
- Chips fly to the wallet on a Play win (v1.2.0). The pot goes up as each chip or coin lands, in Play and Practice, and side bet wins fly too (v2.0.3).
