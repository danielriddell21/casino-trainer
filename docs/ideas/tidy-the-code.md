# Tidy the code

Split `index.html` (515 KB, about 700 functions that can all see each other) into plain files by area, fix what turns up, and drop what nothing uses. No build step and no rewrite. It happens on one branch, a step a commit, and nothing goes live until Dan merges it.

![One index.html becomes a file for each area](../images/app-split.png)

## Steps

1. **Tests first.** Reach the agreed coverage (`node tests/coverage.mjs`) while the code is still as it is, so the tests describe today's app. On v2.2.1 they run 90% of it, and 233 of 2,313 functions never run: mostly random events (15%), the daily wheel (8%), the casino tricks (29%) and reminders (55%).
2. **One test server.** Many test files have their own, with a fixed list of files. Give them one that serves the repo.
3. **Fix and drop.** The two lists below, each fix with a test that failed before it.
4. **Styles** move to `css/`, in the same order. Colours, text sizes, corners and layers get names in one place: today there are about 520 colours and 40 text sizes.
5. **Scripts** move to `js/`: core, blackjack, roulette, practice, shop, history, player card, settings, welcome, daily (warm-up, streak, nudges and reminders), events, floor managers, navigation, and starting the app last. Only moves.
6. **Offline mode** caches the new files, with the version in their addresses, so a phone never mixes old and new.
7. **Christmas** uses hooks. Today `christmas.js` replaces 10 of the app's functions, such as `render` and `show`.

A trial split into 26 scripts and one stylesheet opened with no errors and passed the app tests, except two that open the page from disk (step 2 fixes those).

## To fix

- The Maths hints show side bet edges far too low (Perfect Pairs 0.1%, really 4.1%; Top 3 0.2%, really 9.0%; 21+3 0.1%, really 3.7%). Two functions are called `pct` and the roulette one wins.
- Not having enough money shows as a gold reward toast with the happy buzz in some places, and as a tip in others, and calls the money coins in one and practice chips in the other.

## To drop or merge

- Never called: `whyOld`, `swLabel`, `yday`.
- Never run by any test, to check one by one: see the end of `node tests/coverage.mjs`.
- `sgn` and `money` are the same function; `hNet`, `pmSign`, `gbp` and `walFmt` overlap with them.
- Styles for names that appear nowhere else, such as `seathd`, `tipd`, `sph`, `phead`, `walf`, `scardf` and `hprog`.
