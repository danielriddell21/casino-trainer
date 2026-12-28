# "Update ready" message

Parked by Dan on 28 December 2026: maybe later.

An open app stays on its version until it is closed and opened again. A message between hands would say that a new version is out, and a tap would load it, so players get it sooner.

- Never during a hand or spin, and never over a popup or a drill.
- A hand under way is saved and carries on after the app loads again (`docs/conventions/saving.md`), so nothing is lost if it lands badly.
- The service worker already keeps a new page only once all of its files have arrived (`apps/shell/public/sw.js`), so that is the moment to say so.
