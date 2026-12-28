# Play with friends

Shipped: blackjack in v2.1.7, as an experiment behind a switch. Roulette, the vote to change game and on for everyone in v2.2.0; the switch is gone.

Designs: [friends table](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-friends).

It is Play mode with friends in the seats bots fill, and nothing more.

- At blackjack, a + seat also offers Host a table (you get a 5-letter code to share) and Join with a code. The code and the clock sit in the corner of the felt, or beside the last number at roulette; tapping them opens the table's sheet: share, leave and, at roulette, who is here and which colour is theirs.
- A code that doesn't work brings the question back with the reason as its title, in red, and the code still there to put right (v2.4.1).
- The host sits first, then the seats from left to right. Everyone sees the host's card backs, table colour and pattern. The host adds and removes the bots.
- It is the normal Play table: the coach, the mistake check, stats and History all count. Off at a shared table, so nobody is kept waiting: pauses to explain bots, tipping, random events and the "Rough run" popup.
- The table uses the default rules, whatever your own are. Yours come back when you leave.
- A shared table runs by itself: 25 seconds to bet, then the cards are dealt or the wheel spins, sooner if everyone is ready. No chips down means sitting that one out. Without a shared table nothing starts by itself, with bots or without.
- Bets left on the table play again. Somebody who hasn't touched the screen for 90 seconds gets them back instead, so nobody who has walked away loses round after round.

## Who you are playing with

Tap a friend's seat for their player card and to bet behind them, as with a bot: see `player-sheet.md`. At roulette, their name in the table's sheet opens the card.

## Changing game

- Only the host can move the table. Tapping the other game in Play asks everyone; more than half have to say yes. The host counts as a yes; bots and people who are away don't count. No answer in 15 seconds is a no.
- The host can cancel while it is open. After a no they can ask again 20 seconds later.
- It happens between rounds: asked in a hand or a spin, the vote opens when that is over. Nothing is dealt while people decide, and chips that are down come back.
- A guest who taps the other game is asked if they want to leave the table. In Practice and History the game switch stays free.

## Roulette

Everyone bets on one layout and watches one wheel. Your own chips look as always; everyone else's are small, in their £2 colour. Zero gives half back, whatever your own setting is. Tap to drop the ball is off, as nobody can hold up the wheel.

## Dropping off

The iPhone cuts the line whenever the app leaves the screen. The app dials again when it comes back, when the phone is online again, and when a check gets no answer for 2.5 seconds. The table waits 10 seconds for you before it plays on without you. Your seat is kept for 3 minutes, and other players see Away. After 5 failed tries it reloads the page once, because of a Safari bug (WebKit 308073) that can block every new connection.

`ct_fr` remembers the seat. The pot on the phone moves by whatever the table's copy of it moved, so a hand that ended while you were gone is paid or lost when you return, and coins from Practice are kept. If the seat or the table is gone, an unfinished hand can't be settled, so its bet comes back.

## What the table server sees

Your Table name, a random ID, pot, bets, £2 colour, cosmetics and the badges and trophies you pinned. A table is wiped an hour after the last player leaves. The sheet with Host a table says so in one line (v2.4.3).

## Limits

- The table only knows the pot you sat down with. Leave and join again to bring more.
- A player who taps more than 200 changes without a pause is slowed to one a second; the table catches up with their chips by itself (v2.4.3).
- Only 5 can sit at a table: the host and 4 seats.
- Tests play it against the real table server code (the three `tests/friends*.mjs`); reconnecting still needs trying on a real iPhone.
