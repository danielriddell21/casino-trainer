# Play with friends

Shipped: v2.1.7, as an experiment. Settings → Feel → Play with friends, off by default. Turning it on asks "Are you sure?" first, as Dan wanted; turning it off doesn't. It stands in for a test site.

It is Play mode with friends in the seats bots fill, and nothing more. Blackjack only for now.

- With the switch on, a + seat also offers Host a table (you get a 5-letter code to share) and Join with a code. The code and the turn clock sit in the corner of the felt; tapping them opens the table's sheet: share, leave.
- The host sits first, then the seats from left to right. Everyone sees the host's card backs, table colour and pattern. The host adds and removes the bots.
- It is the normal Play table: the coach, the mistake check, stats and History all count. Off at a shared table, so nobody is kept waiting: pauses to explain bots, betting behind, tipping, random events and the "Rough run" popup.
- The table uses the default rules, whatever your own are. Yours come back when you leave.
- Bets left on the table ride only once you tap Deal, so someone who has walked away sits out instead of losing hand after hand.

## Dropping off

The iPhone cuts the line whenever the app leaves the screen. The app dials again when it comes back, when the phone is online again, and when a check gets no answer for 2.5 seconds. The table waits 10 seconds for you before it plays on without you. Your seat is kept for 3 minutes, and other players see Away. After 5 failed tries it reloads the page once, because of a Safari bug (WebKit 308073) that can block every new connection.

`ct_fr` remembers the seat. The pot on the phone moves by whatever the table's copy of it moved, so a hand that ended while you were gone is paid or lost when you return, and coins from Practice are kept. If the seat or the table is gone, an unfinished hand can't be settled, so its bet comes back.

## What the table server sees

Your Table name, a random ID, pot, bets, £2 colour and cosmetics. A table is wiped an hour after the last player leaves.

## Limits

- The table only knows the pot you sat down with. Leave and join again to bring more.
- Only 5 can sit at a table: the host and 4 seats.
- Tests play it against the real table server code (`tests/friends.mjs`); reconnecting still needs trying on a real iPhone.
