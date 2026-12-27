# Testing

`npm run build:test` first: the tests open `dist-test/`, and say so when it is older than the code. The first lines of each file in `tests/` say what it covers and how to run it. Run the ones for the areas you touched while you work, and all of them before a push: GitHub runs them too (`tests.yml`), except the portrait lock, which needs the fonts its pictures were made with. Add a new test file to the list in `tests.yml`. GitHub also checks the types ([code.md](code.md)).

- **Portrait lock** (`tests/portrait.mjs`, about 2 minutes): zero pixels may change. `UPDATE=1` redraws the pictures, only for a portrait change Dan asked for.
- **Christmas:** the other tests run out of season (`tests/season.mjs`: seed dates with its `now()`). `XMAS=1` in front of one runs it with Christmas on.
- **Live** (`npm run build`, then `tests/live.mjs`): the app as players get it, with its insides closed.
- **Coverage:** every function runs, at least 95% of each area runs, and all of the code that handles money and saves runs. GitHub fails a push that drops below that. `node tests/coverage.mjs` measures it here and lists every gap; name suites after it to run only those. What may be missed, and why, is in `tests/left-out.mjs`: only code that can't run in a test browser.
- **New test file:** start from `tests/app.mjs` (`phone` opens the app as a phone, `start` adds helpers and a player who has seen the welcome) and `tests/serve.mjs` (the app's address).
- **By eye:** drive the page with Playwright at 393x737 and in landscape (852x393) and check for page errors. Exercise both games, Practice, Settings and the drop-the-ball and dealer-reveal taps.
- **After a push:** the app goes live only when every test has passed, about 8 minutes later. SonarCloud has no new issues and the live site serves the new commit.

## Rules the tests lean on

- Draw the pot with `walDraw()`, never straight from `WALLET`, so money still in the air (`FLY`) isn't counted early.
- The table is cleared like a real dealer, on copies (`offTake` before the redraw), so the next hand never waits. Hands are scooped into one stack in dealing order, turned face down and off to the left (`offCards`); lost bets go to the dealer's tray (`offLost`); losing roulette chips gather into a pile past the zero (`offSweep`).
- Strategy chart: mastered and weak squares stand out and every letter stays readable, in every strategy card look.
