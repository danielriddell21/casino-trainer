# Floor manager

Shipped: v0.7.0 as an emoji face; redrawn as eleven characters in v1.3.0. GitHub Pages only: the claude.ai copy keeps the original face.

![All managers and moods](../images/floor-managers.png)

- Twelve managers in `FMD`, drawn as inline SVG by `fm(mood, px, who)`. `who` defaults to the one equipped in the shop (`SHOP.eq.fm`, default `a`).
- Nine moods for every manager: happy, sad, smug, wow, wink, doubt, wince, watch, proud. The last five are drawn but not placed anywhere yet.
- The Pit boss (`a`) is the default and the app icon (his happy face on green felt).
- He appears in the welcome and its tour, the notifications popup, the streak envelope, the slot machine visit, the golden-hand and coin-rain toasts, the streak-lost popup and the tip thank-you.

## Unlocks

Each manager must be unlocked before he can be bought in the shop, under You. Locked ones show as a silhouette with the unlock rule.

| Manager | Unlock | Price |
|---|---|---|
| Pit boss | Free | 0 |
| Emoji boss | Notifications on (locks again while they are off) | 0 |
| Simple mascot | First steps badge | 200 |
| Young croupier | Pass Stiff hands | 200 |
| Lounge crooner | 3-day streak | 400 |
| Croupier visor | Pass Low totals & doubles | 500 |
| Chip | Payout pro badge | 600 |
| Bowler & specs | Pass Pairs | 800 |
| Security chief | 7-day streak | 1000 |
| Showman | Chart 50% badge | 2000 |
| Old-school gent | 30-day streak | 3000 |
| The Legend | Season streak badge (100 days) | 5000 (v1.5.7) |

When one unlocks, he introduces himself in a popup (`fmCheck`, seen list in `ct_fmu`): at most one a session, only after the day's warm-up and when no other popup is open.

![The shop's Floor manager tab](../images/floor-manager-shop.png)

The first design sheets: [A to D](../images/floor-manager-designs-1.png), [E to J](../images/floor-manager-designs-2.png).

Placement ideas are in `docs/ideas/floor-manager-mascot.md`.
