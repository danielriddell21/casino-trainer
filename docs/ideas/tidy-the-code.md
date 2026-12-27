# Tidy the code

`index.html` was 515 KB, with about 700 functions that could all see each other. It is now plain files by area, with what turned up fixed and what nothing used dropped. No build step and no rewrite.

![One index.html becomes a file for each area](../images/app-split.png)

## Done

1. **Tests first:** every function runs, and all of what handles money and saves ([testing.md](../conventions/testing.md)).
2. **Styles** in `css/` and **scripts** in `js/`, moved and not rewritten.
3. **Offline mode** keeps one whole version, and fetches only files that changed (`sw.js`, `tools/stamp.mjs`).
4. **Seasons** plug in through hooks. `christmas.js` used to replace 10 of the app's functions, such as `render` and `show`.
5. **Types** are checked in GitHub's tests, with nothing to build.

## Still to do

- Names in one place for colours, text sizes, corners and layers: there are about 520 colours and 40 text sizes.
- The dense older code gets one statement a line and whole names, an area at a time, when that area is worked on.

## Fixed

Each has a test:

- The Maths hints showed side bet edges far too low, because two functions were called `pct`.
- Not having enough money showed as a gold reward toast with the happy buzz in some places, and was called coins or practice chips in others.
- At a career boss table the money sat on the opposite sides from the hands, your cards a little lower than the boss's, and the hand counter looked like a progress bar but wasn't one.
- Snow never came back if the phone kept the graphics it is painted with, and swiping in career mode cleared snow off the table underneath.

## Dropped

Gone, because nothing used it: `whyOld`, `swLabel`, `yday`, `money`, `renderLvl`, the hidden casino visit page, the Aces side bet, insurance, three buttons that no longer exist, the last roulette bet's chip stack, and the styles for seven names that appear nowhere. What players saved stays on their phones, and an old hand with insurance still shows it in History.
