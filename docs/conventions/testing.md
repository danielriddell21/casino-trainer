# Testing

`npm run build:test` first: the tests open `dist-test/`, and say so when it is older than the code. The first lines of each file in `tests/` say what it covers and how to run it. Before a push, run `npm test`: it builds the app and runs the tests for the files that differ from `trunk`, the portrait lock among them where it matters. GitHub then runs all of them (`tests.yml`) before anything goes live, except the portrait lock, which needs the fonts its pictures were made with. `npm test -- gestures shop` runs only those, `-- --all` runs everything (about 13 minutes) and `-- --list` only says what would run. Which files ask for which tests is in `AREAS` in `tools/touched.ts`: a file it doesn't know runs everything. Add a new test file there and to the shortest group in `tests.yml`. GitHub also checks the types ([code.md](code.md)).

- **Portrait lock** (`tests/portrait.mjs`, about 2 minutes): zero pixels may change. `UPDATE=1` redraws the pictures, only for a portrait change Dan asked for.
- **Christmas:** the other tests run out of season (`tests/season.mjs`: seed dates with its `now()`). `XMAS=1` in front of one runs it with Christmas on.
- **Live** (`npm run build`, then `tests/live.mjs`): the app as players get it, with its insides closed.
- **Coverage:** every function runs, at least 95% of each area runs, and all of the code that handles money and saves runs. GitHub fails a push that drops below that. `node tests/coverage.mjs` measures it here and lists every gap; name suites after it to run only those. What may be missed, and why, is in `tests/left-out.mjs`: only code that can't run in a test browser.
- **Side by side:** a test file with many tests runs up to four at once (`test.describe` with `concurrency`), so tests in it share nothing. `career` doesn't: its simulations slow each other down and upset its swipes. The friends tests share one clock (`times`), so they are three files instead. `christmas` needs the computer to itself.
- **New test file:** start from `tests/app.mjs` (`phone` opens the app as a phone, `start` adds helpers and a player who has seen the welcome) and `tests/serve.mjs` (the app's address).
- **By eye:** drive the page with Playwright at 393x737 and in landscape (852x393) and check for page errors. Exercise both games, Practice, Settings and the drop-the-ball and dealer-reveal taps.
- **After a push:** the app goes live only when every test has passed, about 4 minutes later. SonarCloud has no new issues and the live site serves the new commit.

## Rules the tests lean on

- Draw the pot with `walDraw()`, never straight from `WALLET`, so money still in the air (`FLY`) isn't counted early.
- The table is cleared like a real dealer, on copies (`offTake` before the redraw), so the next hand never waits. Hands are scooped into one stack in dealing order, turned face down and off to the left (`offCards`); lost bets go to the dealer's tray (`offLost`); losing roulette chips gather into a pile past the zero (`offSweep`).
- Strategy chart: mastered and weak squares stand out and every letter stays readable, in every strategy card look.
