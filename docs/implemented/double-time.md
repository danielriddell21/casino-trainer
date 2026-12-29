# Double Time

Shipped: v2.5.0. One of the machines in [After hours](../ideas/after-hours.md).

Designs: [the other games](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniOthers).

- Questions come down a road and meet a line on the beat. Tap the answer as each one does. The line pulses on every beat, so it can be played with the sound off.
- Blackjack asks for the best move. Roulette asks what a bet pays, and shows it by its name or by its numbers. It asks about four bets only (six line, corner, split, straight), so the four buttons never change.
- The nearer the beat, the more points: Perfect 100, Good 70, Right 40. Every ten in a row multiply them by one more, up to 4.
- The song starts at 92 beats a minute and goes one faster with each right answer, up to 140. A mistake takes 8 off and leaves a rest, with the right answer on the road.
- 20 right in a row starts double time: a question every 2 beats in place of 4, on a purple road. A mistake ends it.
- Three mistakes end the run. A question let past the line is one too, but it isn't kept in Mistakes, as nothing was answered wrong.
- A tap counts only when a question is close to the line, so a double tap never answers the next one. A finger answers as it comes down, not as it lifts. The keys 1 to 4 answer too.
- With Animations off nothing moves. One question waits at the line, the coach says why after each answer, and Next brings another. Each right answer is worth 70 points.
- The band is drawn by the app (`sfx`). The drums follow Sounds, and the bass follows Music as well.
- The rules of the song are in `apps/arcade/double-time/song.ts`, with no screen in them. All luck comes from the run, so friends can be given the same song later.
