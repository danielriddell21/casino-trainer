# Debug screen

Shipped: v2.4.7.

Designs: [debug screen](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-debug).

A hidden screen that says what is going on in the app on one phone, for finding faults that only show there. Five quick taps on the word Settings open it in place of the list (`apps/shell/probe.svelte.ts`). Players are never told about it.

- The top line counts the problems. Under it is one row an area with a tick, a cross, or a dash for what only tells. Problems come first. A tap on a row opens its details, one row at a time.
- **Reminders:** whether they are allowed and signed up, and whether their server answers.
- **Went wrong:** the last 10 errors with their times (`wentWrong` in `packages/state/log.ts`). One older than a day is no longer a problem.
- **Updates:** what the service worker, the phone's own copy and the site each say is the newest, and what holds the update pill back.
- **Sound:** how the sound is, and four buttons that each start one in another way (`soundBeeps` in `packages/state/sound.ts`): as the app does, the same a moment later without a tap, with a new Web Audio, and with Web Audio sent through a player. The last is there to find out if it is heard after the app was left: it would start sooner than a file. `Last one started in` is how long the phone took.
- **Storage:** the room the app takes, whether the phone may clear the save, and whether it takes one at all.
- **Speed:** how long the opening took, and how smoothly the page and the snow are drawn. Under 25 frames a second is a problem; Low Power Mode draws 30.
- **Friends tables:** whether the table server answers. No table is opened.
- **Phone:** which phone and iOS it is, its screen, and the settings that change how the app moves.
- **Log:** the last 100 things the app noted, across openings (`note` in `packages/state/log.ts`).
- Copy report takes all of it as text. No name, table code or notification address is in it. The screen sends nothing about the player anywhere: it asks each of the two servers for its plain answer.

What each area is asked, and what counts as a problem, is in `apps/shell/probe-areas.ts`.

Tests: `tests/update.mjs`, with the areas' own answers in `reminders`, `friends-joining`, `player`, `christmas` and `offline`, and the real build in `live`.
