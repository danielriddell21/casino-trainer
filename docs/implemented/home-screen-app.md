# Home Screen app

Shipped: v1.0.0.

- Manifest, icons, service worker (`sw.js`) and Home Screen tags so the app installs on iPhone. It opens without a connection, always as one whole version, career mode and the season included (`tests/offline.mjs`).
- Settings → You → Move my progress copies every `ct_*` key between copies of the app.
- If the phone won't save, a popup says so and what to do. The app asks the phone to keep the save when space runs low (v2.4.3).
- After five rounds in a browser tab on an iPhone or iPad, a popup between hands suggests the Home Screen, because Safari can clear a site's save after a week without a visit. The app there has a save of its own, so Copy progress takes the player's game along. Closed, it stays away for 30 days (`home-screen.ts`, `ct_hsask`, v2.4.6).
- README and GitHub Pages config.
