# Shop

Shipped: v0.6.0, new items in v0.7.0, new layout in v2.0.0.

Designs: [shop](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-shop).

- Cosmetics bought with chips: felt, card backs and faces, chips, wheel, ball, celebrations, frames, titles, coin skins. Nothing changes odds or payouts.
- Coin skins change the finish (Silver brighter, Rose warmer, Ancient worn), not the coin's colour (v1.2.1). The shop shows the same 25p, 50p, £1 and £2 coins as Practice, with the skin as a tint (`shCoin`, v2.0.3).
- Items and prices are in `SHOPI`.
- Floor managers (v1.3.0) are under You: they unlock through lesson units, streaks and badges before they can be bought; see `floor-manager.md`. Locked managers never go on sale.
- Flash sales: once a session has warmed up (15 Practice answers or Play hands and 5 minutes), a 35% chance of one unowned item 30%, 40% or 50% off for 1 to 3 hours (`saleMaybe`). Uncollected coins expire after 7 days (`coinExpire`).
- What moves wears what you use: winning chips fly to the pot in your chip set and edge, and cleared cards and bets keep their look and size (v2.4.8, `tests/sweep.mjs`).
- Coin rain falls over the whole screen; rain and celebrations have sounds (v1.2.0).

- Background sound (v2.4.1): "Through the doors", the casino floor heard from the shop (a slow jazz band far off, people talking, chips, a glass, a machine paying out), in `apps/shop/background.ts`. It plays while the shop is open and stops when you leave it or put the app away. It is fetched the first time you come in, and Music in Settings turns it off.

## Layout (v2.0.0)

- The shop is its own full page: its name, your pot and a ✕ on top, with no game switch, cards or bottom bar, as it sells for both games. ✕ or Escape goes back to the page and game you came from. It first sat between the header and the bar, which looked like being at a table.
- A window on top shows the tapped item on a small table, or on your player card with the floor manager, worn with everything you already use. The line under it says what it is or what unlocks it, with one button: Buy, Use it, how far short you are (goes to Practice), or the unlock rule.
- Floor managers, player card designs and strategy card looks have windows of their own (`shStage`). A manager's shows a big portrait, their line (`FMD[id][15]`, so every manager needs one), and how they look after a win, after a loss and engraved on your card (left out while a card design is worn, as it replaces the engraving). Small windows show only the portrait and line; a locked manager is a silhouette who says "We haven't met yet."
- Five tabs replace the 13 categories: Table, Cards, Chips, Wheel, You. For you comes first: ready to buy (cheapest first), nearly unlocked (with progress bars), won in career mode, yours.
- It opens on the flash sale when there is one, otherwise on your table.
- A shelf slides with a finger. With a mouse, an arrow shows at each end that has more past it (`Shelf.svelte`, v2.4.5).
- Buying is one tap with no popup. Undo gives the money back until you pick something else or leave.
- Tiles and the window use the app's own item styles: `shRules` makes every `body[data-s…]` rule also work on a `.pv` element. New items need no extra picture unless they are a wheel, ball or celebration (`WHL`, `BLS`, `SHC`).
- Wheels (`WHL`) only change the rim, band, cone and metal: pockets and numbers are the same on all of them. Balls (`BLS`) have a ring so they show in any pocket and on any rim (`tests/shop.mjs` checks every pair).
- Career items carry their city as the sixth value in `SHOPI`. Nothing about career mode shows before the first win.

## Card designs and looks (v2.0.0)

- Player card designs (`art`) are printed on the card in its own ink, so every design works with every card colour. The drawings are SVGs made at start-up (style sheet `#arts`) and used as a mask. They don't print on the Settings side.
- Strategy card looks (`look`) set the paper, the ink and the four plays (`body[data-slook]`), in both games. H, S, D and Sp are always printed. Outside Classic, mastered squares show the look's full colours (hit has its own, `--hm`), squares still to learn are faded into the paper (`--fd`), and weak spots get a ring and a badge in the card's ink.
- Clear view is the colour-blind-friendly look. Everyone owns it from the start, with nothing to buy or unlock: any item with no price and no rule works this way (`shFree`). A new look must keep the four plays easy to tell apart for red-, green- and blue-blind players.

## Unlocks (v1.4.0)

