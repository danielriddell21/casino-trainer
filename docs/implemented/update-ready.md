# "New version ready"

Shipped: v2.4.7.

Designs: [update ready](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-update).

An open app stays on its version until it is loaded again. This tells the player a new one is out, so they get it sooner.

- The app opens from the copy on the phone, so a new version is never what opens the first time after it goes live. It asks for the newest version 3 seconds after opening, when the player comes back to it or touches it after a minute, and every 2 minutes while it stays open. Only an answer counts: without one, as when the phone has just woken up and has no connection yet, it asks again within a minute. It asks by fetching `newest.json`, which the service worker answers itself, and only once every file of the newest version is on the phone (`newest` in `apps/shell/public/sw.js`), so the update opens at once, even without a connection.
- A gold pill under the header says so on the Play page, between hands and spins only. It covers no bet and no button, tips and cards go over it, and it isn't shown at a table with friends. A tap loads the new version.
- Once a hand or spin is played under it, the pill doesn't come back. A gold dot stays on the player card and its ⚙ instead, and the strip under Settings is an Update button.
- The bets that are down in both games are still there after the update, with their Undo (`betsKeep`, `betsBack` in `apps/shell/update.svelte.ts`). A hand under way carries on, as it does after closing the app. No popup asks anything on that opening.
- The files of the version that is open stay on the phone until the app is opened again, so career mode or the music can still load.
- A phone that last changed its service worker before v2.3 (26 December) kept that one until build 13: it had put the new files in its own cache, and `file` in `sw.js` found them there and never kept them itself, so every newer worker gave up while installing. The old one never answers, so no pill came. `file` now looks in its own cache only.
- When it goes wrong on one phone, five quick taps on the word Settings open a check page in place of the list (`apps/shell/probe.svelte.ts`, and `probe-phone.ts` beside it): what the service worker, the phone's own copy and the site each say is the newest, what holds the pill back, how the sound is, and the last 100 things the app noted (`note` in `packages/state/log.ts`), across openings. It also says which phone and iOS it is, how much room the app takes and whether iOS may clear the save, how long the opening took, how smoothly the page and the snow are drawn, whether reminders are allowed and signed up, whether the table server answers, and the last 10 things that went wrong (`wentWrong` in the same file). Copy takes all of it. No name, table code or notification address is in it. Its buttons A to C each start a sound in another way (`soundBeeps` in `packages/state/sound.ts`): as the app does, the same a moment later without a tap, and with a new Web Audio. Players are never told about it. It sends nothing about the player anywhere: to try the two servers, it asks each for its plain answer.

Tests: `tests/update.mjs`, and the last one in `tests/offline.mjs`.
