# "New version's in"

Shipped: v2.4.7.

Designs: [update ready](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-update).

An open app stays on its version until it is loaded again. This tells the player a new one is out, so they get it sooner.

- The app opens from the copy on the phone, so a new version is never what opens the first time after it goes live. It asks for the newest version 3 seconds after opening, when the player comes back to it or touches it after a minute, and every 2 minutes while it stays open. Only an answer counts: without one, as when the phone has just woken up and has no connection yet, it asks again within a minute. It asks by fetching `newest.json`, which the service worker answers itself, and only once every file of the newest version is on the phone (`newest` in `apps/shell/public/sw.js`), so the update opens at once, even without a connection.
- A gold pill under the header says so on the Play page, between hands and spins only. It covers no bet and no button, tips and cards go over it, and it isn't shown at a table with friends. A tap loads the new version.
- Once a hand or spin is played under it, the pill doesn't come back. A gold dot stays on the player card and its ⚙ instead, and the strip under Settings is an Update button.
- The bets that are down in both games are still there after the update, with their Undo (`betsKeep`, `betsBack` in `apps/shell/update.svelte.ts`). A hand under way carries on, as it does after closing the app. No popup asks anything on that opening.
- The files of the version that is open stay on the phone until the app is opened again, so career mode or the music can still load.
- A phone that last changed its service worker before v2.3 (26 December) kept that one until build 13: it had put the new files in its own cache, and `file` in `sw.js` found them there and never kept them itself, so every newer worker gave up while installing. The old one never answers, so no pill came. `file` now looks in its own cache only.
- When it goes wrong on one phone, five quick taps on the word Settings open a check page in place of the list (`apps/shell/probe.svelte.ts`): what the service worker, the phone's own copy and the site each say is the newest, what holds the pill back, how the sound is, and the last 100 things the app noted (`note` in `packages/state/log.ts`), across openings. Copy takes all of it. Its buttons A to E each start a beep in another way (`soundBeeps` in `packages/state/sound.ts`), to hear which still work once the sound is gone. A tap there doesn't make the new sound that a first tap elsewhere does. Players are never told about it, and it sends nothing anywhere.

Tests: `tests/update.mjs`, and the last one in `tests/offline.mjs`.
