# Code

`rules.js` is the model to follow. `index.html` is older and denser: it moves towards this as areas are worked on, never in one reformat.

- **One home for each rule, number and formatter.** Look for the one that exists before writing another: a payout lives in `rules.js`, a default in `DEF` or `RULES`, a price in the shop list.
- **One area a file or section,** opened by a comment that says what it owns and what may surprise the next reader. The rule behind a piece of code sits beside it, so these pages only hold what no single place can.
- **Names say it.** New functions are whole words, starting with their area: `shopOpen`, `historyDay`. An old short name changes when its code does.
- **One statement a line** in new code, and no nested ternaries (SonarCloud flags them).
- **One writer for each `ct_` key.** Everyone else asks that area.
- **Optional files plug in.** `friends.js`, `career.js` and `christmas.js` are called through hooks in the app. They don't replace its functions.
- **Names are global.** Two functions with one name don't fail, the later one silently wins. `tests/conventions.mjs` catches it.
- **A push moves code or changes what it does,** one or the other, so a move can be checked by nothing having changed.
- **Unused code goes** in the push that stops using it. Git keeps it.
- No framework, bundler or TypeScript: the files in the repo are the files a phone gets.
