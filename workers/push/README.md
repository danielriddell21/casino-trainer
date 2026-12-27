# Reminders service

A small Cloudflare Worker that sends the app's push notifications. It runs on Cloudflare's free tier.

The app has one on/off switch; the Worker chooses the times. Every 15 minutes it looks at each phone and may send one of eight types, in the floor manager's voice and signed 🎩: streak at risk (19:00–21:00), streak lost (09:00–11:00), milestone tomorrow (19:00–21:00), flash sale (12:00–19:00), coins expiring (17:00–20:00), warm-up (08:00–10:30) and comeback (11:00–13:00), plus one on Christmas Day (10:00–21:00). At most two a day, never in quiet hours (21:30–08:00). Pushes ignored three times in a row are replaced by a guilt push and pause everything for 7 days, then 14. The windows and limits are at the top of `worker.js`.

It stores one record per phone: the push address, timezone, streak, last day practised, streak repairs used, the next coin expiry, owned shop items and the items the phone can buy now (for flash sales). It holds no other progress and no personal details. For a day it also keeps how many new phones came from one internet address, scrambled so the address can't be read back.

## Setup

The set-up is written down in [`wrangler.jsonc`](wrangler.jsonc): the timer, the public key and the store. The private key is only named there. [`workers/setup`](../setup/README.md) says which secrets GitHub needs, and how to make everything again if it is deleted.

## Notes

- The private key only ever lives in Cloudflare and GitHub. The public key and the Worker address are safe in the app.
- Only the app's own web address can call the Worker. Set `ALLOWED_ORIGIN` in `vars` in `wrangler.jsonc` if it moves.
- It accepts up to 200 phones, at most 5 new ones a day from one internet address (`JOINS`; a phone turned away tries again each time the app opens), and only real push addresses from Apple (`web.push.apple.com`), Google (`fcm.googleapis.com`), Mozilla (`updates.push.services.mozilla.com`) and Microsoft (`*.notify.windows.com`). Records are dropped after 8 failed sends in a row or 60 days without the app opening.
- To send a test notification, add `"test":true` to a phone's entry in KV. The next cron run sends it and clears the flag.
- Tests: `node --test workers/push/test.mjs` (Node 22+).
- iPhone only allows notifications for apps added to the Home Screen (iOS 16.4 or later).

## Updating it later

On GitHub, open Actions → Deploy push → Run workflow, from `trunk` only. It runs the Worker's tests, then deploys the Worker as `wrangler.jsonc` says, on the store of phones it already uses. If there is no Worker or no store, it stops: Set up Cloudflare makes them. Change settings in that file, not in Cloudflare: a deploy drops what the file doesn't have. Before it deploys, `check.mjs` compares the live Worker with the file and stops if a setting, a timer or the logs would be lost or changed.
