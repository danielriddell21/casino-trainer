# Testing

The first lines of each file in `tests/` say what it covers and how to run it. Run the ones for the areas you touched while you work, and all of them before a push: GitHub runs them too (`tests.yml`), except the portrait lock, which needs the fonts its pictures were made with. Add a new test file to the list in `tests.yml`.

- **Portrait lock** (`tests/portrait.mjs`, about 2 minutes): zero pixels may change. `UPDATE=1` redraws the pictures, only for a portrait change Dan asked for.
- **Christmas:** the other tests run out of season (`tests/season.mjs`: seed dates with its `now()`). `XMAS=1` in front of one runs it with Christmas on.
- **Coverage:** `node tests/coverage.mjs` shows how much of each area the tests run and lists every gap. Name suites after it to run only those.
- **By eye:** drive the page with Playwright at 393x737 and in landscape (852x393) and check for page errors. Exercise both games, Practice, Settings and the drop-the-ball and dealer-reveal taps.
- **After a push:** SonarCloud has no new issues and the live site serves the new commit.

## Rules the tests lean on

- Draw the pot with `walDraw()`, never straight from `WALLET`, so money still in the air (`FLY`) isn't counted early.
- The table is cleared like a real dealer, on copies (`offTake` before the redraw), so the next hand never waits. Hands are scooped into one stack in dealing order, turned face down and off to the left (`offCards`); lost bets go to the dealer's tray (`offLost`); losing roulette chips gather into a pile past the zero (`offSweep`).
- Strategy chart: mastered and weak squares stand out and every letter stays readable, in every strategy card look.
