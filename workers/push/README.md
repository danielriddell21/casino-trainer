# Reminders service

A small Cloudflare Worker that sends the app's push notifications. It runs on Cloudflare's free tier.

The app has one on/off switch; the Worker chooses the times. Every 15 minutes it looks at each phone and may send one of eight types, in the floor manager's voice and signed 🎩: streak at risk (19:00–21:00), streak lost (09:00–11:00), milestone tomorrow (19:00–21:00), flash sale (12:00–19:00), coins expiring (17:00–20:00), warm-up (08:00–10:30) and comeback (11:00–13:00), plus one on Christmas Day (10:00–21:00). At most two a day, never in quiet hours (21:30–08:00). Pushes ignored three times in a row are replaced by a guilt push and pause everything for 7 days, then 14. The windows and limits are at the top of `worker.js`.

It stores one record per phone: the push address, timezone, streak, last day practised, streak repairs used, the next coin expiry, owned shop items and the items the phone can buy now (for flash sales). It holds no other progress and no personal details. For a day it also keeps how many new phones came from one internet address, scrambled so the address can't be read back.

## Setup

The finished set-up is written down in [`settings.json`](settings.json): the bindings, the public key and the timer. The private key is only named there.

1. Make the keys. This prints a public and a private key:

   ```
   npx web-push generate-vapid-keys
   ```

2. In the Cloudflare dashboard, go to **Workers & Pages → Create → Start with Hello World**. Name it `casino-trainer-push` and deploy. Then **Edit code**, replace everything with `worker.js` from this folder, and deploy.
3. Go to **Storage & Databases → KV → Create**, name it `casino-trainer-subs`.
4. Open the Worker, then **Settings → Bindings → Add → KV namespace**. Set the variable name to `SUBS` and choose the namespace from step 3.
5. In **Settings → Variables and Secrets**, add:
   - `VAPID_PUBLIC`, type Text, the public key
   - `VAPID_PRIVATE`, type Secret, the private key
6. In **Settings → Trigger Events → Cron Triggers**, add `*/15 * * * *`.
7. Copy the Worker's address from its overview page (it ends in `.workers.dev`). Put it and the public key in `PUSHCFG` at the top of the reminders block in `apps/shell/daily.ts`.

## Notes

- The private key only ever lives in Cloudflare. The public key and the Worker address are safe in the app.
- Only the app's own web address can call the Worker. Set `ALLOWED_ORIGIN` if it moves.
- It accepts up to 200 phones, at most 5 new ones a day from one internet address (`JOINS`; a phone turned away tries again each time the app opens), and only real push addresses from Apple (`web.push.apple.com`), Google (`fcm.googleapis.com`), Mozilla (`updates.push.services.mozilla.com`) and Microsoft (`*.notify.windows.com`). Records are dropped after 8 failed sends in a row or 60 days without the app opening.
- To send a test notification, add `"test":true` to a phone's entry in KV. The next cron run sends it and clears the flag.
- Tests: `node --test workers/push/test.mjs` (Node 22+).
- iPhone only allows notifications for apps added to the Home Screen (iOS 16.4 or later).

## Updating it later

On GitHub, open Actions → Deploy push → Run workflow. It runs the Worker's tests, checks the live set-up against `settings.json` (it stops if something is missing or different, and points out anything extra), then uploads only `worker.js`: bindings, variables, secrets and the cron trigger stay as they are. It needs two repository secrets: `CLOUDFLARE_API_TOKEN` (a token with Account → Workers Scripts → Edit) and `CLOUDFLARE_ACCOUNT_ID`.
