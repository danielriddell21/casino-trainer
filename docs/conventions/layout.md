# Layout

Designs: [page layouts](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-layouts), [landscape](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-landscape).

![Upright, sideways, both games alike, and the two pull-down cards](../images/pages.webp)

- Pages are fixed size with no scrolling. Test at 393x737 (iPhone).
- Portrait is locked: `tests/portrait.mjs` must pass with zero pixel changes. Rebaseline (`UPDATE=1`) only for a portrait change the user asked for.
- Upright screens 700px wide or more (iPads, narrow windows) show the phone layout scaled up to fill (`apps/shell/styles/upright.css`).
- Landscape (any landscape screen): the chip bar sits in the header; table on the left, full height, with the chip rail ("On table" and chips) inside the felt along its bottom edge; stats top right and buttons bottom right, Deal/Spin last. The Practice hub is two columns: suggested set and Learn on the left, Drill and Challenge on the right. The two cards hang on the right, never wider than 440px, with the table still showing beside them; closed, they hang low from the chip, so a pull can start clear of the top edge. History has Rounds / Over time as a side menu on the left, with the page beside it, 680px at most; on phones the strategy card is two columns (chart left; the explanation, key and switches right) and Settings puts its section names in a column on the left. A sheet (a round in History, another player) is a floating box, centred, that scrolls inside. Big screens zoom `.wrap`, `.nav`, tips and panels together (`lzoom()`, `--z`, up to 2x; tip and panel positions divide by `--z`); reading pages (History, the two cards, Shop, popups) stop at 1.35x (`--zt`). The Shop is two columns: window left, shelves right. All landscape CSS goes in the one `@media (orientation:landscape)` block after the nav styles, never in shared rules.
- Keep blackjack and roulette aligned: same header, table frame, chip bar and button row, with the same wording where the meaning is the same. Blocks keep a fixed size so switching games or states doesn't shift anything (player card 92px, chip bar 46px, button row 49px).
- Keep on-screen text short: one line where possible, and don't wrap a line that would fit.
- The header holds the game switch, player card and strategy card. Settings is the back of the player card: ⚙ or a sideways swipe turns it over, Flip back, Escape or another swipe turns it back, and the card always opens on its front. Controls that belong in the header stay there, not on the tables.
- The chip bar is drawn from one number, `CP` (0 Play, 1 Practice, 2 History): the chip rolls, changes colour (red, blue, green) and the gold bar slides with it.

![Buttons and controls: the main one is gold and on the right, one that can't be used fades in place](../images/buttons.webp)
