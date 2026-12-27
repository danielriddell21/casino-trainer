# Push notifications

Shipped: v1.0.1, popup in v1.1.0.

- One on/off switch; a Cloudflare Worker picks the times, with a daily cap of 2 and quiet hours 21:30 to 08:00. Types: warm-up, streak, milestones, coins, flash sales. A flash sale only names an item the phone can buy now (unlocked, not owned): the app sends that list with each sync, and buying something syncs straight away.
- Written in the floor manager's voice and signed with 🎩 in the title (v1.3.1).
- Guilt levels (v1.3.1): the 2nd ignored push in a row ends with "Haven't seen you in a bit."; the 3rd is replaced by "These reminders don't seem to be working" and pauses them for a week; if that happens again before the app is opened, "I'll stop for now" and a 14-day pause. Opening the app resets the level. Tapping one opens the matching screen.
- "Stay in the game" popup with Skip or Continue, once for new and existing users, Home Screen app only.
- A test notification can be sent by adding `"test":true` to a phone's KV entry.
- One internet address can add 5 new phones a day, so made-up ones can't fill the 200 places (v2.4.2).
- What it sends is said where it is switched on: in the popup and beside the switch in Settings (v2.4.3). Keep both true to `pushBody` in `apps/shell/daily.ts`.
- Setup: `workers/push/README.md`, and `workers/setup/README.md` to make it all again if it is deleted.
