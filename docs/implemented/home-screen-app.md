# Home Screen app

Shipped: v1.0.0.

- Manifest, icons, service worker (`sw.js`) and Home Screen tags so the app installs on iPhone. It opens without a connection, always as one whole version, career mode and the season included (`tests/offline.mjs`).
- **Opening is quick (v2.4.7):** the copy on the phone opens first and never waits for the network. The newest version is fetched behind it and opens the next time, or at once with a tap on ["New version ready"](update-ready.md). The house edge at the standard rules is a known number (`HOUSE_EDGE` in `packages/state/core.ts`), because working it out held up every opening. The season starts 0.8 seconds after the table (`SEASON_WAIT` in `apps/shell/start.ts`).
- Settings → You → Move my progress copies every `ct_*` key between copies of the app.
- If the phone won't save, a popup says so and what to do. The app asks the phone to keep the save when space runs low (v2.4.3).
- After five rounds in a browser tab on an iPhone or iPad, a popup between hands suggests the Home Screen, because Safari can clear a site's save after a week without a visit. The app there has a save of its own, so Copy progress takes the player's game along. Closed, it stays away for 30 days (`home-screen.ts`, `ct_hsask`, v2.4.6).
- README and GitHub Pages config.
