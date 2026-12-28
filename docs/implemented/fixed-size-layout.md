# Fixed-size layout

Shipped: v0.2.0, tightened in v1.1.2.

Designs: [page layouts](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-layouts).

![Portrait layout of every page](../images/layout-portrait.webp)

Pages fit 393x737 with no scrolling. Wallet, chip bar and button row keep a fixed size across games and states so switching doesn't shift anything (v1.1.2). The reason is in `docs/decisions/fixed-size-layout.md`.

Long pages (Bet plan, the player card, History) scroll inside their panel, never the page. Chip-bar text shrinks a step at a time to fit narrow phones; under 340px wide the header tightens and blackjack hides the unused £2 chip, and short portrait screens (under 600px tall) drop the stats row. Four split hands shrink to fit the seat. Tips and panels follow the table when the screen rotates. Table controls that aren't buttons get `role="button"` and work with Enter and Space.
