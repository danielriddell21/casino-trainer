# Sounds and haptics

Shipped: haptics v0.4.0, sounds reworked in v1.1.2 and v1.2.0.

- Haptics on taps, wins and losses; on iPhone only taps can vibrate. Setting text: "Feel the fun" (v1.1.1).
- Game sounds only: cards dealt, ball spin, bounce and land, chips for a win in Play, coins in Practice, and a tick as a switch reaches its other side: the game switch ticks for a tap too (v2.4.1). Pushing snow away is silent (v2.4.1). They play on silent where the phone allows (v1.1.2).
- Sounds are on by default (v2.0.0). Before, they played only when the phone couldn't vibrate. Off stays off; the old default moved to On once (`ct_sndmig`).
- Coming back to the app brings the sound back (v2.4.1). iPhone can return it stopped while it says it runs, so `packages/state/sound.ts` watches its clock, stops and starts it, and makes a new one at the next tap if that fails. `soundNew` tells the music.
- Music plays in the [shop](shop.md) (v2.4.1) and in [career mode](career-mode.md) (v2.3.0). One switch, Music, turns both off, and so does turning Sounds off. A page asks for its tune with `tune()` (`packages/state/tune.ts`).
- Chips fly to the wallet on a Play win (v1.2.0). The pot goes up as each chip or coin lands, in Play and Practice, and side bet wins fly too (v2.0.3).
