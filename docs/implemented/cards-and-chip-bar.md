# Strategy card, player card and chip bar

Shipped: v2.0.0.

Designs: [guide button](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-guide), [guide card](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-guide2), [profile button and bar](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-bar), [club card and chip bar](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-chipbar), [card holders](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-holders), [later card holders](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-holders2), [pulling the cards](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-pull), [swipes](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-swipes).

![Which swipe works where](../images/swipe-map.webp)

- The 📖 icon, the Guide tab and the Profile page are gone. Two cards hang from the top right instead: tap one or pull it down, and the small card grows into the big one. Swipe up, tap outside or press Escape to put it back.
- Closed, both cards hang from a big casino chip that drops in from the corner (`#hold`, v2.0.2). It hides their tops, so they never look stretched or cut off, whatever the height of the status bar. The player card hangs a little lower than the strategy card on purpose. The chip stays still, and tapping or pulling it moves the nearer card.
- The card never leaves your finger (v2.0.3): its bottom edge follows the pull exactly, from the small card to the full one, and the chip lifts out of the way. Before, the small card faded out about 100px before the big one came on screen, so it seemed to vanish. `tests/gestures.mjs` checks the edge against the finger.
- The small card keeps its look as it moves (v2.4.8): its colour, design, title and pot, or the strategy card's look and little chart. What moves is a copy (`.walf`, `.scardf`), and it had none of the card's styles, so iPhone drew it as a plain dark button. A style for a small card is written for its copy too.
- In landscape a pull to the left opens the cards as well: a pull down that starts at the top edge opens Control Centre, which a web page can't stop.
- The cards' touch areas reach a little past what shows, but never over the controls below (in History, Rounds / Over time).
- A drag that is cut short or lost (a call, Control Centre, a finger off the edge) settles where it got to, and the next touch always starts afresh.
- Strategy card: the chart with its key, roulette payouts and bet plan, play mode and hint detail. Mid-hand it marks your square.
- Player card: see [player-card.md](player-card.md). Swipe it sideways to turn it over to Settings and back. With the streak, badges or trophies open, swipe right to go back to its front.
- The cards sit side by side. Overlapped, a thumb hit the wrong one too easily.
- Chip bar: a casino chip rolls to the page you're on and opens into a gold bar with its name. Red for Play, blue for Practice, green for History. It can be dragged.
- The betting chips are always in full colour (v2.4.3), at both games; a gold ring marks the picked one. Before, the others were faded and looked switched off. Only a chip you can't use fades.
- The game switch slides with your finger, on every page.
- Swiping is on by default, and switched on once for existing players. The sideways swipe between the roulette board and the wheel track was removed, because it sat where you bet. So were the casino hand signals (tap your cards to hit, swipe across to stand), so that a swipe on the table always changes page. Every gesture is listed in `docs/conventions/gestures.md`.
- A sideways swipe on the roulette board or racetrack changes page, like the rest of the table. It takes a slide of 22px, and the tap under it is dropped, so it never bets.

## Options considered

For how a pulled card moves (v2.0.3): the small card as a pull tab under the big one, a short pull that drops the card by itself, and plain buttons with no chip.

For what the cards hang from (v2.0.2): a wallet, a wooden table rail, a fade, a brass slot, a brass clip and a velvet rope. For the guide button: the floor manager's face, a brass plaque on the table, tapping your score, and a chip that fans out. For the bar: a playing card standing up, line icons and a brass plate.
