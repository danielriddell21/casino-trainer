# Tidy the code

Split `index.html` (515 KB, about 700 functions that can all see each other) into plain files by area, fix what turns up, and drop what nothing uses. No build step and no rewrite. It happens on one branch, a step a commit, and nothing goes live until Dan merges it.

![One index.html becomes a file for each area](../images/app-split.png)

## Steps

1. **Tests first.** Done: every function runs, 99% of the code, and all of what handles money and saves (`docs/conventions/testing.md`).
2. **One test server.** Done: `tests/serve.mjs`.
3. **Fix and drop.** Done: the two lists below, each fix with a test that failed before it.
4. **Styles** move to `css/`, in the same order. Colours, text sizes, corners and layers get names in one place: today there are about 520 colours and 40 text sizes.
5. **Scripts** move to `js/`: core, blackjack, roulette, practice, shop, history, player card, settings, welcome, daily (warm-up, streak, nudges and reminders), events, floor managers, navigation, and starting the app last. Only moves.
6. **Offline mode** caches the new files, with the version in their addresses, so a phone never mixes old and new.
7. **Christmas** uses hooks. Today `christmas.js` replaces 10 of the app's functions, such as `render` and `show`.

A trial split into 26 scripts and one stylesheet opened with no errors and passed the app tests, except two that open the page from disk (step 2 fixes those).

## To fix

Each of these is fixed, with a test:

- The Maths hints showed side bet edges far too low, because two functions were called `pct`.
- Not having enough money showed as a gold reward toast with the happy buzz in some places, and was called coins or practice chips in others.
- At a career boss table the money sat on the opposite sides from the hands, and your cards a little lower than the boss's.
- Snow never came back if the phone kept the graphics it is painted with, and swiping in career mode cleared snow off the table underneath.

## Dropped

Gone, because nothing used it: `whyOld`, `swLabel`, `yday`, `money`, `renderLvl`, the hidden casino visit page, the Aces side bet, insurance, three buttons that no longer exist, the last roulette bet's chip stack, and the styles for seven names that appear nowhere. What players saved stays on their phones, and an old hand with insurance still shows it in History.
