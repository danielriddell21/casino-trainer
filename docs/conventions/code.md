# Code

Everything is in `src/`, a folder for each area: `blackjack`, `roulette`, `practice`, `history`, `shop`, `career`, `friends`, `christmas`, the frame around them (`shell`) and what they share (`shared`, `styles`). The first line of each file says what it owns. `src/main.ts` puts the page together and opens the app. `rules.js` stays outside, in plain JavaScript, because the table server and its tests read it as it is.

`rules.js`, `src/shared/seasons.ts` and the components are the models to follow. Most `.ts` files came over from the old scripts and are denser: they move towards this as areas are worked on, never in one reformat.

- **Components draw, `.ts` files decide.** What the app keeps (`G`, `SHOP`, `HS`) is plain data. Each area works out what it shows in one function (`feltNow`, `frontNow`), and its component reads that and nothing else. After a change the area redraws (`Screen`, in `src/shared/screen.svelte.ts`). Always hand the component a new object, or it won't notice.
- **No markup in strings,** except drawings (`{@html fm(…)}`) and the coach's own bold words. Popups are snippets, opened with `xmod(snippet, props)`.
- **A line break between two tags is nothing,** as in JSX (`svelte.config.js`). Write a space that should show on the line.
- **Things that fly aren't components:** chips in the air, confetti, snow and the cards a dealer clears are copies moved by hand, so a redraw never cuts them short.
- **One home for each rule, number and formatter.** Look for the one that exists before writing another: a payout lives in `rules.js`, a default in `DEF` or `RULES`, a price in the shop list.
- **One area a file,** opened by a comment that says what it owns and what may surprise the next reader. The rule behind a piece of code sits beside it, so these pages only hold what no single place can.
- **Names say it.** New functions are whole words, starting with their area: `shopOpen`, `historyDay`. An old short name changes when its code does.
- **One statement a line** in new code, and no nested ternaries (SonarCloud flags them).
- **One writer for each `ct_` key.** Everyone else asks that area.
- **Files loaded later plug in.** Career mode, its music, friends and the season are fetched only when needed (`fetched()` in `src/shared/core.ts`, then `import()`). They join the app at named moments, `hook('drawn', …)`, listed above `HOOKS` in `src/shared/core.ts`, or are called by name like `app.Friends`. They never replace its functions: a built file can't be changed from outside.
- **A new season** is an entry in `SEASONS` (`src/shared/seasons.ts`) and a file. Nothing else in the app knows which season it is.
- **Names are open to the tests.** The test build puts every name at the top of a `.ts` file on the page (`tools/for-tests.ts`), career mode and friends aside. Two files with one name would hide one of them from the tests.
- **A push moves code or changes what it does,** one or the other, so a move can be checked by nothing having changed.
- **Unused code goes** in the push that stops using it. Git keeps it.
- **Types are checked** by `npm run check`, warnings included. New code says its types; the older files say only what the check can't work out.
- **Files carry a fingerprint** in their names, put there by the build. A phone keeps a file for as long as its name stays the same, and `public/sw.js` replaces the version it has only once all of the new one has arrived.
- **What goes live is not what the tests open:** `tests/live.mjs` opens the real build, where a name one file changes in another shows up as an error.
