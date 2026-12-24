# Strategy card, player card and chip bar

Shipped: v2.0.0.

![The two cards that hang from the top right](../images/pull-down-cards.png)

![Which swipe works where](../images/swipe-map.png)

- The 📖 icon, the Guide tab and the Profile page are gone. Two cards hang from the top right instead: tap one or pull it down, and it swings in at an angle. Swipe up, tap outside or press Escape to put it back.
- Closed, the cards sit just under the iPhone's status bar at their usual size (v2.0.1; in 2.0.0 the status bar's height was added to them). In landscape they sit whole, clear of the top edge, and a pull to the left opens them as well: a pull down that starts at the top edge opens Control Centre, which a web page can't stop.
- A drag that is cut short or lost (a call, Control Centre, a finger off the edge) settles where it got to, and the next touch always starts afresh.
- Strategy card: the chart with its key, roulette payouts and bet plan, play mode and hint detail. Mid-hand it marks your square.
- Player card: see [player-card.md](player-card.md). Swipe it sideways to turn it over to Settings and back. With the streak, badges or trophies open, swipe right to go back to its front.
- The cards sit side by side. Overlapped, a thumb hit the wrong one too easily.
- Chip bar: a casino chip rolls to the page you're on and opens into a gold bar with its name. Red for Play, blue for Practice, green for History. It can be dragged.
- The game switch slides with your finger, on every page.
- Swiping is on by default, and switched on once for existing players. The sideways swipe between the roulette board and the wheel track was removed, because it sat where you bet. So were the casino hand signals (tap your cards to hit, swipe across to stand), so that a swipe on the table always changes page. Every gesture is listed in `AGENTS.md`.
- A sideways swipe on the roulette board or racetrack changes page, like the rest of the table. It takes a slide of 22px, and the tap under it is dropped, so it never bets.

## Options considered

For the guide button: the floor manager's face, a brass plaque on the table, tapping your score, and a chip that fans out. For the bar: a playing card standing up, line icons and a brass plate.
