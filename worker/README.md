# Reminders service

A small Cloudflare Worker that sends the app's push reminders: a daily warm-up nudge and an 8pm streak warning. It runs on Cloudflare's free tier.

It stores one record per phone: the push address, timezone, reminder settings, streak and the last day practised. It holds no other progress and no personal details.

## Setup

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
7. Copy the Worker's address from its overview page (it ends in `.workers.dev`). Put it and the public key in `PUSHCFG` at the top of the reminders block in `index.html`.

## Notes

- The private key only ever lives in Cloudflare. The public key and the Worker address are safe in the app.
- Only the app's own web address can call the Worker from a browser. Set `ALLOWED_ORIGIN` if it moves.
- It accepts up to 200 phones, and only real push addresses from Apple, Google, Mozilla and Microsoft.
- To send a test notification, add `"test":true` to a phone's entry in KV. The next cron run sends it and clears the flag.
- Tests: `node --test worker/test.mjs` (Node 22+).
- iPhone only allows notifications for apps added to the Home Screen (iOS 16.4 or later).
