# Christmas

Shipped: v2.1.0. Runs by itself from 1 December to 5 January, and one switch turns it off: Settings, Feel, Seasonal effects.

- **Files:** `christmas.js` (snow, crackers, the presents popup) is loaded only in season with the setting on, so the rest of the year costs nothing. `index.html` keeps what is needed all year: the dates (`xmDate`, `xmOn`), the hat (`fmHat`), the prizes and the rules for winning them (`xRule`).
- **Snow:** settles on all three pages, the bar and the two pull-down cards, seen from above. A page's snow is one layer from the top of the screen, so the header lies under it too. Each page has a small depth map (`Snow`), drawn with WebGL. Words, numbers and icons are kept clear (`warm`); buttons, cards and chips let it creep a little over any edge (`skins`). The pattern is random each time.
- **What moves it:** a finger, a page swipe, a tap, a card or chip landing, the dealer's stack or pile leaving the table (`Xmas.haul`), a pull-down card, a scroll, a sliding switch, and the wheel, which flings its own off. Undo only disturbs the snow by its chip. It grows back.
- **Opening the app (v2.1.7):** the snow is built one piece at a time (grain, painter, drifts), then fades in already settled. Before, it was built twice and grew in, which repainted the whole screen about ten times a second for the first 10 seconds or so. `XOPEN` marks the opening; a paint is the expensive part, so nothing may repaint on a timer while the app starts.
- **Shake (v2.1.3):** shaking the phone slides all of the page's snow off the bottom, with the bar's and any open card's. It starts to settle again after 5 seconds. The first one wins the Avalanche badge. iPhone needs permission for motion, and forgets it each time the app closes. A popup offers it once, on the second visit of the season; after that only the switch in Settings, Feel, Shake gestures asks (v2.1.5: it used to ask on the first tap of every visit).
- **Look:** settled with Dan on a slider: `XLN` .45 (lines inside the snow), `XAM` .7 (amount). Realistic, smooth and flat styles were tried and dropped.
- **Hat:** the equipped floor manager wears a Santa hat; the Shop shows everyone in their own. The snowman keeps his top hat.
- **Crackers:** a blackjack, or a winning straight-up number, earns one: a single snap, a paper hat until the next hand or spin, a joke, and 25p to £1 (47.5p on average, about 2p a hand, inside the 75% limit on Play prizes).
- **Presents:** opening the app in season gives the snowman, snow coins, the Snowfall win effect and the Merry Christmas badge, once, for good (`ct_xday`).
- **Earned** (`ct_xrw`): Wrapping paper card backs (3 crackers), Gingerbread felt (5 days played in one season), Snow angel badge (a table cleared by finger), Avalanche badge (the phone shaken), Bah humbug badge (Seasonal effects turned off).
- **Notification:** one on Christmas Day from the Worker (`xmas`), between 10:00 and 21:00. It never carries guilt, and ignoring it doesn't count.
- **Tests:** the other tests move the page's calendar out of the season (`tests/season.mjs`). `XMAS=1` runs any of them with Christmas on.
- Declined: a daily Secret Santa, a tipsy floor manager, snow caps along the top edges.
