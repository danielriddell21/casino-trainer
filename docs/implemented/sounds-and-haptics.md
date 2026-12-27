# Sounds and haptics

Shipped: haptics v0.4.0, sounds reworked in v1.1.2 and v1.2.0.

- Haptics on taps, wins and losses; on iPhone only taps can vibrate. Setting text: "Feel the fun" (v1.1.1).
- Game sounds only: cards dealt, ball spin, bounce and land, chips for a win in Play, coins in Practice, and a tick as a switch reaches its other side: the game switch ticks for a tap too (v2.4.1). Pushing snow away is silent (v2.4.1). They play on silent where the phone allows (v1.1.2).
- Sounds are on by default (v2.0.0). Before, they played only when the phone couldn't vibrate. Off stays off; the old default moved to On once (`ct_sndmig`).
- Coming back to the app brings the sound back (v2.4.1). iPhone can return it stopped while it says it runs, so `packages/state/sound.ts` watches its clock, stops and starts it, and makes a new one at the next tap if that fails. `soundNew` tells the music.
- Career mode has its own music, with its own switch (see [career mode](career-mode.md)).
- Chips fly to the wallet on a Play win (v1.2.0). The pot goes up as each chip or coin lands, in Play and Practice, and side bet wins fly too (v2.0.3).
