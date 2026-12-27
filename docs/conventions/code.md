# Code

The app is in `apps/`, a folder for each part, and what they share is in `packages/` ([parts.md](parts.md)). The first line of each file says what it owns. `apps/shell/main.ts` puts the page together and opens the app.

`packages/rules/rules.js`, `packages/state/seasons.ts` and the components are the models to follow. The other `.ts` files came over from the old scripts and are denser. They are being tidied an area at a time, in pushes that change nothing a player sees. The areas that are done are listed in `tools/strict.ts`.

- **Components draw, `.ts` files decide.** What the app keeps (`G`, `SHOP`, `HS`) is plain data. Each area works out what it shows in one function (`feltNow`, `frontNow`), and its component reads that and nothing else. After a change the area redraws (`Screen`, in `packages/state/screen.svelte.ts`). Always hand the component a new object, or it won't notice.
- **No markup in strings,** except drawings (`{@html fm(…)}`) and the coach's own bold words. Popups are snippets, opened with `xmod(snippet, props)`.
- **A line break between two tags is nothing,** as in JSX (`svelte.config.js`). Write a space that should show on the line.
- **Things that fly aren't components:** chips in the air, confetti, snow and the cards a dealer clears are copies moved by hand, so a redraw never cuts them short.
- **One home for each rule, number and formatter.** Look for the one that exists before writing another: a payout lives in `rules.js`, a default in `DEF` or `RULES`, a price in the shop list.
- **One area a file,** opened by a comment that says what it owns and what may surprise the next reader. The rule behind a piece of code sits beside it, so these pages only hold what no single place can.
- **Names say it.** New functions are whole words, starting with their area: `shopOpen`, `historyDay`. An old short name changes when its code does.
- **One statement a line** in new code, and no nested ternaries (SonarCloud flags them).
- **One writer for each `ct_` key.** Everyone else asks that area.
- **Files loaded later plug in.** Career mode, the music, friends and the season are fetched only when needed (`fetched()` in `packages/state/core.ts`, then `import()`). They join the app at named moments, `hook('drawn', …)`, listed above `HOOKS` in `packages/state/core.ts`, or are called by name like `app.Friends`. They never replace its functions: a built file can't be changed from outside.
- **A new season** is an entry in `SEASONS` (`packages/state/seasons.ts`) and a file. Nothing else in the app knows which season it is.
- **Names are open to the tests.** The test build puts every name at the top of a `.ts` file on the page (`tools/for-tests.ts`), career mode and friends aside. Two files with one name would hide one of them from the tests.
- **A push moves code or changes what it does,** one or the other, so a move can be checked by nothing having changed.
- **Unused code goes** in the push that stops using it. Git keeps it.
- **Types are checked** by `npm run check`, warnings included. The areas in `tools/strict.ts` are checked strictly, and no line in them is over 200 characters. In the others new code says its types, and the older files say only what the check can't work out.
- **Files carry a fingerprint** in their names, put there by the build. A phone keeps a file for as long as its name stays the same, and `public/sw.js` replaces the version it has only once all of the new one has arrived.
- **What goes live is not what the tests open:** `tests/live.mjs` opens the real build, where a name one file changes in another shows up as an error.
