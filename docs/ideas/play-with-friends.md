# Play with friends

Play mode with friends in the seats bots fill, and nothing more.

Built in v2.1.6 and not used by the app yet: the shared rules (`rules.js`), the table server and its version check (`tables/`), a player ID and Table name (`ct_me`), and hands that survive closing the app.

Still to do:

- Connect the app, behind a switch in Settings → Feel with an Experimental pill, off by default. There is no separate test site: that switch is how it gets tried. Host a table, join by code, the turn clock, and "away" on a player who has dropped off.
- Invites from a + seat. A link opens in Safari, not the Home Screen app, so friends who have the app type the code.
- Try reconnecting on a real iPhone first: a Safari bug (WebKit 308073) can hang it.
- Betting behind and Aces at a shared table.
- Privacy: a line on what the table server sees (Table name, pot, bets) and that a table is wiped an hour after the last player leaves.
