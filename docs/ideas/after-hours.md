# After hours: secret practice games

Designs: [the two runners](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniRunners), [the other games](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniOthers), [ways to find them](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniUnlock), [the arcade and friends](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#artboard-MiniLobby).

Six arcade games that ask the same things Practice does. Chosen in December 2026, not built. Names, characters and art are our own.

## The games

Each has a blackjack and a roulette version. The player is a chip with legs.

| Game | How it plays | Opens with | Clue | With friends |
|---|---|---|---|---|
| Pit Run | Three lanes, endless. Swipe to the lane with the right answer. A wrong lane brings the boss, a second soon after ends the run | 15 right in one Storm | Ride out a Storm | Yes |
| Loose Chip | Side-on and fast. Jump to hit, jump twice to double, roll under to stand, jump a fork to split. In roulette, jump for yes. A mistake scatters your coins | 20 right in a row | Keep it rolling | Yes |
| Double Time | Hands or bets come down on the beat. Tap the answer as each meets the line, which pulses when sound is off | 10 right in a row, under 3 seconds each | Stay on the beat | Yes |
| Stack 21 | Cards fall. Build columns of exactly 21. In roulette, chips fall and you build each win | Practice on 21 different days | Keep coming back | Solo |
| Snake Eyes | Eat cards to exactly 21, or numbers in the order they sit on the wheel | Fixing 10 mistakes | Once bitten | Solo |
| Cut the Deck | Hands fly up. Slice the ones to hit, let the ones to stand on fall. In roulette, slice the numbers a bet covers. Three wrong ends it | A Sudden death run of 15 | Make the cut | Yes |

- Every answer is the coach's. Coins pay like the rest of Practice, and wrong answers go to Mistakes.
- They speed up only while the player is right.
- With Animations off, nothing scrolls: the player answers one question at a time. Not drawn yet.

## Finding them

- A row at the foot of the Practice hub, After hours, opens the casino after closing. Each game is an arcade machine, and a swipe goes to the next.
- An open machine is lit and plays by itself. A closed one is under a dust sheet, with its name, clue, what to do and how far you are. Its button starts the practice that opens it.
- The floor manager says when a machine opens.

## With friends

There is one kind of multiplayer: the [friends table](../implemented/play-with-friends.md). A machine is one more thing the host can move it to.

- The host picks a machine and taps Bring the table. Everyone gets the vote they get when the host changes game.
- All race on the same questions, with live scores, and keep the coins they win. Bots sit it out. Then they go again, or back to the table in the same seats.
- One player having a machine open is enough for the whole table.
- Whoever is out early can watch, cheer or fix their mistakes.
- Stack 21 and Snake Eyes go at each player's own pace, so they never offer to bring the table.

## Before building

- Order: the arcade and Pit Run, solo, then the other games, then friends.
- Best scores in Storm and Sudden death and the longest run of right answers are saved already. Check which of the other counts are, and add the missing ones.
- The table server knows only blackjack and roulette (`ASKS.game` in `workers/tables/room.js`), so races are new work there.
- Coins won while seated can't be bet until you sit down again. See [play with friends](play-with-friends.md).
- Swiping between machines and inside the games needs its rows in [gestures.md](../conventions/gestures.md).

## Dropped

Rush Hour: you were the dealer, paying wins before the players lost patience. Cut the Deck took its place.
