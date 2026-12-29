# Messages

Designs: [messages](https://claude.ai/artifact/NmedyQtELuP29YfPBkDx5F#page-messages).

Pick the lightest one that does the job.

| Type | Looks like | Use for | Goes away |
|---|---|---|---|
| Popup | Centred card over a dimmed page | Things that need an answer before play: the welcome, the notifications ask, daily wheel | Only when answered |
| Tip | Card at the top inside the table, gold label (Result, Coach, Spin, Dealer, Table) | Information: results, hints, warnings | After the Tips hide after time (10s default), on tap, or when the next hand or spin starts |
| Panel | Card at the bottom of the table with two buttons | A choice mid-play: mistake check ("Keep stand / Use hit"), big bet, tipping the dealer | When a button is tapped or the next hand or spin starts |
| Sheet | Card that slides up from the bottom, with a pill at its top (`Sheet` in `packages/ui`) | Looking closer at one thing: a round, a seat, a career venue | On its button, a tap beside it or a swipe down |
| Toast | Small gold pill under the header | Rewards and short status: coins, sale started | After about 3 seconds |
| Update pill | A toast that can be tapped (`UpdatePill.svelte`) | Only that a new version is ready, between hands on the Play page | On tap, or when a hand or spin is played; then a dot on the player card and the button under Settings stay |
| Banner | Amber bar across the top, tappable (`riskBanner`) | Only the evening warning that a streak ends at midnight | On tap or after 7 seconds |
| Push notification | The phone's own notification, title signed 🎩 | Reaching a player while the app is closed, when there is something for them to come back to: a streak at risk or just lost, a prize tomorrow, coins about to expire, a flash sale, the day's warm-up, a few days away, Christmas Day | When tapped, which opens the page it is about, or cleared |

![Where each kind of message shows](../images/message-types.webp)

- Popups queue (`xq`, `xauto`), one at a time, and wait for the tour and the day's warm-up.
- When what a player typed is wrong, the same popup asks again: sad face, what went wrong as its title in red, and what they typed still there (`join` in `apps/shell/friends/Popups.svelte`).
- Toasts wait while a machine in After hours is being played, and show when the run ends (`holdToasts`).
- In panels the recommended action is the gold (primary) button, on the right.
- The equipped floor manager voices every message type in the app; push notifications are signed 🎩 whoever is equipped. Popups, panels (`fmPan`) and the reset confirm put the text in a speech bubble beside their figure (`fmPop` drops the leading emoji); tips lead with their face (`fmTip`: wow for a win, sad for a loss or warning, happy otherwise); toasts (`fmToast`) and the streak-risk banner start with it. The intro cards keep their own icons.
- Every message is made for a screen reader too. A popup holds the focus until it closes, then gives it back (`holdFocus` in `packages/ui/hold.ts`); its name is its title. Tips, panels, toasts and what a bonus paid are said as they come, from an element with `role="status"` that is there before the words are.
- While a popup is open, Enter presses its gold button, or the button that has the focus. While career mode is open, the page behind it hears no keys.
- Tips and panels are body-level elements positioned over the table, so the table's own stacking can't hide them.

## Push notifications

- Settings has one on/off switch. The Cloudflare Worker chooses the times, at most 2 a day and none from 21:30 to 08:00. Texts are in the floor manager's voice, signed 🎩, with guilt levels for ignored pushes (`voice()` in `workers/push/worker.js`).
- Changes to `workers/push/worker.js` only go live when the Worker is redeployed in Cloudflare.
- The page needs `PUSHCFG` (Worker address and public VAPID key) and only offers notifications in the Home Screen app.
- The "Stay in the game" popup asks once: new users see it after the welcome, existing users on their next open if they never decided.
- Worker setup is in `workers/push/wrangler.jsonc`, and how to make it again in `workers/setup/README.md`. To send a test notification, add `"test":true` to a phone's KV entry.
