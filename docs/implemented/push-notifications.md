# Push notifications

Shipped: v1.0.1, popup in v1.1.0.

- One on/off switch; a Cloudflare Worker picks the times, with a daily cap of 2 and quiet hours 21:30 to 08:00. Types: warm-up, streak, milestones, coins, flash sales.
- Three ignored in a row pause them for a week. Tapping one opens the matching screen.
- "Stay in the game" popup with Skip or Continue, once for new and existing users, Home Screen app only.
- A test notification can be sent by adding `"test":true` to a phone's KV entry.
- Setup: `worker/README.md`.
