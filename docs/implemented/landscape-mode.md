# Landscape mode

Shipped: v1.5.0. GitHub Pages only; the claude.ai copy stays portrait.

Designs: [landscape](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-landscape).

![Landscape layout of every page](../images/layout-landscape.webp)

- Any landscape screen (phone on its side, iPad, desktop) gets the "chip rail" layout. The chip bar moves into the header.
- Play: the table fills the left side top to bottom, with bots seated either side of you. "On table" and the chips sit on a rail inside the felt along its bottom edge, only while betting. Stats are top right, buttons stacked bottom right with Deal and Spin last, matching between games.
- Practice: the hub in two columns (suggested set and Learn, then Drill and Challenge); in a set, the slim bar above the table and answers on the right. Feedback pops up over the table.
- Big screens scale the whole layout up (`lzoom()`: zoom up to 2x, from 1.15x), overlays included, so desktop looks like a larger phone layout rather than a small one in an empty room. Text never shrinks below portrait sizes.
- Settings: on phones, the back of the player card has the section names in a column on the left and the list beside it. History has a side menu for Rounds and Over time, and its page is up to 680px wide (v2.0.1). On phones the two cards put their buttons beside the chart, and the player card uses two columns.
- The Shop is a full page in two columns, window left and shelves right, 1,100px wide at most on desktop.
- Reading pages (History, the two cards, Shop, popups) scale to at most 1.35x so text isn't blown up; Play and Practice scale up to 2x.
- The "Turn your phone upright" overlay and the portrait orientation lock are gone; the manifest allows any orientation.
- The strategy card and the player card hang on the right at about portrait width (440px at most),
  with the table still showing beside them. A round in History and another player's details open in
  a floating box in the middle, which scrolls inside when it is long.
- Every landscape rule lives in one `@media (orientation:landscape)` block in `apps/shell/styles/landscape.css`, so it cannot reach portrait.

## Upright tablets and narrow windows (v2.4.5)

An upright screen 700px wide or more (an iPad, a narrow window on a computer) gets the phone's own layout, scaled up to fill it by the same `lzoom()`, with the bar along the bottom. The overlays scale as they do in landscape (`apps/shell/styles/upright.css`). Until then it had an old two-column layout that left most of the page empty. `tests/landscape.mjs` checks five sizes from 700x1000 to 1024x1366.

## Portrait lock

Portrait must not change by accident. `tests/portrait.mjs` screenshots every state (both games, Practice, the two cards, History, Settings, shop, intro) at 375x667, 393x737 and 430x932 with a fixed clock and seeded randomness, and fails on any pixel change against `tests/portrait/*.png`. Rebaseline only for an intended, approved portrait change: `UPDATE=1 node --test tests/portrait.mjs`.

`tests/landscape.mjs` checks that Play and Practice fit with no page scroll at seven sizes from 667x375 to 1920x1080, that the tabs sit in the header and that the stats never overlap the buttons.

## Options considered

Mocked up: a side rail with two columns (first build, rejected), a strip under the table (A), controls down both sides (B), stats and buttons right with chips under the table (C) and the chosen chip rail inside the table (D). The chip rail in portrait was mocked but not built: the rail text doesn't fit. Earlier: phone frame on desktop, scale to fit, rotate-your-phone overlay and desktop keyboard shortcuts were the alternatives. The strategy chart open beside the table is still an open idea; the keys are in [mouse-and-keyboard.md](mouse-and-keyboard.md).