Every item except the first in its category (the free default) and Clear view must be unlocked before it can be bought, as floor managers already were. Rules are in `SHOPU` in `apps/shop/shop.ts`; floor managers keep theirs in `FMD`.

- Locked items show their name with a dimmed swatch, a 🔒 and the rule ("🔒 Pass Soft hands"). Tapping one shows it in the window with what unlocks it. Floor managers still show as `???`.
- Items already owned stay owned. Items already unlockable when v1.4.0 first opens are marked as seen (`ct_shmig`, `ct_shu`), so existing players aren't hit with a wall of popups.
- A new unlock gets an "Unlocked" popup with a See shop button: at most one a session, after the day's warm-up, shared with the floor manager popup (`fmCheck`, `shCheck`).
- Locked items never go on sale. Prices are unchanged.
- GitHub Pages only: the claude.ai copy keeps buy-anything shopping.

| Category | Item (price) and unlock |
|---|---|
| Table felt | Ocean blue (60) First steps badge; Burgundy (90) 3-day streak; Midnight (150) Pass Stiff hands; Royal purple (250) Pass Soft hands; Gilded (1500) Chart 50% badge; Midnight blue (2000) High mileage badge (v1.5.7) |
| Card backs | Classic blue (50) First steps badge; Racing green (80) Pass Twelves; Gold leaf (300) 7-day streak; Art Deco (600) Keep the 20 badge; Diamond (2500) Chart master badge; Royale stripes (400) Regular badge (v1.5.7) |
| Chip sets | Pastel (120) 3-day streak; Neon (300) Pass Low totals & doubles; Black & gold (900) Soft touch badge; Platinum (1500) Bankroll badge (v1.5.7) |
| Wheel | Black & gold (400) Payout pro badge; Neon (1200) 14-day streak; Mahogany (800) Wheel watcher badge (v1.5.7); Sapphire (300) Pass Soft hands; Rose gold (600) 7-day streak; Art Deco (1000) Keep the 20 badge; Marble (1600) Sharp badge; Starlight (2500) Month streak badge (v2.0.0) |
| Ball | Gold (250) 3-day streak; Crystal (800) Storm 20 badge; Ruby (1200) Bullseye badge (v1.5.7); Rose gold (150) First steps badge; Pearl (400) Pass Pairs; Jade (600) 7-day streak; Eight ball (900) Survivor badge; Glow (1500) Storm 40 badge (v2.0.0) |
| Celebrations | Confetti (150) First steps badge; Gold sparks (400) Pass Low totals & doubles; Fireworks (1000) Storm 40 badge; Flames (900) Hot hand badge; Golden rain (2000) Lucky dip badge (v1.5.7) |
| Profile frames | Silver (200) 3-day streak; Gold (1000) 7-day streak; Diamond (3000) Month streak badge; Platinum (4000) High roller badge (v1.5.7) |
| Player card designs | Suits (150) First steps badge; Deco fans (400) Pass Twelves; Banknote (600) 7-day streak; Wheel (800) Payout pro badge; Royal flush (1200) Pair master badge; Skyline (2000) Month streak badge (v2.0.0) |
| Strategy card looks | Clear view free for everyone; Vintage (250) 3-day streak; Midnight (500) Pass Pairs; Blueprint (900) Chart 50% badge; Neon (1500) Chart master badge (v2.0.0) |
| Titles | Card Shark (500) Pair master badge; High Roller (2000) Survivor badge; Whale (5000) Path complete badge; The Professor (1500) Sharp badge; Ice cold (1500) Cool head badge (v1.5.7) |
| Card faces | Four-colour (150) First steps badge; Jumbo (250) Pass Stiff hands; Vintage (400) Pass Low totals & doubles; Minimal (700) Chart 25% badge; Ivory classic (600) Scholar badge (v1.5.7) |
| Felt designs | Printed logo (200) 3-day streak; Gold leaf 3:2 (500) Pass Pairs; Velvet (800) Week streak badge |
| Coins | Silver (150) 3-day streak; Rose gold (300) Pass Soft hands; Ancient (600) Stiff upper lip badge; Black & gold (800) Natural badge (v1.5.7) |
| Chip edges | Dots (150) Pass Stiff hands; Double ring (300) Pass Twelves; Gold rim (700) Pair master badge; Brass rim (900) Good tipper badge (v1.5.7) |
