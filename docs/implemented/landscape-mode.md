# Landscape mode

Shipped: v1.5.0. GitHub Pages only; the claude.ai copy stays portrait.

- Any landscape screen (phone on its side, iPad, desktop) gets a two-column layout: the table on the left; stats, chip bar and buttons on the right. The bottom tabs become a side rail.
- Practice follows the same split: drill table left; streak, mode, stats and answers right. Feedback pops up over the table.
- Guide pages scroll inside the panel.
- The "Turn your phone upright" overlay and the portrait orientation lock are gone; the manifest allows any orientation.
- Every landscape rule lives in one `@media (orientation:landscape)` block at the end of the nav styles in `index.html`, so it cannot reach portrait.

## Portrait lock

Portrait must not change by accident. `tests/portrait.mjs` screenshots 23 states (both games, Practice, Guide tabs, Settings tabs, profile, shop, intro) at 375x667, 393x737 and 430x932 with a fixed clock and seeded randomness, and fails on any pixel change against `tests/portrait/*.png`. Rebaseline only for an intended, approved portrait change: `UPDATE=1 node --test tests/portrait.mjs`.

`tests/landscape.mjs` checks that Play and Practice fit with no page scroll at 667x375, 852x393, 1180x820 and 1280x800.

## Options considered

Phone frame on desktop, scale to fit, rotate-your-phone overlay and desktop keyboard shortcuts were the alternatives. Keyboard shortcuts and the strategy chart open beside the table are still open ideas.
