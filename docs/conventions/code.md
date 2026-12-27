# Code

`index.html` is only the page. Each area has its script in `js/` and its styles in `css/`, and the first line of each says what it owns. `js/core.js` comes first and `js/start.js`, which opens the app, comes last.

`rules.js` and `js/seasons.js` are the models to follow. Most of the other scripts are older and denser: they move towards this as areas are worked on, never in one reformat.

- **One home for each rule, number and formatter.** Look for the one that exists before writing another: a payout lives in `rules.js`, a default in `DEF` or `RULES`, a price in the shop list.
- **One area a file,** opened by a comment that says what it owns and what may surprise the next reader. The rule behind a piece of code sits beside it, so these pages only hold what no single place can.
- **Names say it.** New functions are whole words, starting with their area: `shopOpen`, `historyDay`. An old short name changes when its code does.
- **One statement a line** in new code, and no nested ternaries (SonarCloud flags them).
- **One writer for each `ct_` key.** Everyone else asks that area.
- **Files loaded later plug in.** Career mode, its music, friends and the season are fetched only when needed (`fileAddress`). They join the app at named moments, `hook('drawn', …)`, listed above `HOOKS` in `js/core.js`, or are called by name like `Friends`. They never replace its functions.
- **A new season** is an entry in `SEASONS` (`js/seasons.js`) and a file. Nothing else in the app knows which season it is.
- **Names are global.** Two functions with one name don't fail, the later one silently wins. `tests/conventions.mjs` catches it.
- **A push moves code or changes what it does,** one or the other, so a move can be checked by nothing having changed.
- **Unused code goes** in the push that stops using it. Git keeps it.
- **Types are checked, not written.** The scripts stay plain JavaScript and TypeScript only checks them (`tsc -p .`, and `tsc -p tests/tsconfig.rules.json` for `rules.js`, at its strictest). Where it can't tell, say it in a `/** @type */` comment. `tests/globals.d.ts` has what it can't see.
- **Addresses carry a fingerprint** (`node tools/stamp.mjs`). A phone keeps a file for as long as its address stays the same, and `sw.js` replaces the version it has only once all of the new one has arrived.
- No framework or bundler: the files in the repo are the files a phone gets.
